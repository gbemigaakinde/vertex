/* ============================================================
   js/question-pdf.js — Question paper PDF download for teachers / admins

   Builds a clean, two-column A4 document from the questions stored in
   Firestore (collection "questionBank"), draws every A4 sheet in the browser,
   and writes a real .pdf file that is downloaded straight away. The browser's
   print dialog is never used, so the result is the same on a phone, a tablet
   and a computer, and the file can be printed afterwards if needed.

   How it works
   ------------
   - Sheets are laid out in code (see paginate) on fixed 210 x 297 mm pages,
     two columns per page. Every question is measured where it will sit and
     moved to the next column / sheet when it does not fit, so no question is
     ever split.
   - Each finished sheet is painted to a canvas by the browser's own renderer
     (the sheet is wrapped in an SVG <foreignObject> with the fonts embedded), so
     symbols, passages, KaTeX formulas and SVG diagrams look exactly as they do
     in the exam screen. Browsers that refuse that route fall back to html2canvas
     (vendored in /vendor). The pages are stored as JPEGs in a PDF that this file
     writes itself (see buildPdf). No page size or margin of the device's print
     engine is involved, and no browser header / footer can appear.
   - The running header and the "n / N" page number are drawn on the sheet.
   - Selected sessions and terms are printed in order (oldest first). Each
     term starts on a new page, with its questions in two columns.
   - Answers + explanations for a term are printed AFTER that term's
     questions, on their own page(s), never directly under a question.
   - Black ink + grey rules, plus one dark accent colour per term.

   Public API
   ----------
     QuestionPdf.listSources(classKey)  -> Promise<[{ subject, session, term, key, count }]>
     QuestionPdf.generate({ classKey, subject, periods:[{session,term}|{legacy:true}], answers:true, onProgress })
                                        -> Promise<{ ok, count, pages, file, reason? }>  (downloads the PDF)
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

  // A passage is written as small <span class="pp"> pieces (sentences / lines). Normally they read as one
  // paragraph; if a passage is taller than a whole column the page builder moves the trailing pieces into the
  // next column, so nothing is ever cut off. Maths ($…$) is never split.
  var MATH_RE = /\$\$[\s\S]*?\$\$|\$[^$]*?\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g;
  function pieces(text) {
    var blocks = [], t = String(text == null ? '' : text).replace(MATH_RE, function (m) {
      blocks.push(m); return '\u0001' + (blocks.length - 1) + '\u0002';
    });
    var out = [], cur = '', i = 0, n = t.length;
    while (i < n) {
      var c = t.charAt(i); cur += c; i++;
      var end = c === '\n' || ((c === '.' || c === '!' || c === '?') && /\s/.test(t.charAt(i)));
      if (end) { while (i < n && /\s/.test(t.charAt(i))) { cur += t.charAt(i); i++; } out.push(cur); cur = ''; }
    }
    if (cur) out.push(cur);
    return out.map(function (x) { return x.replace(/\u0001(\d+)\u0002/g, function (_, k) { return blocks[parseInt(k, 10)]; }); });
  }

  function passageHtml(q, first, count) {
    var body = pieces(q.passage).map(function (x) { return '<span class="pp">' + rich(x) + '</span>'; }).join('');
    return '<section class="passage"><header><span class="pk">' + esc(q.passageTitle || 'Passage') + '</span>' +
      (count > 1 ? '<span class="pn">Questions ' + first + '–' + (first + count - 1) + '</span>' : '') + '</header>' +
      '<div class="pb">' + body + '</div></section>';
  }

  // Closing mark, placed INSIDE the last entry. A separate element after the columns can be pushed onto a
  // page of its own when the last page is full (checked with 14-40 questions); inside the entry it cannot.
  var END = '<div class="end"><i></i>End of paper</div>';
  function withEnd(html) {
    var i = html.lastIndexOf('</article>');
    return i < 0 ? html + END : html.slice(0, i) + END + html.slice(i);
  }

  function questionsBlock(list) {
    var html = '', i = 0, lastPid = null;
    while (i < list.length) {
      var q = list[i];
      // fillPassages() copies the passage onto every question that shares it, so print it only once,
      // before the first question of a run (not again before each sibling).
      if (q.passageId && q.passage && q.passageId !== lastPid) {
        var j = i, cnt = 0;
        while (j < list.length && list[j].passageId === q.passageId) { cnt++; j++; }
        html += passageHtml(q, i + 1, cnt);
      }
      lastPid = q.passageId || null;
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

  function css() {
    var F = 'Inter,"Helvetica Neue",Arial,"Segoe UI",sans-serif';
    return '' +
/* Each .sheet is one A4 page that is painted to the PDF. Margins, the running header and the page
   numbers are drawn inside the sheet. */
