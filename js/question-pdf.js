/* ============================================================
   js/question-pdf.js — Printable question paper (PDF) for teachers / admins

   Builds a clean, two-column A4 document from the questions stored in
   Firestore (collection "questionBank") and hands it to the browser's own
   print engine, so the teacher chooses "Save as PDF" (or prints straight away).
   Using the browser keeps every symbol, passage, KaTeX formula and SVG diagram
   exactly as students see it, which a canvas/PDF library cannot do.

   Layout
   ------
   - A4 pages; every page is split into TWO columns so a sheet can be
     folded / cut / photocopied economically.
   - Selected sessions and terms are printed in order (oldest first). Each
     term starts on a new page, with its questions in two columns.
   - Answers + explanations for a term are printed AFTER that term's
     questions, on their own page(s), never directly under a question.
   - Black ink + grey rules only (one very dark accent), so colour and
     black-and-white printers give the same result.

   Public API
   ----------
     QuestionPdf.listSources(classKey)  -> Promise<[{ subject, session, term, key, count }]>
     QuestionPdf.generate({ classKey, subject, periods:[{session,term}|{legacy:true}], answers:true })
                                        -> Promise<{ ok, count, reason? }>  (opens the print dialog)
     QuestionPdf.buildHtml(model, opts) -> string   (pure; used by generate and by tests)
   ============================================================ */
