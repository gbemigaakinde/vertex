/* ============================================================
   js/question-loader.js — Load the question bank from Firestore

   The app already uses Firestore (window.fbDb) for everything else, so the
   question bank is read from there too: no new server, no worker changes.

   Where the data lives
   --------------------
   Collection  questionBank          (one document per class + subject)
   Document id <classKey>__<subject>  e.g.  jss1__English_Studies
   Fields
     classKey   string   e.g. "jss1"  (lower-case, no spaces)
     subject    string   e.g. "English Studies"
     questions  array    [{ q, opts, ans, exp, svg?, optSvg?, expSvg? }, …]
     active     boolean  optional — set false to hide a document

   Sessions and terms (new)
   ------------------------
   Documents created by the teacher's Questions tab also carry
     session    string  e.g. "2025/2026"
     term       number  1, 2 or 3
     periodKey  string  e.g. "2025-2026__t1"
   and the document id becomes <classKey>__<subject>__<periodKey>.
   Students only get the documents of the ACTIVE period. The active period is
   stored in questionBank/_activePeriod { session, term } (set by the teacher);
   when that document does not exist it is worked out from today's date
   (Sept-Dec = Term 1, Jan-Apr = Term 2, May-Aug = Term 3).
   Old documents with no session/term still work: they are the fallback for
   any period that has no questions of its own for that class + subject.

   Students can also pick another session / term themselves when the teacher allows it
   (questionBank/_activePeriod.freeSelect = { all: true|false, classes: { jss1: true|false } };
   a class value overrides "all"; default is allowed). Their choice only ever offers periods
   that actually have questions for their class, and is re-checked on every screen render.

   Behaviour
   ---------
   - Firestore is the ONLY source of questions (there is no bundled question file).
     If the backend is empty, unreachable, slow (8 s timeout) or blocked by security
     rules, window.questions stays an empty object and the app carries on; the exam
     screens show their usual "no questions yet" state.
   - Invalid questions are skipped (and logged); a document with no valid
     questions is ignored.
   - load() never throws and only hits the network once per page load.
   - window.questions is always an object once this file has run, so login, chat and
     the other tools are never affected by a missing question bank.

   Firestore note: Firestore does not allow arrays inside arrays. If a question
   needs several diagrams for ONE option, store the diagrams as a JSON string:
     diagrams: JSON.stringify({ svg: …, optSvg: […], expSvg: … })
   and it is unpacked here.

   ============================================================ */