'*{box-sizing:border-box}' +
'html{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
'html,body{margin:0;padding:0;background:#fff}' +
'body,.cap{color:#111;background:#fff;font:400 8.9pt/1.45 ' + F + ';font-feature-settings:"tnum" 1,"cv11" 1;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;overflow-wrap:break-word;hyphens:manual;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
'.cap{margin:0;padding:0;width:210mm}' +
'p{margin:0}' +
'[hidden]{display:none!important}' +

/* one A4 sheet: fixed size, two real column boxes */
'.sheet{position:relative;width:210mm;height:297mm;overflow:hidden;background:#fff;padding:23mm 13mm 17mm;break-after:page;page-break-after:always}' +
'.sheet.first{padding-top:15mm}' +
'.sheet:last-child{break-after:auto;page-break-after:auto}' +
'.pbody{height:100%;display:flex;flex-direction:column}' +
'.ptop{flex:none}' +
'.pcols{flex:1 1 auto;min-height:0;position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);column-gap:9mm}' +
'.vr{position:absolute;left:50%;top:0;bottom:0;width:.5pt;margin-left:-.25pt;background:#cfd3d8}' +
'.pc{position:relative;min-height:0;overflow:hidden}' +
'.run{position:absolute;left:13mm;right:13mm;top:11mm;height:7.4mm;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:2.4mm;border-bottom:.35pt solid #9aa0a8}' +
'.rl{font:600 6.4pt/1 ' + F + ';letter-spacing:.24em;color:#111}' +
'.rr{font:500 6.8pt/1 ' + F + ';letter-spacing:.04em;color:#444}' +
'.foot{position:absolute;left:0;right:0;bottom:8mm;text-align:center;font:500 6.8pt/1 ' + F + ';color:#555;letter-spacing:.06em}' +

/* masthead */
'.mast{margin:0 0 8mm}' +
'.brand{display:flex;align-items:center;justify-content:space-between;margin-bottom:8mm}' +
'.brand b{font-weight:800;font-size:8pt;letter-spacing:.34em;text-transform:uppercase;color:#0b6b68}' +
'.brand span{font-size:7pt;letter-spacing:.1em;text-transform:uppercase;color:#555}' +
'.mast h1{margin:0;font-weight:800;font-size:29pt;line-height:1.04;letter-spacing:-.028em}' +
'.mast .sub{margin-top:2.6mm;font-size:11pt;font-weight:500;color:#333;letter-spacing:.02em}' +
'.mast .sub i{display:inline-block;width:1.1mm;height:1.1mm;border-radius:50%;background:#a8480c;margin:0 2.4mm;vertical-align:middle;position:relative;top:-.2mm}' +
'.strip{display:flex;margin-top:5.5mm;height:1.5mm;width:34mm;border-radius:1mm;overflow:hidden}' +
'.strip span{flex:1}' +

/* term banner */
'.banner{display:flex;align-items:baseline;justify-content:space-between;gap:6mm;padding:0 0 2.6mm;margin:0 0 4.5mm;border-bottom:1.4pt solid var(--c)}' +
'.banner h2{margin:0;font-size:15.5pt;font-weight:800;letter-spacing:-.015em;line-height:1.1;color:var(--c)}' +
'.banner h2 em{font-style:normal;font-weight:500;color:#555;margin-left:1mm}' +
'.banner .bm{font-size:7pt;letter-spacing:.1em;text-transform:uppercase;color:var(--c);font-weight:700;text-align:right;white-space:nowrap;background:var(--t);padding:1.1mm 2.4mm;border-radius:5mm}' +

/* question */
'.q{display:grid;grid-template-columns:6.2mm minmax(0,1fr);column-gap:1.6mm;margin:0 0 4.4mm}' +
'.qn{font-weight:800;font-size:8.9pt;line-height:1.45;text-align:right;padding-right:.6mm;color:var(--c);font-variant-numeric:tabular-nums}' +
'.qt{white-space:pre-line;font-weight:500;line-height:1.42}' +
'.qt u,.ot u{text-underline-offset:.5pt}' +
'.opts{list-style:none;margin:1.7mm 0 0;padding:0;display:grid;gap:1.05mm 3mm}' +
'.opts-stack{grid-template-columns:minmax(0,1fr)}' +
'.opts-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}' +
'.opts-row{grid-template-columns:repeat(4,auto);justify-content:start;column-gap:5mm}.opts-row .ot{white-space:nowrap}' +
'.opts li{display:flex;align-items:baseline;gap:1.5mm;min-width:0}' +
'.ol{flex:none;display:inline-flex;align-items:center;justify-content:center;width:3.7mm;height:3.7mm;border:.7pt solid var(--c);background:var(--t);color:var(--c);border-radius:50%;font-size:5.9pt;font-weight:800;line-height:1;position:relative;top:.1mm;letter-spacing:0}' +
'.ot{min-width:0;line-height:1.38;color:#1a1a1a}' +

