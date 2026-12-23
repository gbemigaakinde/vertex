/* ============================================================
   js/tasks.js  — v4.7
   ============================================================
   v4.7
   • One target (everyone / a class / a student) can now have SEVERAL tasks.
     The first lives in the document's own fields, later ones under
     `more.<key>`. Saving a new task no longer overwrites the previous one.
   • "This week" shows every task of the week together: each task's title,
     message and days, and one tile per day listing what is due that day.
   • A task never counts for days before it was created (`createdOn`).

   v4.6 fixes
   • Completions are tied to a task VERSION (`rev`), so deleting a task and
     creating a new one no longer inherits the old one's "done" state.
   • The task config rebuilds when the date changes while the page is open.
   • Duplicate dates in a one-off task are ignored; the card shows progress
     when more than one task applies to the same day.

   v4.5 fixes
   • Completion is now tracked per task document (coachingCompletedDocs),
     so finishing an individual task no longer marks the class task done.
     When the individual task is completed the class task takes over again.
   • The dashboard is redrawn when the task config changes, so deleting or
     replacing a task no longer leaves the exam screen locked.

   v4.4 fixes
   • All active task docs that apply to a student are now MERGED
     (previously only the single highest-priority active doc was
     used, so e.g. an active class task hid an active global task
     scheduled for today).  For each date the most specific doc
     (student > class > everyone, one-off before recurring) decides
     the subject restriction and time limit.
   • Open-ended weekly/range tasks no longer silently stop 365 days
     after their start date.
   • loadCoachingTasks() waits for the FIRST snapshot of every task
     document (a repeated snapshot used to release it early).
   • A task's time limit only applies on a day that is a task day.
   • Student profile snapshots re-subscribe task listeners when the
     student's class changes and no longer pin stale completions.
 */