(function () {
  'use strict';

  var QL = function () { return window.QuestionLoader; };
  var LEGACY = 'legacy';                       // period key for documents saved without a session / term

  /* ───────── text helpers ───────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cssStr(s) { return String(s).replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' '); }

  // Symbols the exam screen swaps in for a few LaTeX words that sit OUTSIDE $…$ (same list as js/exam.js).
  function simpleLatex(str) {
    var blocks = [];
    str = String(str == null ? '' : str).replace(/\$\$[\s\S]*?\$\$|\$[^$]*?\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, function (m) {
      blocks.push(m); return '%%MATH_' + (blocks.length - 1) + '%%';
    });
    str = str
      .replace(/\\implies/g, '⟹').replace(/\\Rightarrow/g, '⇒').replace(/\\rightarrow/g, '→')
      .replace(/\\leftarrow/g, '←').replace(/\\leftrightarrow/g, '↔')
      .replace(/\\geq/g, '≥').replace(/\\leq/g, '≤').replace(/\\neq/g, '≠')
      .replace(/\\approx/g, '≈').replace(/\\times/g, '×').replace(/\\div/g, '÷')
      .replace(/\\pm/g, '±').replace(/\\cdot/g, '·')
      .replace(/\^\\circ/g, '°').replace(/\\degree/g, '°').replace(/\\infty/g, '∞')
      .replace(/\\pi/g, 'π').replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β')
      .replace(/\\gamma/g, 'γ').replace(/\\delta/g, 'δ').replace(/\\theta/g, 'θ')
      .replace(/\\lambda/g, 'λ').replace(/\\mu/g, 'μ').replace(/\\sigma/g, 'σ').replace(/\\omega/g, 'ω')
      .replace(/\\notin/g, '∉').replace(/\\in/g, '∈').replace(/\\subset/g, '⊂')
      .replace(/\\cup/g, '∪').replace(/\\cap/g, '∩').replace(/\\emptyset/g, '∅')
      .replace(/\\therefore/g, '∴').replace(/\\because/g, '∵');
    return str.replace(/%%MATH_(\d+)%%/g, function (_, i) { return blocks[parseInt(i, 10)]; });
  }

  // Escapes everything, then restores a small whitelist of harmless tags (same as the exam screen).
  function rich(str) {
    var clean = String(str == null ? '' : str).replace(/[\u00A0\u2007\u202F\u2060\u200B]/g, ' ');
    return esc(simpleLatex(clean)).replace(/&lt;(\/?)(br|em|strong|i|b|u|sub|sup)\s*\/?&gt;/gi, function (m, close, tag) {
      tag = tag.toLowerCase();
      return tag === 'br' ? '<br>' : '<' + close + tag + '>';
    });
  }

  function svgHtml(value, cls) {
    var list = Array.isArray(value) ? value : (value ? [value] : []), out = '';
    list.forEach(function (v) {
      var src = typeof v === 'string' ? v : (v && typeof v.svg === 'string' ? v.svg : '');
      if (!src) return;
      if (!window.SvgDiagram || !SvgDiagram.sanitize) return;           // never print unchecked markup
      var r = SvgDiagram.sanitize(src);
      if (!r.ok) return;
      var w = r.width ? Math.min(360, Math.max(60, r.width)) : (cls === 'opt' ? 110 : 230);
      if (cls === 'opt') w = Math.min(w, 130);
      out += '<figure class="fig fig-' + cls + '"><div class="fig-in" style="max-width:' + Math.round(w) + 'px">' + r.markup + '</div></figure>';
    });
    return out;
  }

  var LETTERS = 'ABCDEFGH';
  function letter(i) { return LETTERS.charAt(i) || '?'; }

  /* ───────── model ─────────
     model = { className, subject, generated, sections: [ { session, term, legacy, questions:[…] } ] }  */
  // One muted, dark hue per term (dark enough to print as a clear dark grey on a black-and-white printer;
  // the light tint is only a background wash). Text itself always stays near-black.
  var HUES = {
    1: { c: '#0b6b68', t: '#e6f2f1' },     // deep teal
    2: { c: '#a8480c', t: '#fbede2' },     // burnt amber
    3: { c: '#27479e', t: '#e8edf9' },     // ink blue
    0: { c: '#3b4a5f', t: '#eceff3' }      // slate (general bank)
  };
  function hueStyle(sec) { var h = HUES[sec.legacy ? 0 : sec.term] || HUES[0]; return '--c:' + h.c + ';--t:' + h.t; }

  function periodTitle(sec) {
    if (sec.legacy) return { big: 'General bank', small: 'no session or term' };
    return { big: 'Term ' + sec.term, small: sec.session + ' session' };
  }

  function optionLayout(q) {
    if ((q.optSvg || []).some(Boolean)) return 'grid';
    var max = 0;
    q.opts.forEach(function (o) { max = Math.max(max, String(o).replace(/<[^>]+>|\$/g, '').length); });
    if (q.opts.length <= 4 && max <= 5) return 'row';
    if (max <= 24) return 'grid';
    return 'stack';
  }

  function questionHtml(q, n) {
    var lay = optionLayout(q), opts = '';
    q.opts.forEach(function (o, i) {
      var osv = q.optSvg ? svgHtml(q.optSvg[i], 'opt') : '';
      opts += '<li><span class="ol">' + letter(i) + '</span><span class="ot">' + (String(o).trim() ? rich(o) : '') + osv + '</span></li>';
    });
    return '<article class="q"><div class="qn">' + n + '</div><div class="qb">' +
      (q.q && String(q.q).trim() ? '<div class="qt">' + rich(q.q) + '</div>' : '') +
      svgHtml(q.svg, 'q') +
      '<ol class="opts opts-' + lay + '">' + opts + '</ol></div></article>';
  }

  function passageHtml(q, first, count) {
    return '<section class="passage"><header><span class="pk">' + esc(q.passageTitle || 'Passage') + '</span>' +
      (count > 1 ? '<span class="pc">Questions ' + first + '–' + (first + count - 1) + '</span>' : '') + '</header>' +
      '<div class="pb">' + rich(q.passage) + '</div></section>';
  }

  // Closing mark, placed INSIDE the last entry. A separate element after the columns can be pushed onto a
  // page of its own when the last page is full (checked with 14-40 questions); inside the entry it cannot.
  var END = '<div class="end"><i></i>End of paper</div>';
  function withEnd(html) {
    var i = html.lastIndexOf('</article>');
    return i < 0 ? html + END : html.slice(0, i) + END + html.slice(i);
  }

  function questionsBlock(list) {
    var html = '', i = 0;
    while (i < list.length) {
      var q = list[i];
      if (q.passageId && q.passage) {
        var j = i, cnt = 0;
        while (j < list.length && list[j].passageId === q.passageId) { cnt++; j++; }
        html += passageHtml(q, i + 1, cnt);
      }
      html += questionHtml(q, i + 1);
      i++;
    }
    return html;
  }

  function answersBlock(list) {
    var key = '', ex = '';
    list.forEach(function (q, i) {
      var n = i + 1, L = letter(q.ans);
      key += '<div class="k"><span class="kn">' + n + '</span><span class="kl">' + L + '</span></div>';
      var ansText = String(q.opts[q.ans] == null ? '' : q.opts[q.ans]).trim();
      var hasExp = (q.exp && String(q.exp).trim()) || q.expSvg;
      ex += '<article class="ex"><div class="exh"><span class="exn">' + n + '</span><span class="exl">' + L + '</span>' +
        (ansText ? '<span class="exa">' + rich(ansText) + '</span>' : '') + '</div>' +
        (hasExp ? '<div class="ext">' + rich(q.exp || '') + '</div>' + svgHtml(q.expSvg, 'exp') : '') + '</article>';
    });
    return { key: key, ex: ex };
  }

  function css(model) {
    var head = (model.className || '').toUpperCase() + ' · ' + model.subject;
    return '' +
'@page{size:A4;margin:23mm 13mm 17mm;' +
  '@top-left{content:"VERTEX";font:600 6.4pt/1 Inter,"Helvetica Neue",Arial,sans-serif;letter-spacing:.24em;color:#111;vertical-align:bottom;background:linear-gradient(#9aa0a8,#9aa0a8) no-repeat 0 calc(100% - 4.6mm)/100% .35pt;padding-bottom:7mm;}' +
  '@top-right{content:"' + cssStr(head) + '";font:500 6.8pt/1 Inter,"Helvetica Neue",Arial,sans-serif;letter-spacing:.04em;color:#444;vertical-align:bottom;background:linear-gradient(#9aa0a8,#9aa0a8) no-repeat 0 calc(100% - 4.6mm)/100% .35pt;padding-bottom:7mm;}' +
  '@bottom-center{content:counter(page) " / " counter(pages);font:500 6.8pt/1 Inter,"Helvetica Neue",Arial,sans-serif;color:#555;letter-spacing:.06em;vertical-align:top;padding-top:3mm;}' +
'}' +
'@page :first{@top-left{content:none;background:none}@top-right{content:none;background:none}}' +
'*{box-sizing:border-box}' +
'html{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
'body{margin:0;color:#111;background:#fff;font:400 8.9pt/1.45 Inter,"Helvetica Neue",Arial,"Segoe UI",sans-serif;font-feature-settings:"tnum" 1,"cv11" 1;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;overflow-wrap:break-word;hyphens:manual}' +
'p{margin:0}' +

/* masthead */
'.mast{margin:0 0 8mm;break-after:avoid}' +
'.brand{display:flex;align-items:center;justify-content:space-between;margin-bottom:8mm}' +
'.brand b{font-weight:800;font-size:8pt;letter-spacing:.34em;text-transform:uppercase;color:#0b6b68}' +
'.brand span{font-size:7pt;letter-spacing:.1em;text-transform:uppercase;color:#555}' +
'.mast h1{margin:0;font-weight:800;font-size:29pt;line-height:1.04;letter-spacing:-.028em}' +
'.mast .sub{margin-top:2.6mm;font-size:11pt;font-weight:600;color:#333;letter-spacing:.02em}' +
'.mast .sub i{display:inline-block;width:1.1mm;height:1.1mm;border-radius:50%;background:#a8480c;margin:0 2.4mm;vertical-align:middle;position:relative;top:-.2mm}' +
'.mast .sub{font-weight:500}' +
'.strip{display:flex;margin-top:5.5mm;height:1.5mm;width:34mm;border-radius:1mm;overflow:hidden}' +
'.strip span{flex:1}' +

/* sections */
'.sec{break-before:page}' +
'.sec.first{break-before:auto}' +
'.banner{display:flex;align-items:baseline;justify-content:space-between;gap:6mm;padding:0 0 2.6mm;margin:0 0 4.5mm;border-bottom:1.4pt solid var(--c);break-after:avoid}' +
'.banner h2{margin:0;font-size:15.5pt;font-weight:800;letter-spacing:-.015em;line-height:1.1;color:var(--c)}' +
'.banner h2 em{font-style:normal;font-weight:500;color:#555;margin-left:1mm}' +
'.banner .bm{font-size:7pt;letter-spacing:.1em;text-transform:uppercase;color:var(--c);font-weight:700;text-align:right;white-space:nowrap;background:var(--t);padding:1.1mm 2.4mm;border-radius:5mm}' +
'.cols{column-count:2;column-gap:9mm;column-rule:.4pt solid #cfd3d8;orphans:3;widows:3}' +

/* question */
'.q{display:grid;grid-template-columns:6.2mm 1fr;column-gap:1.6mm;margin:0 0 4.4mm;break-inside:avoid;page-break-inside:avoid}' +
'.qn{font-weight:800;font-size:8.9pt;line-height:1.45;text-align:right;padding-right:.6mm;color:var(--c);font-variant-numeric:tabular-nums}' +
'.qt{white-space:pre-line;font-weight:500;line-height:1.42}' +
'.qt u,.ot u{text-underline-offset:.5pt}' +
'.opts{list-style:none;margin:1.7mm 0 0;padding:0;display:grid;gap:1.05mm 3mm}' +
'.opts-stack{grid-template-columns:1fr}' +
'.opts-grid{grid-template-columns:1fr 1fr}' +
'.opts-row{grid-template-columns:repeat(4,auto);justify-content:start;column-gap:5mm}.opts-row .ot{white-space:nowrap}' +
'.opts li{display:flex;align-items:baseline;gap:1.5mm;min-width:0;break-inside:avoid}' +
'.ol{flex:none;display:inline-flex;align-items:center;justify-content:center;width:3.7mm;height:3.7mm;border:.7pt solid var(--c);background:var(--t);color:var(--c);border-radius:50%;font-size:5.9pt;font-weight:800;line-height:1;position:relative;top:.1mm;letter-spacing:0}' +
'.ot{min-width:0;line-height:1.38;color:#1a1a1a}' +

/* passage */
'.passage{margin:0 0 4.4mm;padding:2.6mm 3mm 2.4mm 3.4mm;border-left:2pt solid var(--c);background:var(--t);border-radius:0 1.6mm 1.6mm 0;break-inside:auto}' +
'.passage header{display:flex;align-items:baseline;justify-content:space-between;gap:3mm;margin:0 0 1.6mm;break-after:avoid}' +
'.pk{font-size:6.2pt;letter-spacing:.17em;text-transform:uppercase;font-weight:800;color:var(--c)}' +
'.pc{font-size:6.2pt;color:#555;letter-spacing:.06em;font-weight:500}' +
'.pb{font:400 8.5pt/1.55 "Source Serif 4",Georgia,"Times New Roman",serif;white-space:pre-line;color:#1a1a1a;orphans:3;widows:3}' +

/* figures */
'.fig{margin:1.8mm 0 0;break-inside:avoid}' +
'.fig-in{width:100%}' +
'.fig svg{display:block;width:100%;height:auto;max-height:62mm}' +
'.fig-opt{margin:.6mm 0 0}' +
'.fig-opt svg{max-height:22mm}' +

/* answers */
'.keyhead,.exhead{margin:0 0 2.6mm;font-size:6.6pt;letter-spacing:.18em;text-transform:uppercase;font-weight:800;color:var(--c);break-after:avoid}' +
'.keygrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(15.5mm,1fr));gap:0;border-top:.6pt solid var(--c);border-left:.6pt solid var(--c);margin:0 0 7mm;border-radius:1mm 0 0 0}' +
'.k{display:flex;align-items:center;justify-content:space-between;padding:1.5mm 2.2mm;border-right:.6pt solid var(--c);border-bottom:.6pt solid var(--c);break-inside:avoid}' +
'.kn{font-size:7pt;color:#555;font-weight:500}' +
'.kl{font-size:9pt;font-weight:800;letter-spacing:.02em;color:var(--c)}' +
'.ex{margin:0 0 3.2mm;padding:0 0 3.2mm;border-bottom:.4pt solid #d5d8dd;break-inside:avoid;page-break-inside:avoid}' +
'.ex:last-child{border-bottom:0}' +
'.exh{display:flex;align-items:baseline;gap:1.6mm;margin:0 0 .9mm}' +
'.exn{font-weight:800;color:var(--c);min-width:6.2mm;text-align:right;font-variant-numeric:tabular-nums}' +
'.exl{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:3.9mm;height:3.9mm;padding:0 .8mm;background:var(--c);color:#fff;border-radius:1mm;font-size:6.2pt;font-weight:700;line-height:1;position:relative;top:.3mm}' +
'.exa{font-weight:600;min-width:0}' +
'.ext{margin-left:7.8mm;color:#2a2a2a;font-size:8.3pt;line-height:1.48;white-space:pre-line}' +
'.fig-exp{margin-left:7.8mm}' +
'.end{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:2.2mm;margin:7mm 0 1mm;font-size:6.2pt;letter-spacing:.3em;text-transform:uppercase;color:#555;font-weight:700;break-inside:avoid}' +
'.end i{display:block;width:16mm;height:1.3mm;border-radius:1mm;background:var(--c)}' +

/* KaTeX: keep it inline with the text and a touch smaller */
'.katex{font-size:1.04em}' +
'.katex-display{margin:1.2mm 0}' +
'@media screen{body{background:#e9ebee;padding:8mm 0}.page-sheet{width:210mm;min-height:297mm;margin:0 auto;background:#fff;padding:23mm 13mm 17mm;box-shadow:0 2px 14px rgba(0,0,0,.15)}}';
  }

  function buildHtml(model, opts) {
    opts = opts || {};
    var withAnswers = opts.answers !== false;
    var total = 0, periods = [];
    model.sections.forEach(function (s) { total += s.questions.length; if (!s.legacy) periods.push(s); });

    var when = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    var body = '<header class="mast"><div class="brand"><b>Vertex</b><span>' + esc(when) + '</span></div>' +
      '<h1>' + esc(model.subject) + '</h1>' +
      '<div class="sub">' + esc((model.className || '').toUpperCase()) +
        (model.sections.length > 1 ? '<i></i>' + total + ' questions in total' : '') + '</div>' +
      '<div class="strip"><span style="background:' + HUES[1].c + '"></span><span style="background:' + HUES[2].c + '"></span><span style="background:' + HUES[3].c + '"></span></div></header>';

    model.sections.forEach(function (sec, idx) {
      var pt = periodTitle(sec), n = sec.questions.length, last = idx === model.sections.length - 1;
      var qs = questionsBlock(sec.questions);
      body += '<section class="sec' + (idx === 0 ? ' first' : '') + '" style="' + hueStyle(sec) + '">' +
        '<div class="banner"><h2>' + esc(pt.big) + ' <em>' + esc(pt.small) + '</em></h2><div class="bm">' + n + ' question' + (n === 1 ? '' : 's') + '</div></div>' +
        '<div class="cols">' + ((last && !withAnswers) ? withEnd(qs) : qs) + '</div></section>';
      if (withAnswers) {
        var a = answersBlock(sec.questions);
        body += '<section class="sec" style="' + hueStyle(sec) + '">' +
          '<div class="banner"><h2>' + esc(pt.big) + ' <em>answers</em></h2><div class="bm">' + esc(sec.legacy ? 'General bank' : sec.session + ' session') + '</div></div>' +
          '<div class="keyhead">Answer key</div><div class="keygrid">' + a.key + '</div>' +
          '<div class="exhead">Explanations</div><div class="cols">' + (last ? withEnd(a.ex) : a.ex) + '</div></section>';
      }
    });

    var title = (model.className || '').toUpperCase() + ' ' + model.subject + ' questions';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&display=swap">' +
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">' +
      '<style>' + css(model) + '</style></head><body><div class="page-sheet">' + body + '</div></body></html>';
  }

  /* ───────── Firestore ───────── */
  function toQuestions(raw) {
    var loader = QL(), out = [];
    (raw || []).forEach(function (r) {
      var q = loader && loader._cleanQuestion ? loader._cleanQuestion(r) : null;
      if (q) out.push(q);
    });
    if (loader && loader.fillPassages) loader.fillPassages(out);
    return out;
  }

  async function fetchDocs(classKey) {
    if (!window.fbDb) throw new Error('Database is not ready yet.');
    var snap = await window.fbDb.collection(QL().COLLECTION).where('classKey', '==', QL().normClass(classKey)).get();
    var docs = [];
    snap.forEach(function (d) {
      var x = d.data() || {};
      if (String(d.id).charAt(0) === '_' || x.active === false || !Array.isArray(x.questions)) return;
      var subject = typeof x.subject === 'string' ? x.subject.trim() : '';
      if (!subject) return;
      var hasPeriod = x.session != null || x.term != null || x.periodKey;
      var key = hasPeriod ? (x.periodKey || QL().periodKey(x.session, x.term)) : LEGACY;
      if (!key) return;
      var m = key.match(/^(\d{4})-(\d{4})__t(\d)$/);
      docs.push({ subject: subject, key: key, legacy: key === LEGACY,
        session: m ? m[1] + '/' + m[2] : '', term: m ? Number(m[3]) : 0, raw: x.questions });
    });
    return docs;
  }

  async function listSources(classKey) {
    var docs = await fetchDocs(classKey);
    return docs.map(function (d) {
      return { subject: d.subject, session: d.session, term: d.term, key: d.key, legacy: d.legacy, count: d.raw.length };
    });
  }

  function sortSections(a, b) {
    if (a.legacy !== b.legacy) return a.legacy ? -1 : 1;
    if (a.session !== b.session) return a.session < b.session ? -1 : 1;
    return a.term - b.term;
  }

  async function generate(o) {
    o = o || {};
    var classKey = QL().normClass(o.classKey), subject = String(o.subject || '').trim();
    if (!classKey || !subject) return { ok: false, reason: 'Choose a class and subject first.' };
    var want = {};
    (o.periods || []).forEach(function (p) {
      var k = p.legacy ? LEGACY : QL().periodKey(p.session, p.term);
      if (k) want[k] = 1;
    });
    if (!Object.keys(want).length) return { ok: false, reason: 'Tick at least one session and term.' };

    var docs = await fetchDocs(classKey);
    var sections = [];
    docs.forEach(function (d) {
      if (d.subject !== subject || !want[d.key]) return;
      var qs = toQuestions(d.raw);
      if (qs.length) sections.push({ session: d.session, term: d.term, legacy: d.legacy, questions: qs });
    });
    if (!sections.length) return { ok: false, reason: 'No questions were found for that selection.' };
    sections.sort(sortSections);

    var model = { className: classKey, subject: subject, sections: sections };
    var html = buildHtml(model, { answers: o.answers !== false });
    var count = sections.reduce(function (n, s) { return n + s.questions.length; }, 0);
    await printHtml(html, (classKey.toUpperCase() + ' ' + subject + ' questions').replace(/[^\w .-]+/g, ''));
    return { ok: true, count: count, sections: sections.length };
  }

  /* ───────── hand the page to the browser's print engine ───────── */
  function printHtml(html, fileTitle) {
    return new Promise(function (resolve) {
      var old = document.getElementById('vtx-qpdf-frame'); if (old) old.remove();
      var fr = document.createElement('iframe');
      fr.id = 'vtx-qpdf-frame';
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden;';
      document.body.appendChild(fr);
      var done = false;
      function finish() { if (done) return; done = true; resolve(); }
      fr.onload = async function () {
        var w = fr.contentWindow, d = fr.contentDocument;
        try {
          // 1) maths: KaTeX is already on the page (index.html); load it into the print frame
          if (/\$|\\\(|\\\[/.test(d.body.textContent)) {
            await new Promise(function (r) {
              var a = d.createElement('script'); a.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js';
              a.onload = function () {
                var b = d.createElement('script'); b.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js';
                b.onload = r; b.onerror = r; d.head.appendChild(b);
              };
              a.onerror = r; d.head.appendChild(a);
              setTimeout(r, 6000);
            });
            if (w.renderMathInElement) {
              try {
                w.renderMathInElement(d.body, {
                  delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
                               { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }],
                  throwOnError: false, errorColor: '#111'
                });
              } catch (e) { console.warn('[QuestionPdf] maths render:', e); }
            }
          }
          // 2) fonts settle (with a time limit so a slow network never blocks printing)
          if (d.fonts && d.fonts.ready) await Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 4000); })]);
          await new Promise(function (r) { w.requestAnimationFrame(function () { setTimeout(r, 120); }); });

          var prevTitle = document.title;
          document.title = fileTitle;                                   // becomes the suggested file name
          w.addEventListener('afterprint', function () { document.title = prevTitle; setTimeout(function () { fr.remove(); }, 500); finish(); });
          w.focus(); w.print();
          setTimeout(function () { document.title = prevTitle; finish(); }, 1500);
        } catch (err) {
          console.error('[QuestionPdf] print failed:', err);
          fr.remove(); finish();
        }
      };
      fr.srcdoc = html;
    });
  }

  window.QuestionPdf = {
    listSources: listSources, generate: generate, buildHtml: buildHtml,
    _rich: rich, LEGACY: LEGACY
  };
})();