/* passage */
'.passage{margin:0 0 4.4mm;padding:2.6mm 3mm 2.4mm 3.4mm;border-left:2pt solid var(--c);background:var(--t);border-radius:0 1.6mm 1.6mm 0}' +
'.passage header{display:flex;align-items:baseline;justify-content:space-between;gap:3mm;margin:0 0 1.6mm}' +
'.pk{font-size:6.2pt;letter-spacing:.17em;text-transform:uppercase;font-weight:800;color:var(--c)}' +
'.pn{font-size:6.2pt;color:#555;letter-spacing:.06em;font-weight:500}' +
'.pb{font:400 8.5pt/1.55 "Source Serif 4",Georgia,"Times New Roman",serif;white-space:pre-line;color:#1a1a1a}' +

/* figures */
'.fig{margin:1.8mm 0 0}' +
'.fig-in{width:100%}' +
'.fig svg{display:block;width:100%;height:auto;max-height:62mm}' +
'.fig-opt{margin:.6mm 0 0}' +
'.fig-opt svg{max-height:22mm}' +

/* answers */
'.keyhead,.exhead{margin:0 0 2.6mm;font-size:6.6pt;letter-spacing:.18em;text-transform:uppercase;font-weight:800;color:var(--c)}' +
'.keygrid{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:0;border-top:.6pt solid var(--c);border-left:.6pt solid var(--c);margin:0 0 7mm;border-radius:1mm 0 0 0}' +
'.k{display:flex;align-items:center;justify-content:space-between;padding:1.5mm 2.2mm;border-right:.6pt solid var(--c);border-bottom:.6pt solid var(--c)}' +
'.kn{font-size:7pt;color:#555;font-weight:500}' +
'.kl{font-size:9pt;font-weight:800;letter-spacing:.02em;color:var(--c)}' +
'.ex{margin:0 0 3.2mm;padding:0 0 3.2mm;border-bottom:.4pt solid #d5d8dd}' +
'.pc .ex:last-child{border-bottom:0}' +
'.exh{display:flex;align-items:baseline;gap:1.6mm;margin:0 0 .9mm}' +
'.exn{font-weight:800;color:var(--c);min-width:6.2mm;text-align:right;font-variant-numeric:tabular-nums}' +
'.exl{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:3.9mm;height:3.9mm;padding:0 .8mm;background:var(--c);color:#fff;border-radius:1mm;font-size:6.2pt;font-weight:700;line-height:1;position:relative;top:.3mm}' +
'.exa{font-weight:600;min-width:0}' +
'.ext{margin-left:7.8mm;color:#2a2a2a;font-size:8.3pt;line-height:1.48;white-space:pre-line}' +
'.fig-exp{margin-left:7.8mm}' +
'.end{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:2.2mm;margin:7mm 0 1mm;font-size:6.2pt;letter-spacing:.3em;text-transform:uppercase;color:#555;font-weight:700}' +
'.end i{display:block;width:16mm;height:1.3mm;border-radius:1mm;background:var(--c)}' +

/* KaTeX: keep it inline with the text and a touch smaller */
'.katex{font-size:1.04em}' +
'.katex-display{margin:1.2mm 0}' +