(function () {
  'use strict';

  const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  // How far ahead an open-ended recurring task is expanded.
  const OPEN_ENDED_DAYS_AHEAD = 120;
  // Hard stop for the expansion loop (about 11 years of days).
  const MAX_EXPANSION_DAYS    = 4000;

  /* ─────────────────────────────────────────────────────── */
  /* Phosphor icon helper                                    */
  /* ─────────────────────────────────────────────────────── */
  function _icon(name, size) {
    size = size || 16;
    const icons = {
      ArrowsClockwise: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16h28.69L196.12,79.51a96.07,96.07,0,0,0-131.77,9A8,8,0,0,1,52.6,77.14,112.08,112.08,0,0,1,206.53,66.46L224,83.93V56a8,8,0,1,1,16,0ZM195.4,178.86a96,96,0,0,1-131.53-8.37L47.31,152H76a8,8,0,0,0,0-16H28a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V163.93l17.47,17.61A112.11,112.11,0,0,0,206.89,178.5,8,8,0,1,0,195.4,178.86Z"/></svg>`,
      Check: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z"/></svg>`,
      X: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg>`,
      Circle: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Z"/></svg>`,
      Minus: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z"/></svg>`,
      Confetti: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor"><path d="M228.24,75.06l-116,204a12,12,0,0,1-20.78-12l116-204a12,12,0,1,1,20.78,12ZM36,96a12,12,0,1,0,12-12A12,12,0,0,0,36,96Zm44,52a12,12,0,1,0,12-12A12,12,0,0,0,80,148Zm-24,56a12,12,0,1,0,12-12A12,12,0,0,0,56,204Zm136-96a12,12,0,1,0,12-12A12,12,0,0,0,192,108Zm-20,60a12,12,0,1,0,12-12A12,12,0,0,0,172,168Z"/></svg>`,
    };
    return icons[name] || '';
  }

  function _joinList(items) {
    const list = [];
    (Array.isArray(items) ? items : []).forEach(function (x) {
      const t = String(x == null ? '' : x).trim();
      if (t && list.indexOf(t) === -1) list.push(t);
    });
    if (list.length <= 1) return list.join('');
    if (list.length === 2) return list[0] + ' and ' + list[1];
    return list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1];
  }

  function _localDateStr(date) {
    const d = date || new Date();
    return (
      d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function _parseLocalDate(str) {
    if (!str) return null;
    const p = str.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function _addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }

  function _mondayOf(date) {
    const d   = new Date(date);
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  // Class key for comparisons: "JSS 2" -> "jss2".
  function _classKey(str) {
    return String(str == null ? '' : str).replace(/\s+/g, '').toLowerCase();
  }

  // "jss2" -> "JSS 2" (display only).
  function _classLabel(key) {
    return String(key || '').replace(/^([a-z]+)(\d+)$/i, function (m, a, b) { return a.toUpperCase() + ' ' + b; }).toUpperCase();
  }

  function _classDocId(classStr) {
    return 'class_' + (classStr || '').replace(/\s+/g, '').toLowerCase();
  }

  function _studentDocId(uid) {
    return 'student_' + uid;
  }

  // The id a completion is recorded under: the Firestore doc id plus the
  // task's `rev`. A new `rev` is stamped whenever a task is created (including
  // re-creating one that was deleted) or its requirements change, so a deleted
  // or replaced task can never inherit completions that belonged to the old one.
  function _layerIdOf(docId, doc) {
    return doc && doc.rev ? docId + '@' + doc.rev : docId;
  }

  /* ─────────────────────────────────────────────────────── */
  /* Several tasks inside one coachingTasks document         */
  /* ─────────────────────────────────────────────────────── */
  // A task id is "<docId>" for the task held in the document's own fields,
  // or "<docId>~<key>" for one held under `more.<key>`.
  function _parseTaskId(taskId) {
    const s = String(taskId || '');
    const i = s.indexOf('~');
    return i === -1 ? { docId: s, key: '' } : { docId: s.slice(0, i), key: s.slice(i + 1) };
  }

  // The document id (which says who the task is for) behind a task id.
  function _targetId(taskId) {
    return _parseTaskId(taskId).docId;
  }

  // False for empty placeholders (e.g. a document holding only studentName).
  function _hasTaskContent(x) {
    return !!(x && (x.active !== undefined || x.title || x.recurrence ||
      (Array.isArray(x.dates) && x.dates.length > 0) || x.startDate));
  }

  // Every task stored in one document, oldest first.
  function _tasksInDoc(docId, data) {
    if (!data) return [];
    const out = [];
    const own = Object.assign({}, data);
    delete own.more;
    if (_hasTaskContent(own)) out.push({ id: docId, data: own });
    const more = data.more || {};
    Object.keys(more).forEach(function (key) {
      if (_hasTaskContent(more[key])) out.push({ id: docId + '~' + key, data: more[key] });
    });
    return out.sort(function (a, b) {
      return ((a.data.createdMs || 0) - (b.data.createdMs || 0)) || (a.id < b.id ? -1 : 1);
    });
  }

  // Copy of a document with the task under `key` set to `task` (null removes
  // it). Returns null when nothing is left, so the document can be deleted.
  function _docWithTask(current, key, task) {
    const cur  = current || {};
    const more = Object.assign({}, cur.more || {});
    let own    = Object.assign({}, cur);
    delete own.more;

    if (!key)      own = task ? Object.assign({}, task) : {};
    else if (task) more[key] = task;
    else           delete more[key];

    const hasMore = Object.keys(more).length > 0;
    if (!hasMore && !_hasTaskContent(own)) return null;
    if (hasMore) own.more = more;
    return own;
  }

  function _baseOf(layerId) {
    return String(layerId || '').split('@')[0];
  }

  // Has this student finished the session of ONE task on ONE date?
  // Completions live in coachingCompletedDocs[date] (array of layer ids).
  // Past days keep their history across a replaced task (matched by doc id);
  // today and future days only count the exact task version.
  // Older records only have coachingCompleted[date] = true; that flag is never
  // trusted for today or later by a task created after per-task tracking began.
  function _layerDone(sd, dateStr, layerId, todayStr) {
    sd = sd || {};
    todayStr = todayStr || _localDateStr();
    const rec = (sd.coachingCompletedDocs || {})[dateStr];
    if (Array.isArray(rec)) {
      if (rec.indexOf(layerId) !== -1) return true;
      if (dateStr < todayStr) {
        const base = _baseOf(layerId);
        return rec.some(id => _baseOf(id) === base);
      }
      return false;
    }
    const flat = !!(sd.coachingCompleted || {})[dateStr];
    return flat && (String(layerId).indexOf('@') === -1 || dateStr < todayStr);
  }

  function _resolveSubjectsForDate(doc, dateStr) {
    const ds = doc.dateSubjects || {};

    if (Array.isArray(ds[dateStr])) return ds[dateStr];

    const date = _parseLocalDate(dateStr);
    if (!date) return [];
    const dayName = DAY_NAMES[date.getDay()];
    if (Array.isArray(ds[dayName])) return ds[dayName];

    return [];
  }

  function _resolveTaskDates(doc, opts) {
    if (!doc) return [];
    opts = opts || {};

    const hasCeiling = !!opts.upToDate;
    const ceiling    = opts.upToDate || null;

    const recurrence = doc.recurrence ||
      (Array.isArray(doc.weeklyDays) && doc.weeklyDays.length > 0 ? 'weekly' : 'once');

    if (recurrence === 'once') {
      const raw = Array.isArray(doc.dates) ? Array.from(new Set(doc.dates)) : [];
      return raw
        .filter(d => {
          if (doc.createdOn && d < doc.createdOn)  return false;
          if (opts.fromDate && d < opts.fromDate) return false;
          if (hasCeiling && d > ceiling)          return false;
          return true;
        })
        .sort();
    }

    const startDate = doc.startDate || (Array.isArray(doc.dates) && doc.dates[0]) || null;
    if (!startDate) return [];

    const candidateFloor = opts.fromDate || startDate;
    let floor = candidateFloor > startDate ? candidateFloor : startDate;
    // Days before the task existed could never have been done.
    if (doc.createdOn && doc.createdOn > floor) floor = doc.createdOn;

    const endDate = doc.endDate || null;

    let cap;
    if (hasCeiling && endDate) {
      cap = ceiling < endDate ? ceiling : endDate;
    } else if (hasCeiling) {
      cap = ceiling;
    } else if (endDate) {
      cap = endDate;
    } else {
      // Open-ended: run from the start date until a little way past today
      // (or past the start date if the task has not begun yet).
      const todayStr  = _localDateStr();
      const anchor    = startDate > todayStr ? startDate : todayStr;
      cap = _localDateStr(_addDays(_parseLocalDate(anchor), OPEN_ENDED_DAYS_AHEAD));
    }

    if (floor > cap) return [];

    const activeDayIndices = new Set(
      (doc.weeklyDays || []).map(name => DAY_NAMES.indexOf(name)).filter(i => i !== -1)
    );
    const allDays = activeDayIndices.size === 0 && recurrence === 'range';

    const results  = [];
    let current    = _parseLocalDate(floor);
    const capDate  = _parseLocalDate(cap);

    let guard = 0;
    while (current <= capDate && guard++ < MAX_EXPANSION_DAYS) {
      const dow = current.getDay();
      if (allDays || activeDayIndices.has(dow)) {
        results.push(_localDateStr(current));
      }
      current = _addDays(current, 1);
    }

    return results.sort();
  }

  function _resolveCurrentWeekDates(doc) {
    const monday    = _mondayOf(new Date());
    const sunday    = _addDays(monday, 6);
    const weekStart = _localDateStr(monday);
    const weekEnd   = _localDateStr(sunday);

    // A merged config (see _mergeTaskDocs) already carries its final date list.
    if (doc && doc._merged && Array.isArray(doc.dates)) {
      return doc.dates.filter(d => d >= weekStart && d <= weekEnd).sort();
    }

    return _resolveTaskDates(doc, {
      fromDate:  weekStart,
      upToDate:  weekEnd,
    });
  }

  function _expandTaskDoc(doc, docId) {
    if (!doc) return null;

    const today      = _localDateStr();
    const allDates   = _resolveTaskDates(doc);
    const pastDates  = allDates.filter(d => d <= today);

    const dateSubjects = {};
    allDates.forEach(dateStr => {
      const subjects = _resolveSubjectsForDate(doc, dateStr);
      if (subjects.length > 0) dateSubjects[dateStr] = subjects;
    });

    const recurrence = doc.recurrence ||
      (Array.isArray(doc.weeklyDays) && doc.weeklyDays.length > 0 ? 'weekly' : 'once');

    return Object.assign({}, doc, {
      _docId:       docId ? _layerIdOf(docId, doc) : null,
      dates:        allDates,
      pastDates:    pastDates,
      dateSubjects,
      _isRecurring: recurrence === 'weekly' || recurrence === 'range',
      _isWeekly:    recurrence === 'weekly',
    });
  }

  function _resolveWeeklyDates(doc) {
    return _expandTaskDoc(doc);
  }

  function loadCoachingTasks() {
    const uid        = AppState.userId;
    const classStr   = (AppState.studentData || {}).class || '';
    const classKey   = _classDocId(classStr);
    const studentKey = uid ? _studentDocId(uid) : null;
    const wkAllKey   = 'weekly';
    const wkClassKey = 'weekly_' + classKey;
    const wkStudKey  = uid ? 'weekly_student_' + uid : null;

    AppState.cancelListener('taskGlobal');
    AppState.cancelListener('taskClass');
    AppState.cancelListener('taskStudent');
    AppState.cancelListener('taskWeekly');
    AppState.cancelListener('taskWeeklyClass');
    AppState.cancelListener('taskWeeklyStudent');

    // Remember which class these listeners were built for, so a later
    // class change on the student profile can rebuild them.
    _listenedClass = classStr;

    const _docs = {
      global: null, class: null, student: null,
      weekly: null, weeklyClass: null, weeklyStudent: null,
    };
    // The Firestore document id behind each slot. Completion is tracked per id.
    const _ids = {
      global: 'global', class: classKey, student: studentKey,
      weekly: wkAllKey, weeklyClass: wkClassKey, weeklyStudent: wkStudKey,
    };
    _lastDocs = _docs;
    _lastIds  = _ids;
    _startDayWatcher();

    // Every document must deliver its FIRST snapshot (or error) before the
    // returned promise resolves. Later snapshots of the same document must
    // not count towards that total.
    const _needed   = 4 + (studentKey ? 1 : 0) + (wkStudKey ? 1 : 0);
    const _seen     = {};
    let _seenCount  = 0;
    let _resolveFn  = null;
    const promise   = new Promise(res => { _resolveFn = res; });

    function _markSeen(key) {
      if (!_seen[key]) { _seen[key] = true; _seenCount++; }
      if (_seenCount >= _needed && _resolveFn) { _resolveFn(); _resolveFn = null; }
    }
    function _onSnap(key, snap) {
      _docs[key] = snap.exists ? snap.data() : null;
      _resolveTask(_docs, _ids);
      _markSeen(key);
    }
    function _onErr(key, err) {
      console.error('[tasks] coachingTasks/' + key + ' error:', err);
      _docs[key] = null;
      _resolveTask(_docs, _ids);
      _markSeen(key);
    }

    AppState.registerListener('taskGlobal',
      Db().collection('coachingTasks').doc('global')
        .onSnapshot(s => _onSnap('global', s), e => _onErr('global', e)));

    AppState.registerListener('taskClass',
      Db().collection('coachingTasks').doc(classKey)
        .onSnapshot(s => _onSnap('class', s), e => _onErr('class', e)));

    AppState.registerListener('taskWeekly',
      Db().collection('coachingTasks').doc(wkAllKey)
        .onSnapshot(s => _onSnap('weekly', s), e => _onErr('weekly', e)));

    AppState.registerListener('taskWeeklyClass',
      Db().collection('coachingTasks').doc(wkClassKey)
        .onSnapshot(s => _onSnap('weeklyClass', s), e => _onErr('weeklyClass', e)));

    if (studentKey) {
      AppState.registerListener('taskStudent',
        Db().collection('coachingTasks').doc(studentKey)
          .onSnapshot(s => _onSnap('student', s), e => _onErr('student', e)));
    }

    if (wkStudKey) {
      AppState.registerListener('taskWeeklyStudent',
        Db().collection('coachingTasks').doc(wkStudKey)
          .onSnapshot(s => _onSnap('weeklyStudent', s), e => _onErr('weeklyStudent', e)));
    }

    return promise;
  }

  let _listenedClass = null;
  let _lastDocs      = null;   // latest raw task docs (for re-resolving when the student profile changes)
  let _lastIds       = null;
  let _lastSig       = null;   // fingerprint of what the exam screen depends on
  let _dayWatcher    = null;
  let _watchedDay    = null;

  /* ─────────────────────────────────────────────────────── */
  /* Merge every active task doc that applies to the student */
  /* ─────────────────────────────────────────────────────── */
  // `list` is ordered most-specific first. For every date the first doc in
  // the list that contains that date is the "owner" of that date: its subject
  // restriction (an empty list means "no restriction") and its time limit win.
  function _mergeTaskDocs(list) {
    const today = _localDateStr();
    const sd    = AppState.studentData || {};

    // Every doc that contains a date is a "layer" of that date, most specific
    // first (student > class > everyone). Each layer is completed separately.
    // The date is owned by the first layer that is NOT yet completed, so when
    // an individual task is finished the class task takes over again.
    // Once every layer is completed the date counts as done.
    const layers   = {};
    list.forEach(doc => {
      (doc.dates || []).forEach(d => {
        if (!layers[d]) layers[d] = [];
        layers[d].push(doc);
      });
    });

    const owner      = {};
    const layerIds   = {};
    const pendingIds = {};
    const doneDates  = {};
    Object.keys(layers).forEach(d => {
      const ls      = layers[d];
      const pending = ls.find(x => !_layerDone(sd, d, x._docId));
      layerIds[d]   = ls.map(x => x._docId);
      pendingIds[d] = pending ? pending._docId : null;
      doneDates[d]  = !pending;
      owner[d]      = pending || ls[0];
    });

    const dates     = Object.keys(layers).sort();
    const pastDates = dates.filter(d => d <= today);

    const dateSubjects = {};
    dates.forEach(d => {
      const subj = (owner[d].dateSubjects || {})[d];
      if (Array.isArray(subj) && subj.length > 0) dateSubjects[d] = subj;
    });

    // Doc whose title/message the student sees: today's owner, else the next
    // upcoming session's owner, else the most recent past session's owner,
    // else simply the most specific active doc.
    const nextDate = dates.find(d => d > today);
    const lastDate = pastDates.length ? pastDates[pastDates.length - 1] : null;
    const primary  = owner[today] || (nextDate && owner[nextDate]) || (lastDate && owner[lastDate]) || list[0];

    const todayOwner = owner[today] || null;
    const durationMs = todayOwner && typeof todayOwner.durationMs === 'number' && todayOwner.durationMs > 0
      ? todayOwner.durationMs : null;

    // Class whose question bank each date uses, when the teacher set the task on
    // another class's exams (a class opened to this student's class). Only dates
    // that name one are listed. Whether that class is still open to the student is
    // checked when the exam screen is drawn, because the question loader may not
    // have finished loading yet when the task documents arrive.
    const examClasses = {};
    const ownClassKey = _classKey(sd.class);
    dates.forEach(d => {
      const k = _classKey(owner[d].examClass);
      if (k && k !== ownClassKey) examClasses[d] = k;
    });
    const taskExamClass = (owner[today] && !doneDates[today] && examClasses[today]) ? examClasses[today] : null;

    // Session/term the task pins for today (null = follow the default period).
    let taskPeriod = null;
    if (todayOwner && todayOwner.session && todayOwner.term && !doneDates[today]) {
      taskPeriod = { session: todayOwner.session, term: Number(todayOwner.term) };
    }

    const pOwner = todayOwner || primary;
    const proctorMode = (pOwner && (pOwner.proctorMode === 'video' || pOwner.proctorMode === 'photo')) ? pOwner.proctorMode : 'off';
    return Object.assign({}, primary, {
      proctorMode,
      proctorIntervalSec: (pOwner && pOwner.proctorIntervalSec) || 60,
      screenMode: (pOwner && (pOwner.screenMode === 'shots' || pOwner.screenMode === 'video')) ? pOwner.screenMode : 'off',
      screenIntervalSec: (pOwner && pOwner.screenIntervalSec) || 30,
      screenUnsupported: (pOwner && pOwner.screenUnsupported === 'camera') ? 'camera' : 'block',
      active:       true,
      taskPeriod,
      taskExamClass,
      examClasses,
      dates,
      pastDates,
      dateSubjects,
      durationMs,
      _merged:      true,
      _tasks:       list.map(d => ({      // every active task, in the order sessions are taken
        id:           d._docId,
        title:        d.title || '',
        message:      d.message || '',
        examClass:    _classKey(d.examClass),
        dates:        d.dates,
        dateSubjects: d.dateSubjects,
        isRecurring:  !!d._isRecurring,
      })),
      _layerIds:    layerIds,     // date -> [task doc ids that apply that day]
      _pendingIds:  pendingIds,   // date -> id of the task doc to do next (null when all done)
      _doneDates:   doneDates,    // date -> true when every layer is completed
      _isRecurring: list.some(d => d._isRecurring),
      _isWeekly:    list.some(d => d._isWeekly),
    });
  }

  // Everything the exam screen depends on. When this changes while the
  // student is looking at the dashboard, the dashboard is redrawn so a stale
  // "session complete" / subject restriction can never stay on screen.
  function _taskSignature(cfg) {
    if (!cfg || !cfg.active) return 'inactive';
    const today = _localDateStr();
    const dates = Array.isArray(cfg.dates) ? cfg.dates : [];
    const done  = cfg._doneDates  || {};
    const pend  = cfg._pendingIds || {};
    return JSON.stringify([
      dates.indexOf(today) !== -1,
      !!done[today],
      pend[today] || '',
      (cfg.dateSubjects || {})[today] || [],
      cfg.durationMs || 0,
      dates.find(d => d > today && !done[d]) || '',
      cfg.taskPeriod ? cfg.taskPeriod.session + '|' + cfg.taskPeriod.term : '',
      cfg.taskExamClass || '',
      (cfg._layerIds || {})[today] || [],
    ]);
  }

  function _resolveTask(docs, ids) {
    ids = ids || _lastIds || {};

    function expand(doc, id) {
      return _tasksInDoc(id, doc).map(t => _expandTaskDoc(t.data, t.id));
    }

    // Most specific first. A one-off doc is listed before the recurring doc
    // of the same scope because it is the more deliberate instruction. Tasks
    // that share a document are taken in the order they were created.
    const ordered = [].concat(
      expand(docs.student,       ids.student),
      expand(docs.weeklyStudent, ids.weeklyStudent),
      expand(docs.class,         ids.class),
      expand(docs.weeklyClass,   ids.weeklyClass),
      expand(docs.global,        ids.global),
      expand(docs.weekly,        ids.weekly)
    ).filter(d => d && d.active === true);

    const resolved = ordered.length > 0 ? _mergeTaskDocs(ordered) : { active: false };

    AppState.currentTaskConfig = resolved;

    // Pin the task's session/term for the exam questions (or release it).
    try {
      if (window.QuestionLoader && QuestionLoader.setTaskPeriod) {
        QuestionLoader.setTaskPeriod(resolved.active ? resolved.taskPeriod : null);
      }
    } catch (e) { console.warn('[tasks] task period failed:', e); }

    const sig     = _taskSignature(resolved);
    const changed = _lastSig !== null && sig !== _lastSig;
    _lastSig      = sig;

    if (!document.getElementById('tasksContainer')) return;

    // The dashboard (subject picker, "session complete" card, restrictions)
    // is drawn from the task config, so it must be redrawn when that changes,
    // for example when the teacher deletes or replaces a task.
    // Draw the task card straight away so it is never missing, even if the
    // full dashboard redraw below is skipped or fails.
    renderTasksHTML();
    if (changed && !AppState.exam && window.Exam && typeof window.Exam.renderSubjectSelection === 'function') {
      window.Exam.renderSubjectSelection().catch(err => console.warn('[tasks] dashboard refresh failed:', err));
    }
  }

  // The task config is built around "today". When the date rolls over while
  // the page stays open (or the phone wakes up the next morning), rebuild it so
  // yesterday's "session complete" lock does not linger.
  function _startDayWatcher() {
    _watchedDay = _localDateStr();
    if (_dayWatcher) return;
    const check = function () {
      const now = _localDateStr();
      if (now !== _watchedDay) {
        _watchedDay = now;
        if (_lastDocs) _resolveTask(_lastDocs, _lastIds);
      }
    };
    _dayWatcher = setInterval(check, 30000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) check();
    });
  }

  // Re-resolve with the task docs we already have (used after the student's
  // own completion records change).
  function refresh() {
    if (_lastDocs) _resolveTask(_lastDocs, _lastIds);
  }

  async function loadStudentMessages() {
    const uid = AppState.userId;
    if (!uid) { AppState.studentMessages = []; return []; }

    try {
      const snap = await Db()
        .collection('privateMessages')
        .where('recipientId', '==', uid)
        .get();

      const now = Date.now();
      const messages = snap.docs
        .map(doc => Object.assign({ id: doc.id }, doc.data()))
        .filter(m => {
          if (!m.expiresAt) return true;
          const ms = m.expiresAt.toDate
            ? m.expiresAt.toDate().getTime()
            : new Date(m.expiresAt).getTime();
          return ms > now;
        })
        .sort((a, b) => {
          const ta = a.sentAt && a.sentAt.toDate ? a.sentAt.toDate().getTime() : 0;
          const tb = b.sentAt && b.sentAt.toDate ? b.sentAt.toDate().getTime() : 0;
          return tb - ta;
        });

      AppState.studentMessages = messages;
      return messages;
    } catch (err) {
      console.error('[tasks] Failed to load private messages:', err);
      AppState.studentMessages = [];
      return [];
    }
  }

  function listenForStudentUpdates() {
    const uid = AppState.userId;
    if (!uid) return Promise.resolve();

    AppState.cancelListener('studentProfile');

    const unsub = Db()
      .collection('students').doc(uid)
      .onSnapshot(
        snap => {
          if (snap.exists) {
            const incoming = snap.data();

            // The server copy is the truth. Only while this client still has
            // unconfirmed local writes do we protect a completion we just made
            // from being overwritten by an older snapshot.
            const meta       = snap.metadata || {};
            const unconfirmed = !!(meta.hasPendingWrites || meta.fromCache);
            const existingCompleted =
              (AppState.studentData && AppState.studentData.coachingCompleted) || {};
            const incomingCompleted = incoming.coachingCompleted || {};

            const mergedCompleted = unconfirmed
              ? Object.assign({}, incomingCompleted, existingCompleted)
              : Object.assign({}, incomingCompleted);

            const incomingDocs = incoming.coachingCompletedDocs || {};
            const existingDocs = (AppState.studentData && AppState.studentData.coachingCompletedDocs) || {};
            const mergedDocs   = {};
            const docDates     = new Set(Object.keys(incomingDocs).concat(unconfirmed ? Object.keys(existingDocs) : []));
            docDates.forEach(d => {
              const a = Array.isArray(incomingDocs[d]) ? incomingDocs[d] : [];
              const b = unconfirmed && Array.isArray(existingDocs[d]) ? existingDocs[d] : [];
              mergedDocs[d] = Array.from(new Set(a.concat(b)));
            });

            AppState.studentData = Object.assign(
              {},
              AppState.studentData,
              incoming,
              { coachingCompleted: mergedCompleted, coachingCompletedDocs: mergedDocs }
            );

            // Moved to another class? The class-level task documents are
            // different ones, so the task listeners must be rebuilt.
            if (_listenedClass !== null && (incoming.class || '') !== _listenedClass) {
              loadCoachingTasks().catch(err => console.warn('[tasks] reload after class change:', err));
            }

            // Completion records changed, so which task is "next" may have too.
            if (_lastDocs) {
              _resolveTask(_lastDocs, _lastIds);
            } else if (document.getElementById('tasksContainer')) {
              renderTasksHTML();
            }
          }
        },
        err => console.error('[tasks] Student update listener error:', err)
      );

    AppState.registerListener('studentProfile', unsub);

    return Promise.all([
      loadCoachingTasks().catch(err => console.warn('[tasks] loadCoachingTasks error:', err)),
      loadStudentMessages().catch(err => console.warn('[tasks] loadStudentMessages error:', err)),
    ]);
  }

  function _shortDay(dateStr, withMonth) {
    const opts = { weekday: 'short', day: 'numeric' };
    if (withMonth) opts.month = 'short';
    return _parseLocalDate(dateStr).toLocaleDateString('en-GB', opts);
  }

  function renderTasksHTML() {
    const container = document.getElementById('tasksContainer');
    if (!container) return;

    const currentTask = AppState.currentTaskConfig || {};
    const studentData = AppState.studentData       || {};

    if (!currentTask.active) { container.innerHTML = ''; return; }

    const allDates = Array.isArray(currentTask.dates) ? currentTask.dates : [];
    if (allDates.length === 0) { container.innerHTML = ''; return; }

    const todayStr  = _localDateStr();
    const pastDates = Array.isArray(currentTask.pastDates)
      ? currentTask.pastDates
      : allDates.filter(d => d <= todayStr);

    // A date is done only when every task that applies that day is completed.
    const completed = currentTask._doneDates || studentData.coachingCompleted || {};

    const totalPast   = pastDates.length;
    const totalDone   = pastDates.filter(d => completed[d]).length;
    const totalMissed = pastDates.filter(d => d < todayStr && !completed[d]).length;

    const weekDates = _resolveCurrentWeekDates(currentTask);

    let displayDates;
    if (weekDates.length > 0) {
      displayDates = weekDates;
    } else {
      const nearPast   = allDates.filter(d => d <= todayStr).slice(-3);
      const nearFuture = allDates.filter(d => d > todayStr).slice(0, 4);
      displayDates     = [...nearPast, ...nearFuture];
    }

    if (displayDates.length === 0) { container.innerHTML = ''; return; }

    const layerIds = currentTask._layerIds || {};
    const isDoneOn = (taskId, dateStr) => _layerDone(studentData, dateStr, taskId, todayStr);

    // The tasks that have at least one session in the days being shown,
    // in the order of their first day.
    const tasks = (currentTask._tasks || [])
      .map(t => Object.assign({}, t, { shown: displayDates.filter(d => (layerIds[d] || []).indexOf(t.id) !== -1) }))
      .filter(t => t.shown.length > 0)
      .sort((a, b) => (a.shown[0] < b.shown[0] ? -1 : a.shown[0] > b.shown[0] ? 1 : 0));
    const several   = tasks.length > 1;
    const taskById  = {};
    tasks.forEach(t => { taskById[t.id] = t; });
    const weekLabel = weekDates.length > 0 ? 'This Week' : 'Sessions';

    let weekDoneCount   = 0;
    let weekMissedCount = 0;

    const datesHTML = displayDates.map(dateStr => {
      const formatted = _parseLocalDate(dateStr).toLocaleDateString('en-GB', {
        weekday: 'short', day: 'numeric', month: 'short',
      });

      const isDone   = !!completed[dateStr];
      const isPast   = dateStr < todayStr;
      const isToday  = dateStr === todayStr;
      const isMissed = isPast && !isDone;

      if (isDone)        weekDoneCount++;
      else if (isMissed) weekMissedCount++;

      const dayLayers = layerIds[dateStr] || [];
      const dayDoneN  = dayLayers.filter(id => isDoneOn(id, dateStr)).length;
      const multiNote = dayLayers.length > 1 && !isDone && (isToday || isMissed)
        ? ' · ' + dayDoneN + '/' + dayLayers.length : '';

      let state, iconName, labelText;
      if (isDone)        { state = 'done';     iconName = 'Check';  labelText = 'Done'; }
      else if (isMissed) { state = 'missed';   iconName = 'X';      labelText = 'Missed' + multiNote; }
      else if (isToday)  { state = 'today';    iconName = 'Circle'; labelText = 'Today' + multiNote; }
      else               { state = 'upcoming'; iconName = 'Minus';  labelText = 'Upcoming'; }

      // One row per thing to sit that day: which task (when there are
      // several this week), its subjects and the class whose exam it uses.
      const rows = dayLayers.map(id => {
        const t = taskById[id];
        if (!t) return '';
        const subjects = _resolveSubjectsForDate(t, dateStr);
        const ownClass = _classKey(studentData.class);
        const parts = [];
        if (several) {
          const mark = dayLayers.length > 1 && isDoneOn(id, dateStr) ? '✓ ' : '';
          parts.push('<span class="vtx-day__task">' + mark + _esc(t.title || 'Task') + '</span>');
        }
        if (subjects.length) parts.push('<span class="vtx-day__subj">' + _esc(_joinList(subjects)) + '</span>');
        if (t.examClass && t.examClass !== ownClass) {
          parts.push('<span class="vtx-day__class">' + _esc(_classLabel(t.examClass)) + ' exam</span>');
        }
        return parts.length ? '<li>' + parts.join('') + '</li>' : '';
      }).join('');

      return '<div class="vtx-day is-' + state + (isToday ? ' is-current' : '') + '">' +
        '<p class="vtx-day__date">' + _esc(formatted) + '</p>' +
        '<p class="vtx-day__icon">' + _icon(iconName, 20) + '</p>' +
        '<p class="vtx-day__label">' + labelText + '</p>' +
        (rows ? '<ul class="vtx-day__list">' + rows + '</ul>' : '') +
        '</div>';
    }).join('');

    const recurringBadge =
      '<span class="vtx-tasks__badge">' + _icon('ArrowsClockwise', 11) + ' Recurring</span>';

    const messageHTML = text =>
      '<p class="vtx-tasks__msg">' + _esc(text).replace(/\n/g, '<br>') + '</p>';

    let title, intro;
    if (several) {
      title = weekDates.length > 0 ? 'This week\u2019s tasks' : 'Your tasks';
      intro = '<ul class="vtx-tasks__list">' + tasks.map(t => {
        const done = t.shown.filter(d => isDoneOn(t.id, d)).length;
        return '<li class="vtx-tasks__item">' +
          '<div class="vtx-tasks__itemhead">' +
          '<h4>' + _esc(t.title || 'Task') + '</h4>' +
          (t.isRecurring ? recurringBadge : '') +
          '<span class="vtx-tasks__count">' + done + '/' + t.shown.length + ' done</span>' +
          '</div>' +
          '<p class="vtx-tasks__days">' + _esc(t.shown.map(d => _shortDay(d, weekDates.length === 0)).join(' · ')) + '</p>' +
          (t.message ? messageHTML(t.message) : '') +
          '</li>';
      }).join('') + '</ul>';
    } else {
      const only = tasks[0] || currentTask;
      title = only.title || 'Coaching Tasks';
      intro = messageHTML(only.message || 'Complete the tests on these dates!');
    }

    const historyBadge = totalPast > displayDates.filter(d => d <= todayStr).length
      ? '<div class="vtx-tasks__history"><span>All-time history</span><div>' +
        '<span class="is-done">' + _icon('Check', 13) + ' ' + totalDone + ' done</span>' +
        (totalMissed > 0 ? '<span class="is-missed">' + _icon('X', 13) + ' ' + totalMissed + ' missed</span>' : '') +
        '<span>' + totalPast + ' total</span></div></div>'
      : '';

    const pastThisWeek = displayDates.filter(d => d <= todayStr).length;
    const allSessionsThisWeekDone = displayDates.every(d => !!completed[d]);
    const allFutureThisWeek       = displayDates.every(d => d > todayStr);

    const statusBadge = allSessionsThisWeekDone && !allFutureThisWeek
      ? '<div class="vtx-tasks__status is-done"><p>' + _icon('Confetti', 18) + ' This week: all done!</p></div>'
      : weekMissedCount > 0
        ? '<div class="vtx-tasks__status is-missed"><p>' +
          weekDoneCount + '/' + pastThisWeek + ' done this week — ' + weekMissedCount + ' missed. Keep going!</p></div>'
        : '';

    container.innerHTML =
      '<div class="vtx-tasks">' +
      '<div class="vtx-tasks__head">' +
      '<div class="vtx-tasks__title"><h3>' + _esc(title) + '</h3>' +
      (!several && tasks[0] && tasks[0].isRecurring ? recurringBadge : '') +
      '</div>' +
      '<span class="vtx-tasks__total">' + totalDone + '/' + totalPast + ' all-time</span>' +
      '</div>' +
      intro +
      '<p class="vtx-tasks__label">' + weekLabel + '</p>' +
      '<div class="vtx-tasks__grid">' + datesHTML + '</div>' +
      statusBadge +
      historyBadge +
      '</div>';
  }

  function cancelListeners() {
    AppState.cancelListener('taskGlobal');
    AppState.cancelListener('taskClass');
    AppState.cancelListener('taskStudent');
    AppState.cancelListener('taskWeekly');
    AppState.cancelListener('taskWeeklyClass');
    AppState.cancelListener('taskWeeklyStudent');
    AppState.cancelListener('studentProfile');
    _listenedClass = null;
    _lastDocs = null;
    _lastIds  = null;
    _lastSig  = null;
  }

  function _esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function Db() { return window.fbDb; }

  window.Tasks = {
    loadCoachingTasks,
    listenForStudentUpdates,
    loadStudentMessages,
    renderTasksHTML,
    refresh,
    layerDone: _layerDone,
    layerIdOf: _layerIdOf,
    tasksInDoc: _tasksInDoc,
    docWithTask: _docWithTask,
    parseTaskId: _parseTaskId,
    targetId: _targetId,
    hasTaskContent: _hasTaskContent,
    cancelListeners,
    _localDateStr,
    _classDocId,
    _classKey,
    _studentDocId,
    _expandTaskDoc,
    _resolveWeeklyDates,
    _resolveTaskDates,
    _resolveCurrentWeekDates,
    _resolveSubjectsForDate,
  };

})();