(function () {
  'use strict';

  var COLLECTION = 'questionBank';
  var TIMEOUT_MS = 8000;
  var MAX_DOC_CHARS = 900000;     // Firestore documents are limited to ~1 MiB

  var _promise = null;

  var status = {
    source:    'none',    // 'none' | 'backend'
    docs:      0,         // backend documents applied
    skipped:   0,         // invalid questions skipped
    error:     null,      // last error message, if any
  };

  function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  // Always an object, so code that reads window.questions never has to check for undefined.
  window.questions = {};

  // ── Academic period helpers ────────────────────────────────
  function defaultPeriod(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, y = d.getFullYear();
    var term = (m >= 9) ? 1 : (m <= 4 ? 2 : 3);
    var startYear = (m >= 9) ? y : y - 1;
    return { session: startYear + '/' + (startYear + 1), term: term };
  }
  function normSession(s) {
    var m = String(s == null ? '' : s).match(/^\s*(\d{4})\s*[\/\-]\s*(\d{4})\s*$/);
    if (!m) return '';
    var a = Number(m[1]), b = Number(m[2]);
    return (b === a + 1) ? (a + '/' + b) : '';
  }
  function normTerm(t) {
    var n = parseInt(String(t == null ? '' : t).replace(/[^0-9]/g, ''), 10);
    return (n >= 1 && n <= 3) ? n : 0;
  }
  function periodKey(session, term) {
    var s = normSession(session), t = normTerm(term);
    return (s && t) ? (s.replace('/', '-') + '__t' + t) : '';
  }
  function validPeriod(p) {
    return !!(p && normSession(p.session) && normTerm(p.term));
  }
  var activePeriod = defaultPeriod();
  status.period = activePeriod;
  status.periodSource = 'date';   // 'date' | 'teacher'

  function normClass(k) { return String(k || '').replace(/\s+/g, '').toLowerCase(); }

  function slug(s) { return String(s || '').trim().replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }

  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timed out after ' + ms + 'ms')); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); },
             function (e) { clearTimeout(t); reject(e); });
    });
  }


  // ── Shuffling ──────────────────────────────────────────────
  // Unbiased Fisher-Yates; always returns a new array.
  function shuffle(arr) {
    var a = Array.prototype.slice.call(arr || []);
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Options whose meaning depends on their position or on the other options must stay put.
  var OPT_POSITIONAL = [
    /\b(all|none|both|any|neither)\s+of\s+(the\s+)?(above|below|these|those|them|the\s+following|the\s+options?)\b/i,
    /\b(all|none)\s+(the\s+)?(above|below)\b/i,
    /\b(?:[Bb]oth|[Ee]ither|[Nn]either)\s+\(?[A-F]\)?\s+(?:and|or|nor)\s+\(?[A-F]\)?(?![A-Za-z])/,
    /^\s*\(?[A-F]\)?(\s*(,|and|&|or)\s*\(?[A-F]\)?)+\s*(only)?\.?\s*$/,
    /^\s*\(?[A-Fa-f][\).:]\s+\S/,                       // options typed as "A. Lagos"
    /\ball\s+of\s+[A-F](?![A-Za-z])/
  ];
  // Stem / explanation that point at a letter ("Option B", "(C) is correct") would break.
  var TEXT_LETTER_REFS = [
    /\b(?:[Oo]ptions?|[Cc]hoices?|[Aa]nswers?)\s+\(?[A-F]\)?(?![A-Za-z])/,
    /\(\s*[A-F]\s*\)/,
    /(?:^|[\s.;,])[A-F]\s+(?:is|are)\s+(?:the\s+)?(?:correct|right|wrong|incorrect)\b/
  ];
  function textOf(v) { return Array.isArray(v) ? v.join(' ') : (v == null ? '' : String(v)); }

  // true when the options of this question should NOT be reordered.
  //   noShuffle === true  -> always keep   |  noShuffle === false -> always shuffle
  //   otherwise automatic: True/False style, "All of the above", "A and C", lettered text, letter references.
  function keepsOrder(q) {
    if (!q) return true;
    if (q.noShuffle === true)  return true;
    if (q.noShuffle === false) return false;
    var opts = Array.isArray(q.opts) ? q.opts.map(function (o) { return String(o == null ? '' : o).trim(); }) : [];
    if (opts.length === 2) {
      var k = opts.map(function (o) { return o.toLowerCase().replace(/[.!]+$/, ''); }).sort().join('|');
      if (k === 'false|true' || k === 'no|yes') return true;
    }
    for (var i = 0; i < opts.length; i++) {
      for (var r = 0; r < OPT_POSITIONAL.length; r++) if (OPT_POSITIONAL[r].test(opts[i])) return true;
    }
    var txt = textOf(q.q) + ' ' + textOf(q.exp);
    for (var t = 0; t < TEXT_LETTER_REFS.length; t++) if (TEXT_LETTER_REFS[t].test(txt)) return true;
    return false;
  }

  // Returns a COPY of the question with options (and option diagrams) reordered and `ans`
  // re-pointed at the same correct option. The bank itself is never modified. On anything
  // unexpected the original question is returned untouched.
  function shuffleOptions(q) {
    try {
      if (!q || !Array.isArray(q.opts) || q.opts.length < 2) return q;
      var ans = Number(q.ans);
      if (q.ans == null || q.ans === '' || !isFinite(ans) || ans % 1 !== 0 || ans < 0 || ans >= q.opts.length) return q;
      if (keepsOrder(q)) return q;
      var order = shuffle(q.opts.map(function (_, i) { return i; }));
      var out = Object.assign({}, q);
      out.opts = order.map(function (i) { return q.opts[i]; });
      out.ans  = order.indexOf(ans);
      if (Array.isArray(q.optSvg)) out.optSvg = order.map(function (i) { return q.optSvg[i] == null ? '' : q.optSvg[i]; });
      return out;
    } catch (e) { return q; }
  }

  function hashStr(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // Shuffles questions but keeps every passage group together and in its written order
  // (blank 6, 7, 8 …). Groups and stand-alone questions are shuffled as units.
  function shuffleGrouped(arr) {
    var list = Array.prototype.slice.call(arr || []), units = [], byId = {};
    list.forEach(function (q) {
      var id = q && q.passageId;
      if (!id) { units.push([q]); return; }
      if (!byId[id]) { byId[id] = []; units.push(byId[id]); }
      byId[id].push(q);
    });
    return shuffle(units).reduce(function (a, u) { return a.concat(u); }, []);
  }

  // Questions that share a passageId but omit the text inherit it from the first one that has it,
  // so a group still renders correctly if it is trimmed, shuffled or the text-bearing question is dropped.
  function fillPassages(list) {
    var text = {}, title = {};
    list.forEach(function (q) {
      if (!q || !q.passageId) return;
      if (q.passage && !text[q.passageId]) text[q.passageId] = q.passage;
      if (q.passageTitle && !title[q.passageId]) title[q.passageId] = q.passageTitle;
    });
    list.forEach(function (q) {
      if (!q || !q.passageId) return;
      if (!q.passage && text[q.passageId]) q.passage = text[q.passageId];
      if (!q.passageTitle && title[q.passageId]) q.passageTitle = title[q.passageId];
    });
  }

  // Returns a clean question object, or null when it can't be used.
  function cleanQuestion(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var q = {
      q:    raw.q == null ? '' : String(raw.q),
      opts: Array.isArray(raw.opts) ? raw.opts.map(function (o) { return o == null ? '' : String(o); }) : [],
      ans:  Number(raw.ans),
      exp:  raw.exp == null ? '' : String(raw.exp),
    };

    // Optional diagrams: direct fields, or packed in a JSON string `diagrams`.
    var d = raw;
    if (typeof raw.diagrams === 'string') {
      try { d = JSON.parse(raw.diagrams) || {}; } catch (e) { d = {}; }
    }
    if (d.svg != null && d.svg !== '')        q.svg    = d.svg;
    if (Array.isArray(d.optSvg))              q.optSvg = d.optSvg;
    if (d.expSvg != null && d.expSvg !== '')  q.expSvg = d.expSvg;
    if (typeof raw.noShuffle === 'boolean')   q.noShuffle = raw.noShuffle;
    // Passage / "register" (cloze) questions: several questions share one passage via passageId.
    var pid = raw.passageId == null ? '' : String(raw.passageId).trim();
    var ptx = raw.passage == null ? '' : String(raw.passage);
    var ptt = raw.passageTitle == null ? '' : String(raw.passageTitle).trim();
    if (pid)                  q.passageId    = pid;
    if (ptx.trim() !== '')    { q.passage = ptx; if (!pid) q.passageId = 'p_' + hashStr(ptx); }
    if (ptt)                  q.passageTitle = ptt;

    var hasStem = q.q.trim() !== '' || q.svg != null;
    if (!hasStem)                                   return null;
    if (q.opts.length < 2)                          return null;
    if (!isFinite(q.ans) || q.ans % 1 !== 0 || q.ans < 0 || q.ans >= q.opts.length) return null;
    return q;
  }

  // ── Parsed backend documents + student period choice ───────
  var _parsed = [];                       // [{ cls, subj, legacy, key, session, term, questions }]
  var _free   = { all: true, classes: {} };   // who may pick their own session / term
  var _open = {};            // cross-class access: { sourceClass: [viewer classes] }
  var SEL_KEY = 'vtx_period_sel';

  var _selected = null;                   // null = live period

  function samePeriod(a, b) { return periodKey(a.session, a.term) === periodKey(b.session, b.term); }

  function ingest(snap) {
    _parsed = []; _free = { all: true, classes: {} }; _open = {};
    activePeriod = defaultPeriod();
    status.periodSource = 'date';
    var skipped = 0;

    snap.forEach(function (doc) {
      try {                                           // one bad document must not discard the rest
        var data = doc.data() || {};
        if (doc.id === '_activePeriod') {
          if (validPeriod(data)) {
            activePeriod = { session: normSession(data.session), term: normTerm(data.term) };
            status.periodSource = 'teacher';
          }
          // Cross-class access: { sourceClass: [classes allowed to take its exams] }
          if (data.crossClass && typeof data.crossClass === 'object') {
            Object.keys(data.crossClass).forEach(function (src) {
              var list = data.crossClass[src];
              if (!Array.isArray(list)) return;
              var s = normClass(src);
              var out = list.map(normClass).filter(function (v) { return v && v !== s; });
              if (s && out.length) _open[s] = out;
            });
          }
          var fs = data.freeSelect;
          if (fs && typeof fs === 'object') {
            if (typeof fs.all === 'boolean') _free.all = fs.all;
            if (fs.classes && typeof fs.classes === 'object') {
              Object.keys(fs.classes).forEach(function (c) {
                if (typeof fs.classes[c] === 'boolean') _free.classes[normClass(c)] = fs.classes[c];
              });
            }
          }
          return;
        }
        if (String(doc.id).charAt(0) === '_') return; // other settings documents
        if (data.active === false) return;

        var cls  = normClass(data.classKey || String(doc.id).split('__')[0]);
        var subj = typeof data.subject === 'string' ? data.subject.trim() : '';
        if (!cls || !subj || !Array.isArray(data.questions)) return;

        var hasPeriod = data.session != null || data.term != null || data.periodKey;
        var key = '';
        if (hasPeriod) {
          key = data.periodKey || periodKey(data.session, data.term);
          if (!key) return;
        }
        var good = [];
        data.questions.forEach(function (raw) {
          var q = cleanQuestion(raw);
          if (q) good.push(q); else skipped++;
        });
        if (!good.length) return;                     // ignore empty / fully invalid documents
        fillPassages(good);                           // siblings that only carry passageId get the text

        var m = key.match(/^(\d{4})-(\d{4})__t(\d)$/);
        _parsed.push({ cls: cls, subj: subj, legacy: !hasPeriod, key: key,
                       session: m ? m[1] + '/' + m[2] : '', term: m ? Number(m[3]) : 0, questions: good });
      } catch (docErr) {
        console.warn('[QuestionLoader] skipped bad document \"' + (doc && doc.id) + '\":', docErr);
      }
    });
    status.period  = activePeriod;
    status.skipped = skipped;
  }

  // Builds window.questions for one period.
  //   live period : old (no session/term) documents < documents of that period
  //   other period: ONLY documents of that exact period (no fallbacks), so a student never
  //                 gets other-term questions labelled as a different term.
  function rebuild(period) {
    var isLive = samePeriod(period, activePeriod);
    var key = periodKey(period.session, period.term);
    var merged = {}, applied = 0;

    [true, false].forEach(function (legacyPass) {
      _parsed.forEach(function (d) {
        if (legacyPass) { if (!d.legacy || !isLive) return; }
        else if (d.legacy || d.key !== key) return;
        if (!merged[d.cls]) merged[d.cls] = {};
        merged[d.cls][d.subj] = d.questions;
        applied++;
      });
    });

    window.questions = merged;
    _selected = isLive ? null : { session: normSession(period.session), term: normTerm(period.term) };
    status.selected = _selected ? { session: _selected.session, term: _selected.term } : { session: activePeriod.session, term: activePeriod.term };
    if (isLive) {
      status.source = applied > 0 ? 'backend' : 'none';
      status.docs   = applied;
      if (!applied) console.info('[QuestionLoader] no questions saved for ' +
                                 activePeriod.session + ' term ' + activePeriod.term + ' yet.');
    }
  }

  function applySnapshot(snap) { ingest(snap); rebuild(activePeriod); }

  // ── Student-facing period choice ───────────────────────────
  function freeSelectAllowed(classKey) {
    var c = normClass(classKey);
    if (c && typeof _free.classes[c] === 'boolean') return _free.classes[c];
    return _free.all !== false;
  }

  // The class whose question bank is being read: the student's own class, or a class the
  // teacher has opened to them. Anything else falls back to the student's own class.
  function bankClass(viewerKey, examClass) {
    var v = normClass(viewerKey), e = normClass(examClass);
    if (e && e !== v && openClassesFor(v).indexOf(e) >= 0) return e;
    return v;
  }

  // Periods the student can pick: every session/term that has questions for the class whose
  // exams they are taking (their own, or an opened class), plus the live one.
  function periodsFor(classKey, examClass) {
    var c = bankClass(classKey, examClass), seen = {}, out = [];
    function add(session, term, count) {
      var k = periodKey(session, term); if (!k || seen[k]) return;
      seen[k] = 1; out.push({ session: normSession(session), term: normTerm(term), key: k, subjects: count });
    }
    var counts = {};
    _parsed.forEach(function (d) { if (d.cls === c && !d.legacy) counts[d.key] = (counts[d.key] || 0) + 1; });
    _parsed.forEach(function (d) { if (d.cls === c && !d.legacy) add(d.session, d.term, counts[d.key]); });
    add(activePeriod.session, activePeriod.term, counts[periodKey(activePeriod.session, activePeriod.term)] || 0);
    out.sort(function (a, b) { return a.session === b.session ? a.term - b.term : (a.session < b.session ? 1 : -1); });
    return out;
  }

  function readSaved() {
    try {
      var v = JSON.parse(localStorage.getItem(SEL_KEY) || 'null');
      return v && validPeriod(v) ? { session: normSession(v.session), term: normTerm(v.term) } : null;
    } catch (e) { return null; }
  }
  function writeSaved(p) {
    try { if (p) localStorage.setItem(SEL_KEY, JSON.stringify(p)); else localStorage.removeItem(SEL_KEY); } catch (e) {}
  }

  function getSelectedPeriod() {
    return _selected ? { session: _selected.session, term: _selected.term } : { session: activePeriod.session, term: activePeriod.term };
  }

  // Student picks a period. Returns true when applied.
  function selectPeriod(session, term, classKey, examClass) {
    var p = { session: normSession(session), term: normTerm(term) };
    if (!validPeriod(p)) return false;
    if (!samePeriod(p, activePeriod)) {
      if (!freeSelectAllowed(classKey)) return false;
      var ok = periodsFor(classKey, examClass).some(function (x) { return x.key === periodKey(p.session, p.term); });
      if (!ok) return false;
    }
    writeSaved(samePeriod(p, activePeriod) ? null : p);
    rebuild(p);
    return true;
  }

  // Called before the student's exam screen is built and before an exam starts:
  // keeps the saved choice only if it is still allowed and still has questions,
  // otherwise the live period is used.
  function applyForClass(classKey, examClass) {
    var want = readSaved();
    var target = activePeriod;
    if (_taskPeriod && (samePeriod(_taskPeriod, activePeriod) || classHasPeriod(bankClass(classKey, examClass), _taskPeriod))) {
      var curT = getSelectedPeriod();
      if (!samePeriod(curT, _taskPeriod) || !window.questions || !Object.keys(window.questions).length) rebuild(_taskPeriod);
      return getSelectedPeriod();
    }
    if (want && !samePeriod(want, activePeriod) && freeSelectAllowed(classKey) &&
        periodsFor(classKey, examClass).some(function (x) { return x.key === periodKey(want.session, want.term); })) {
      target = want;
    } else if (want) {
      writeSaved(null);
    }
    var cur = getSelectedPeriod();
    if (!samePeriod(cur, target) || !window.questions || !Object.keys(window.questions).length) rebuild(target);
    return getSelectedPeriod();
  }

  // ── Task period override ───────────────────────────────────
  // A task can pin a session/term. While a task day is active the student's
  // questions come from that period, whatever the free-choice setting says.
  // Falls back to the normal period when the class has no questions there.
  var _taskPeriod = null;
  function setTaskPeriod(p) {
    var np = p && validPeriod(p) ? { session: normSession(p.session), term: normTerm(p.term) } : null;
    var changed = (!!np !== !!_taskPeriod) || (np && _taskPeriod && !samePeriod(np, _taskPeriod));
    _taskPeriod = np;
    return !!changed;
  }
  function getTaskPeriod() { return _taskPeriod ? { session: _taskPeriod.session, term: _taskPeriod.term } : null; }
  function classHasPeriod(classKey, p) {
    var c = normClass(classKey), k = periodKey(p.session, p.term);
    return _parsed.some(function (d) { return d.cls === c && !d.legacy && d.key === k; });
  }

  function getFreeSelect() { return JSON.parse(JSON.stringify(_free)); }

  // Subject names a class has in a given session/term, WITHOUT touching window.questions.
  // Mirrors rebuild(): the live period = old undated
  // documents + documents of that period; any other period = ONLY documents of that exact
  // period. Pass classKey = '' (or null) for the subjects of every class. Used by the teacher's
  // task form so the subject list matches the session/term and the class the task really uses.
  function subjectsFor(classKey, period) {
    var c = classKey ? normClass(classKey) : '';
    var p = validPeriod(period)
      ? { session: normSession(period.session), term: normTerm(period.term) }
      : activePeriod;
    var isLive = samePeriod(p, activePeriod), key = periodKey(p.session, p.term);
    var seen = {};
    _parsed.forEach(function (d) {
      if (c && d.cls !== c) return;
      if (d.legacy ? isLive : d.key === key) seen[d.subj] = 1;
    });
    return Object.keys(seen).sort();
  }

  // Cross-class exam access (teacher switch).
  function getCrossClass() { return JSON.parse(JSON.stringify(_open)); }
  // Classes whose exams the given class may take as well as its own.
  function openClassesFor(viewerKey) {
    var v = normClass(viewerKey), out = [];
    if (!v) return out;
    Object.keys(_open).forEach(function (src) {
      if (src !== v && _open[src].indexOf(v) >= 0) out.push(src);
    });
    return out.sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
  }

  // Every class that has at least one saved question document (any session / term).
  function getClasses() {
    var seen = {};
    _parsed.forEach(function (d) { seen[d.cls] = 1; });
    return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
  }

  function load(opts) {
    if (_promise && !(opts && opts.force)) return _promise;

    _promise = (async function () {
      try {
        if (!window.fbDb) throw new Error('Firestore not ready');
        var snap = await withTimeout(window.fbDb.collection(COLLECTION).get(), TIMEOUT_MS);
        if (!snap || snap.empty) {
          console.info('[QuestionLoader] "' + COLLECTION + '" is empty — no questions yet.');
        } else {
          applySnapshot(snap);
        }
        status.error = null;
      } catch (err) {
        status.error = (err && err.message) || String(err);
        console.warn('[QuestionLoader] could not load questions from the backend:', status.error);
      }
      return status;
    })();

    return _promise;
  }

  window.QuestionLoader = {
    load: load, status: status,
    COLLECTION: COLLECTION, MAX_DOC_CHARS: MAX_DOC_CHARS,
    getClasses: getClasses,
    getActivePeriod: function () { return { session: activePeriod.session, term: activePeriod.term }; },
    setTaskPeriod: setTaskPeriod, getTaskPeriod: getTaskPeriod, classHasPeriod: classHasPeriod,
    getSelectedPeriod: getSelectedPeriod, selectPeriod: selectPeriod, applyForClass: applyForClass,
    shuffle: shuffle, shuffleGrouped: shuffleGrouped, fillPassages: fillPassages, shuffleOptions: shuffleOptions, keepsOrder: keepsOrder,
    periodsFor: periodsFor, freeSelectAllowed: freeSelectAllowed, getFreeSelect: getFreeSelect, subjectsFor: subjectsFor,
    getCrossClass: getCrossClass, openClassesFor: openClassesFor,
    defaultPeriod: defaultPeriod, normSession: normSession, normTerm: normTerm,
    periodKey: periodKey, normClass: normClass, slug: slug,
    _cleanQuestion: cleanQuestion
  };
})();