/* sheets sit edge to edge; each one is captured on its own */
'.sheet{margin:0}';
  }

  /* The document is written as a hidden "stage" (masthead, banners, and every question / passage / explanation
     as a separate element). paginate() then builds the real sheets from it in the browser. */
  function buildHtml(model, opts) {
    opts = opts || {};
    var withAnswers = opts.answers !== false;
    var total = 0;
    model.sections.forEach(function (s) { total += s.questions.length; });

    var when = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    var head = (model.className || '').toUpperCase() + ' · ' + model.subject;
    var stage = '<header class="mast"><div class="brand"><b>Vertex</b><span>' + esc(when) + '</span></div>' +
      '<h1>' + esc(model.subject) + '</h1>' +
      '<div class="sub">' + esc((model.className || '').toUpperCase()) +
        (model.sections.length > 1 ? '<i></i>' + total + ' questions in total' : '') + '</div>' +
      '<div class="strip"><span style="background:' + HUES[1].c + '"></span><span style="background:' + HUES[2].c + '"></span><span style="background:' + HUES[3].c + '"></span></div></header>';

    model.sections.forEach(function (sec, idx) {
      var pt = periodTitle(sec), n = sec.questions.length, last = idx === model.sections.length - 1;
      var qs = questionsBlock(sec.questions);
      stage += '<section class="s" data-kind="q" style="' + hueStyle(sec) + '">' +
        '<div class="banner"><h2>' + esc(pt.big) + ' <em>' + esc(pt.small) + '</em></h2><div class="bm">' + n + ' question' + (n === 1 ? '' : 's') + '</div></div>' +
        '<div class="items">' + ((last && !withAnswers) ? withEnd(qs) : qs) + '</div></section>';
      if (withAnswers) {
        var a = answersBlock(sec.questions);
        stage += '<section class="s" data-kind="a" style="' + hueStyle(sec) + '">' +
          '<div class="banner"><h2>' + esc(pt.big) + ' <em>answers</em></h2><div class="bm">' + esc(sec.legacy ? 'General bank' : sec.session + ' session') + '</div></div>' +
          '<div class="keycells">' + a.key + '</div>' +
          '<div class="items">' + (last ? withEnd(a.ex) : a.ex) + '</div></section>';
      }
    });

    var title = (model.className || '').toUpperCase() + ' ' + model.subject + ' questions';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
            '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&display=swap">' +
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">' +
      '<style>' + css() + '</style></head><body>' +
      '<div id="stage" hidden data-head="' + esc(head) + '">' + stage + '</div><div id="pages"></div></body></html>';
  }

  /* ───────── page builder ─────────
     Takes the hidden stage in document `d` and lays it out on fixed A4 sheets, two real columns per sheet.
     Every question is measured where it will sit and moved to the next column (or sheet) when it does not
     fit, so questions are never split, and nothing depends on the browser's multi-column or @page-margin
     support (which phones lack). Returns the number of sheets. Call it after maths and fonts have loaded. */
  var KEYS_PER_PAGE = 11 * 12;

  function paginate(d) {
    var stage = d.getElementById('stage'), host = d.getElementById('pages');
    if (!stage || !host) throw new Error('Paper layout is missing.');
    host.innerHTML = '';
    var pages = [], page = null, ci = 0, curStyle = '', headText = stage.getAttribute('data-head') || '';

    function mk(tag, cls) { var e = d.createElement(tag); if (cls) e.className = cls; return e; }
    function startPage(topEls) {
      var s = mk('div', 'sheet' + (pages.length ? '' : ' first'));
      s.setAttribute('style', curStyle);
      if (pages.length) {
        var run = mk('div', 'run'), l = mk('span', 'rl'), r = mk('span', 'rr');
        l.textContent = 'VERTEX'; r.textContent = headText; run.appendChild(l); run.appendChild(r); s.appendChild(run);
      }
      var body = mk('div', 'pbody'), top = mk('div', 'ptop'), cols = mk('div', 'pcols'), c1 = mk('div', 'pc'), c2 = mk('div', 'pc');
      (topEls || []).forEach(function (e) { top.appendChild(e); });
      cols.appendChild(c1); cols.appendChild(c2); body.appendChild(top); body.appendChild(cols); s.appendChild(body);
      s.appendChild(mk('div', 'foot'));
      host.appendChild(s);                                   // attached before measuring, so sizes are real
      page = { el: s, cols: cols, pc: [c1, c2] }; pages.push(page); ci = 0;
    }
    function cur() { return page.pc[ci]; }
    function advance() { ci++; if (ci > 1) startPage([]); }
    function fits(pc) {
      var last = pc.lastElementChild;
      return !last || last.offsetTop + last.offsetHeight <= pc.clientHeight - 2;   // 2px safety against print rounding
    }

    // A passage taller than a whole column: keep what fits, carry the rest into a "continued" passage.
    function splitPassage(col, el) {
      col.appendChild(el);
      var spans = el.querySelectorAll('.pb > .pp'), rest = [], i = spans.length;
      while (!fits(col) && i > 1) { i--; rest.unshift(spans[i]); spans[i].parentNode.removeChild(spans[i]); }
      if (!rest.length) return null;
      var cont = el.cloneNode(true), pb = cont.querySelector('.pb'), pk = cont.querySelector('.pk'), c = cont.querySelector('.pn');
      while (pb.firstChild) pb.removeChild(pb.firstChild);
      rest.forEach(function (x) { pb.appendChild(x); });
      if (pk && !/\(continued\)/.test(pk.textContent)) pk.textContent = pk.textContent + ' (continued)';
      if (c) c.parentNode.removeChild(c);
      return cont;
    }

    function placeUnit(els) {
      for (var guard = 0; guard < 400; guard++) {
        var col = cur(), had = col.children.length;
        els.forEach(function (e) { col.appendChild(e); });
        if (fits(col)) return;
        els.forEach(function (e) { col.removeChild(e); });
        if (had) { advance(); continue; }                    // column already has content: try the next one
        // empty column and still too tall
        if (els.length > 1) { placeUnit([els[0]]); placeUnit(els.slice(1)); return; }
        if (els[0].classList.contains('passage')) {
          var rest = splitPassage(col, els[0]);
          if (rest) { advance(); placeUnit([rest]); }
          return;
        }
        col.appendChild(els[0]); return;                     // oversize figure: keep (clipped) rather than loop
      }
    }

    // a passage always travels with the first question that uses it
    function flow(items) {
      var i = 0;
      while (i < items.length) {
        var e = items[i];
        if (e.classList.contains('passage') && items[i + 1]) { placeUnit([e, items[i + 1]]); i += 2; }
        else { placeUnit([e]); i++; }
      }
    }

    var mast = stage.querySelector('.mast');
    Array.prototype.forEach.call(stage.querySelectorAll('section.s'), function (sec) {
      curStyle = sec.getAttribute('style') || '';
      var banner = sec.querySelector('.banner'), items = Array.prototype.slice.call(sec.querySelector('.items').children);
      if (sec.getAttribute('data-kind') === 'q') {
        startPage(!pages.length && mast ? [mast, banner] : [banner]);
        flow(items);
      } else {
        var cells = Array.prototype.slice.call(sec.querySelector('.keycells').children);
        var n = Math.max(1, Math.ceil(cells.length / KEYS_PER_PAGE));
        for (var c = 0; c < n; c++) {
          var tops = c === 0 ? [banner] : [], kh = mk('div', 'keyhead'), grid = mk('div', 'keygrid');
          kh.textContent = c === 0 ? 'Answer key' : 'Answer key (continued)';
          cells.slice(c * KEYS_PER_PAGE, (c + 1) * KEYS_PER_PAGE).forEach(function (k) { grid.appendChild(k); });
          tops.push(kh, grid);
          if (c === n - 1 && items.length) { var eh = mk('div', 'exhead'); eh.textContent = 'Explanations'; tops.push(eh); }
          startPage(tops);
        }
        flow(items);
      }
    });

    pages.forEach(function (p, i) {
      p.el.lastChild.textContent = (i + 1) + ' / ' + pages.length;
      if (p.pc[1].children.length) { p.cols.className = 'pcols two'; p.cols.appendChild(mk('i', 'vr')); }
    });
    stage.parentNode.removeChild(stage);
    return pages.length;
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
    var title = (classKey.toUpperCase() + ' ' + subject + ' questions').replace(/[^\w .-]+/g, '').replace(/\s+/g, ' ').trim();
    var res = await renderPdf(html, title, o.onProgress);
    return { ok: true, count: count, sections: sections.length, pages: res.pages, file: res.file };
  }

  /* ───────── PDF engine ───────── */
  var PT_W = 595.28, PT_H = 841.89;              // A4 in PDF points
  var h2cPromise = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src; el.async = true;
      el.onload = function () { resolve(); };
      el.onerror = function () { el.remove(); reject(new Error('Could not load ' + src)); };
      document.head.appendChild(el);
    });
  }
  // html2canvas is shipped with the app (vendor/); the CDN copy is only a fallback.
  function loadHtml2Canvas() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (!h2cPromise) {
      h2cPromise = loadScript('vendor/html2canvas.min.js')
        .catch(function () { return loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'); })
        .then(function () { if (!window.html2canvas) throw new Error('missing'); return window.html2canvas; })
        .catch(function () { h2cPromise = null; throw new Error('The PDF engine could not be loaded. Check your connection and try again.'); });
    }
    return h2cPromise;
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise(function (resolve, reject) {
      function fromDataUrl() {
        try {
          var b = atob(canvas.toDataURL('image/jpeg', quality).split(',')[1]), u = new Uint8Array(b.length);
          for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
          resolve(u);
        } catch (e) { reject(e); }
      }
      if (!canvas.toBlob) return fromDataUrl();
      canvas.toBlob(function (blob) {
        if (!blob) return fromDataUrl();
        if (blob.arrayBuffer) blob.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, reject);
        else { var fr = new FileReader(); fr.onload = function () { resolve(new Uint8Array(fr.result)); }; fr.onerror = reject; fr.readAsArrayBuffer(blob); }
      }, 'image/jpeg', quality);
    });
  }

  // Minimal PDF 1.4 writer: one A4 page per image (JPEG, DCTDecode), no external library.
  // pages = [{ jpeg: Uint8Array, w: px, h: px }]
  function buildPdf(pages, title) {
    var enc = new TextEncoder(), chunks = [], offsets = [], size = 0;
    function put(x) { var u = typeof x === 'string' ? enc.encode(x) : x; chunks.push(u); size += u.length; }
    function begin(n) { offsets[n] = size; put(n + ' 0 obj\n'); }
    function hex16(str) {
      var h = 'FEFF';
      for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i).toString(16).toUpperCase(); h += ('0000' + c).slice(-4); }
      return '<' + h + '>';
    }
    function num(n) { return (Math.round(n * 100) / 100).toString(); }

    var N = pages.length, kids = [];
    for (var i = 0; i < N; i++) kids.push((4 + i * 3) + ' 0 R');
    var last = 3 + N * 3;

    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    begin(1); put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    begin(2); put('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>\nendobj\n');
    begin(3); put('<< /Title ' + hex16(title) + ' /Producer ' + hex16('Vertex Tutorial Centre') + ' >>\nendobj\n');

    pages.forEach(function (pg, i) {
      var po = 4 + i * 3, co = po + 1, io = po + 2;
      var sc = Math.min(PT_W / pg.w, PT_H / pg.h), dw = pg.w * sc, dh = pg.h * sc;
      var x = (PT_W - dw) / 2, y = PT_H - dh;                 // centred across, flush with the top
      var content = 'q ' + num(dw) + ' 0 0 ' + num(dh) + ' ' + num(x) + ' ' + num(y) + ' cm /Im0 Do Q\n';
      begin(po);
      put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PT_W + ' ' + PT_H + '] /Resources << /XObject << /Im0 ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>\nendobj\n');
      begin(co); put('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n');
      begin(io);
      put('<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpeg.length + ' >>\nstream\n');
      put(pg.jpeg); put('\nendstream\nendobj\n');
    });

    var xref = size;
    put('xref\n0 ' + (last + 1) + '\n0000000000 65535 f \n');
    for (var k = 1; k <= last; k++) put(('0000000000' + offsets[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + (last + 1) + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');

    var out = new Uint8Array(size), pos = 0;
    chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
    return out;
  }

  function saveFile(bytes, name) {
    var blob = new Blob([bytes], { type: 'application/pdf' });
    if (window.navigator && navigator.msSaveOrOpenBlob) { navigator.msSaveOrOpenBlob(blob, name); return; }
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 60000);
  }

  /* ───────── capturing a sheet ─────────
     Primary: the browser draws the sheet itself. The sheet is serialised into an SVG <foreignObject> together
     with the page's CSS and only the font files the paper really uses (as data: URIs, because an SVG image
     cannot load anything from outside), and that SVG is drawn onto a canvas. Maths, spacing and kerning are
     exactly what the browser shows on screen.
     Fallback: html2canvas, for browsers that refuse the first route. */
  function b64(buf) {
    var u = new Uint8Array(buf), out = '', step = 0x8000;
    for (var i = 0; i < u.length; i += step) out += String.fromCharCode.apply(null, u.subarray(i, i + step));
    return btoa(out);
  }
  // The service worker keeps CDN stylesheets as opaque (no-cors) copies that JavaScript cannot read, so the
  // address gets a harmless extra parameter to make it fetch a readable copy.
  function fetchText(url) { return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'vtxpdf=1', { mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); }); }
  function fetchDataUri(url, cache) {
    if (!cache[url]) {
      cache[url] = fetch(url, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); })
        .then(function (buf) { return 'data:' + (/\.woff2(\?|$)/.test(url) ? 'font/woff2' : /\.woff(\?|$)/.test(url) ? 'font/woff' : 'font/ttf') + ';base64,' + b64(buf); });
    }
    return cache[url];
  }
  function inRange(range, used) {
    if (!range) return true;
    return range.split(',').some(function (part) {
      var m = part.trim().replace(/^U\+/i, '').split('-'), lo, hi;
      if (m[0].indexOf('?') >= 0) { lo = parseInt(m[0].replace(/\?/g, '0'), 16); hi = parseInt(m[0].replace(/\?/g, 'F'), 16); }
      else { lo = parseInt(m[0], 16); hi = m[1] ? parseInt(m[1], 16) : lo; }
      return used.some(function (c) { return c >= lo && c <= hi; });
    });
  }
  function norm(x) { return String(x || '').replace(/["']/g, '').trim().toLowerCase(); }

  // CSS the capture needs: the page's own rules, the KaTeX rules, and @font-face rules (with data: URIs)
  // for the faces that the paper actually used.
  async function buildCaptureCss(d) {
    var used = {}, text = d.body.textContent || '';
    for (var i = 0; i < text.length; i++) used[text.charCodeAt(i)] = 1;
    var codes = Object.keys(used).map(Number);
    var loaded = {};
    if (d.fonts && d.fonts.forEach) d.fonts.forEach(function (f) { if (f.status === 'loaded') loaded[norm(f.family) + '|' + norm(f.weight) + '|' + norm(f.style)] = 1; });

    var links = Array.prototype.slice.call(d.querySelectorAll('link[rel="stylesheet"]')), plain = '', faces = [], cache = {};
    var sheets = await Promise.all(links.map(function (l) { return fetchText(l.href).then(function (t) { return { t: t, base: l.href }; }, function () { return null; }); }));
    if (sheets.some(function (sh) { return !sh; })) throw new Error('The paper styles could not be read.');   // falls back to html2canvas
    sheets.forEach(function (sh) {
      plain += sh.t.replace(/@font-face\s*\{[^}]*\}/g, '');
      (sh.t.match(/@font-face\s*\{[^}]*\}/g) || []).forEach(function (blk) {
        function g(re) { var m = blk.match(re); return m ? m[1].trim() : ''; }
        var fam = g(/font-family\s*:\s*([^;]+)/), wt = g(/font-weight\s*:\s*([^;]+)/) || '400', st = g(/font-style\s*:\s*([^;]+)/) || 'normal', ur = g(/unicode-range\s*:\s*([^;]+)/);
        var srcM = blk.match(/url\(\s*["']?([^)"']+)["']?\s*\)\s*format\(\s*["']?woff2["']?\s*\)/) || blk.match(/url\(\s*["']?([^)"']+)["']?\s*\)/);
        if (!fam || !srcM) return;
        var key = norm(fam) + '|' + norm(wt) + '|' + norm(st);
        if (!loaded[key] || !inRange(ur, codes)) return;
        var url; try { url = new URL(srcM[1], sh.base).href; } catch (e) { return; }
        faces.push({ fam: fam, wt: wt, st: st, ur: ur, url: url });
      });
    });
    var fontCss = '';
    var datas = await Promise.all(faces.map(function (f) { return fetchDataUri(f.url, cache).then(function (u) { return u; }, function () { return ''; }); }));
    faces.forEach(function (f, i) {
      if (!datas[i]) return;
      fontCss += '@font-face{font-family:' + f.fam + ';font-weight:' + f.wt + ';font-style:' + f.st + ';' + (f.ur ? 'unicode-range:' + f.ur + ';' : '') +
        'src:url(' + datas[i] + ') format("' + (/font\/woff2/.test(datas[i]) ? 'woff2' : /font\/woff;/.test(datas[i]) ? 'woff' : 'truetype') + '")}';
    });
    var own = ''; Array.prototype.forEach.call(d.querySelectorAll('style'), function (st) { own += st.textContent + '\n'; });
    return plain + '\n' + fontCss + '\n' + own;
  }

  function xmlSafe(str) { return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, ''); }

  async function captureNative(d, sheet, css, scale) {
    var r = sheet.getBoundingClientRect(), W = Math.round(r.width * 100) / 100, H = Math.round(r.height * 100) / 100;
    var xml = xmlSafe(new XMLSerializer().serializeToString(sheet.cloneNode(true)));
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<foreignObject x="0" y="0" width="' + W + '" height="' + H + '"><div xmlns="http://www.w3.org/1999/xhtml" class="cap">' +
      '<style><![CDATA[' + css.replace(/\]\]>/g, ']] >') + ']]></style>' + xml + '</div></foreignObject></svg>';
    var img = new Image();
    await new Promise(function (res, rej) {
      img.onload = function () { res(); };
      img.onerror = function () { rej(new Error('The sheet could not be drawn.')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    if (img.decode) { try { await img.decode(); } catch (e) {} }
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // reading the pixels throws if the browser treats the drawing as cross-origin (e.g. some Safari versions)
    ctx.getImageData(0, 0, 1, 1);
    return canvas;
  }

  async function captureFallback(d, sheet, scale) {
    var h2c = await loadHtml2Canvas();
    return h2c(sheet, {
      scale: scale, backgroundColor: '#ffffff', logging: false, useCORS: true, allowTaint: false,
      scrollX: 0, scrollY: 0, windowWidth: d.documentElement.clientWidth, windowHeight: d.documentElement.clientHeight,
      ignoreElements: function (el) { return el !== sheet && el.classList && el.classList.contains('sheet'); }
    });
  }

  function pause(w, ms) { return new Promise(function (r) { w.requestAnimationFrame(function () { setTimeout(r, ms); }); }); }

  /* Lays the paper out in a hidden frame, paints every sheet, and downloads the PDF. */
  function renderPdf(html, fileTitle, onProgress) {
    return new Promise(function (resolve, reject) {
      var old = document.getElementById('vtx-qpdf-frame'); if (old) old.remove();
      var fr = document.createElement('iframe');
      fr.id = 'vtx-qpdf-frame';
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden;pointer-events:none;';
      document.body.appendChild(fr);
      function fail(err) { try { fr.remove(); } catch (e) {} console.error('[QuestionPdf] failed:', err); reject(err); }

      fr.onload = async function () {
        var w = fr.contentWindow, d = fr.contentDocument;
        try {
          // 1) maths: load KaTeX into the frame and typeset every $…$ formula
          if (/\$|\\\(|\\\[/.test(d.body.textContent)) {
            await new Promise(function (r) {
              var a = d.createElement('script'); a.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js';
              a.onload = function () {
                var b = d.createElement('script'); b.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js';
                b.onload = r; b.onerror = r; d.head.appendChild(b);
              };
              a.onerror = r; d.head.appendChild(a);
              setTimeout(r, 8000);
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

          // 2) fonts (text and KaTeX) must be ready before anything is measured or painted
          var settle = function () { return d.fonts && d.fonts.ready ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 6000); })]) : Promise.resolve(); };
          await settle();
          if (d.fonts && d.fonts.load) {
            try {
              await Promise.race([Promise.all([
                d.fonts.load('400 10px KaTeX_Main'), d.fonts.load('italic 400 10px KaTeX_Math'), d.fonts.load('400 10px KaTeX_Size1'),
                d.fonts.load('400 10px Inter'), d.fonts.load('800 10px Inter'), d.fonts.load('400 10px "Source Serif 4"')
              ]), new Promise(function (r) { setTimeout(r, 4000); })]);
            } catch (e) {}
          }
          await pause(w, 150);

          // 3) lay the paper out on A4 sheets, measured with the final fonts and maths
          var count = paginate(d);
          await settle();
          await pause(w, 200);

          // 4) paint each sheet and collect it as a PDF page
          var sheets = Array.prototype.slice.call(d.querySelectorAll('.sheet')), pages = [];
          var scale = sheets.length > 40 ? 1.7 : (sheets.length > 24 ? 2 : 2.25);
          var css = null, native = true;
          try { css = await buildCaptureCss(d); } catch (e) { console.warn('[QuestionPdf] fonts:', e); native = false; }
          for (var i = 0; i < sheets.length; i++) {
            if (onProgress) { try { onProgress(i + 1, sheets.length); } catch (e) {} }
            var canvas = null;
            if (native) {
              try { canvas = await captureNative(d, sheets[i], css, scale); }
              catch (e) { console.warn('[QuestionPdf] native capture unavailable, using fallback:', e); native = false; }
            }
            if (!canvas) canvas = await captureFallback(d, sheets[i], scale);
            var jpeg = await canvasToJpeg(canvas, 0.9);
            pages.push({ jpeg: jpeg, w: canvas.width, h: canvas.height });
            canvas.width = canvas.height = 0;                    // free the memory before the next sheet
            await pause(w, 0);
          }

          var bytes = buildPdf(pages, fileTitle);
          var file = fileTitle + '.pdf';
          fr.remove();
          saveFile(bytes, file);
          resolve({ pages: count, file: file });
        } catch (err) { fail(err); }
      };
      fr.srcdoc = html;
    });
  }

  window.QuestionPdf = {
    listSources: listSources, generate: generate, buildHtml: buildHtml, paginate: paginate, _buildPdf: buildPdf,
    _rich: rich, LEGACY: LEGACY
  };
})();
