/* ============================================================
   js/studyroom-covers.js — textbook covers, one design per subject
   ============================================================
   A cover is plain SVG. Every subject has a built-in design; the
   teacher can replace it under Study Room → Book covers. The same
   design serves every class that offers the subject, with these
   words swapped in when it is shown:
       {{CLASS}}  {{SUBJECT}}  {{TERM}}
   Covers are shown through <img>, where SVG cannot run scripts or
   load anything from outside.

   Saved in Firestore: studyroom_settings/cover_<subject>
   ============================================================ */
(function () {
  'use strict';

  var W = 600, H = 850, MAX_CHARS = 300000;
  var cache = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function key(subject) { return String(subject || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function docId(subject) { return 'cover_' + key(subject).replace(/[^a-z0-9]+/g, '_'); }
  function classLabel(cls) { return String(cls || '').replace(/^(JSS|SSS|SS)\s*(\d)$/i, '$1 $2'); }

  /* ── built-in artwork (drawn in the band y 320–690) ── */
  function atom(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><circle cx="' + (x - r * .3) + '" cy="' + (y - r * .32) + '" r="' + r * .26 + '" fill="#fff" opacity=".45"/>'; }
  function line(x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + (w || 6) + '" stroke-linecap="round"/>'; }
  function helix(x, y0, y1, a) {
    var one = '', two = '', rungs = '', colours = ['#ffcf4a', '#ff7a62', '#7fe0b8', '#b7a2ff'];
    for (var y = y0; y <= y1; y += 6) {
      var s = Math.sin((y - y0) / 34);
      one += (one ? 'L' : 'M') + (x + a * s).toFixed(1) + ' ' + y;
      two += (two ? 'L' : 'M') + (x - a * s).toFixed(1) + ' ' + y;
      if ((y - y0) % 24 === 12 && Math.abs(s) > .25) rungs += line((x + a * s).toFixed(1), y, (x - a * s).toFixed(1), y, colours[((y - y0) / 24 | 0) % 4], 5);
    }
    return rungs + '<path d="' + one + '" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="' + two + '" fill="none" stroke="#9fe3c4" stroke-width="10" stroke-linecap="round"/>';
  }

  var ART = {
    biology: ['#0f4d3a', function () {
      return '<path d="M70 640C40 470 170 340 360 345C385 520 270 660 70 640Z" fill="#6cc24a"/>' +
        '<path d="M70 640C150 540 250 450 360 345" stroke="#1f6b35" stroke-width="7" fill="none"/>' +
        '<path d="M150 562L140 475M205 508L200 420M265 445L268 385M150 562L245 582M205 508L300 515M265 445L335 435" stroke="#1f6b35" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        helix(470, 330, 690, 62) +
        '<circle cx="330" cy="620" r="68" fill="#eaf6d8" stroke="#ffffff" stroke-width="6"/><circle cx="318" cy="608" r="26" fill="#8d63c9"/><circle cx="326" cy="600" r="8" fill="#4d2b86"/>' +
        '<ellipse cx="362" cy="640" rx="18" ry="9" fill="#f29b4b"/><ellipse cx="300" cy="655" rx="17" ry="9" fill="#54a844"/><ellipse cx="368" cy="598" rx="9" ry="16" fill="#54a844"/>';
    }],
    chemistry: ['#4a1d52', function () {
      return '<path d="M205 360H285V455L385 645Q400 680 362 680H128Q90 680 105 645L205 455Z" fill="#ffffff" opacity=".14"/>' +
        '<path d="M151 555H339L385 645Q400 680 362 680H128Q90 680 105 645Z" fill="#35c3c9"/>' +
        '<path d="M205 360V455L105 645Q90 680 128 680H362Q400 680 385 645L285 455V360M188 360H302" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="200" cy="610" r="15" fill="#fff" opacity=".8"/><circle cx="262" cy="640" r="10" fill="#fff" opacity=".8"/><circle cx="245" cy="585" r="7" fill="#fff" opacity=".8"/><circle cx="250" cy="335" r="9" fill="#35c3c9"/><circle cx="228" cy="308" r="6" fill="#35c3c9"/>' +
        line(455, 420, 515, 455, '#d9c7e0') + line(455, 420, 395, 455, '#d9c7e0') + line(455, 420, 455, 350, '#d9c7e0') + line(515, 455, 515, 525, '#d9c7e0') + line(455, 560, 515, 525, '#d9c7e0') + line(395, 455, 395, 525, '#d9c7e0') + line(395, 525, 455, 560, '#d9c7e0') + line(455, 560, 455, 630, '#d9c7e0') +
        atom(455, 420, 26, '#3a3f55') + atom(515, 455, 26, '#3a3f55') + atom(515, 525, 26, '#3a3f55') + atom(455, 560, 26, '#3a3f55') + atom(395, 525, 26, '#3a3f55') + atom(395, 455, 26, '#3a3f55') + atom(455, 350, 24, '#ef5b47') + atom(455, 634, 22, '#f4b63f');
    }],
    physics: ['#0c2b52', function () {
      var rays = ['#ff5252', '#ff9b32', '#ffd93b', '#4ed17e', '#35b6ff', '#6a70f0', '#a760e6'].map(function (c, i) {
        return '<path d="M313 476L600 ' + (500 + i * 24) + 'V' + (524 + i * 24) + 'Z" fill="' + c + '"/>';
      }).join('');
      return '<path d="M0 535L188 480L313 476" stroke="#fff" stroke-width="8" fill="none"/>' + rays +
        '<path d="M250 350L130 565H370Z" fill="#8fc7ff" opacity=".28" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>' +
        '<g fill="none" stroke="#9fd2ff" stroke-width="4"><ellipse cx="135" cy="645" rx="80" ry="28"/><ellipse cx="135" cy="645" rx="80" ry="28" transform="rotate(60 135 645)"/><ellipse cx="135" cy="645" rx="80" ry="28" transform="rotate(-60 135 645)"/></g>' + atom(135, 645, 18, '#ffcf4a') + atom(215, 645, 9, '#fff');
    }],
    maths: ['#7a2230', function () {
      var grid = '';
      for (var i = 0; i <= 10; i++) grid += line(60 + i * 48, 330, 60 + i * 48, 690, 'rgba(255,255,255,.12)', 2);
      for (var j = 0; j <= 7; j++) grid += line(60, 354 + j * 48, 540, 354 + j * 48, 'rgba(255,255,255,.12)', 2);
      return grid + line(60, 594, 540, 594, '#fff', 4) + line(204, 330, 204, 690, '#fff', 4) +
        '<path d="M120 354Q300 930 480 354" fill="none" stroke="#ffcf4a" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M330 500L480 500L480 390Z" fill="#59c7b5" opacity=".92" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M460 500V480H480" fill="none" stroke="#fff" stroke-width="4"/>' +
        '<circle cx="132" cy="425" r="56" fill="none" stroke="#fff" stroke-width="5"/><path d="M132 425L172 385" stroke="#fff" stroke-width="5"/>' + atom(132, 425, 8, '#fff');
    }],
    english: ['#1f3a5f', function () {
      return '<path d="M300 455C230 405 140 405 80 430V650C140 628 230 632 300 680C370 632 460 628 520 650V430C460 405 370 405 300 455Z" fill="#f8f4ea" stroke="#d9a441" stroke-width="8" stroke-linejoin="round"/>' +
        '<path d="M300 455V680" stroke="#c9bfa8" stroke-width="5"/>' +
        [480, 512, 544, 576].map(function (y) { return '<path d="M112 ' + y + 'Q190 ' + (y - 16) + ' 268 ' + (y + 12) + 'M332 ' + (y + 12) + 'Q410 ' + (y - 16) + ' 488 ' + y + '" stroke="#8c93a5" stroke-width="6" fill="none" stroke-linecap="round"/>'; }).join('') +
        '<text x="150" y="385" font-family="Georgia,serif" font-size="92" fill="#ffcf4a">Aa</text><text x="360" y="375" font-family="Georgia,serif" font-style="italic" font-size="110" fill="#8fd3ff">&amp;</text>';
    }],
    business: ['#17433f', function () {
      var bars = [110, 170, 145, 230, 285].map(function (h, i) { return '<rect x="' + (90 + i * 88) + '" y="' + (660 - h) + '" width="58" height="' + h + '" fill="' + ['#f4b63f', '#ef7b5a', '#f4b63f', '#59c7b5', '#8fd3ff'][i] + '"/>'; }).join('');
      return bars + line(64, 660, 550, 660, '#fff', 5) + '<path d="M105 500L207 440L295 462L383 385L495 330" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M462 326H498V362" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    }],
    civics: ['#3d3326', function () {
      var cols = [130, 215, 300, 385, 470].map(function (x) { return '<rect x="' + (x - 20) + '" y="465" width="40" height="160" fill="#efe6d2"/>' + line(x - 7, 478, x - 7, 612, '#cdbf9f', 4) + line(x + 7, 478, x + 7, 612, '#cdbf9f', 4); }).join('');
      return '<path d="M300 335L530 440H70Z" fill="#d9a441"/><rect x="80" y="440" width="440" height="26" fill="#f7f0de"/>' + cols + '<rect x="80" y="625" width="440" height="26" fill="#f7f0de"/><rect x="55" y="651" width="490" height="26" fill="#d9a441"/><circle cx="300" cy="402" r="20" fill="#3d3326"/>';
    }],
    geography: ['#12455c', function () {
      return '<circle cx="300" cy="505" r="170" fill="#3aa0d8"/>' +
        '<path d="M190 400q50-42 108-30l20 34-42 18-6 34-40 8-24 40-38-18q-6-52 22-86ZM312 495l66-22 56 28-18 44-30 14-12 52-28 20-14-54-30-30ZM395 385l48 40-42 8Z" fill="#69bd62"/>' +
        '<g fill="none" stroke="#fff" stroke-width="3" opacity=".6"><ellipse cx="300" cy="505" rx="80" ry="170"/><path d="M130 505H470M300 335V675M153 420H447M153 590H447"/></g><ellipse cx="300" cy="505" rx="240" ry="62" fill="none" stroke="#ffcf4a" stroke-width="6" transform="rotate(-18 300 505)"/>';
    }],
    computing: ['#1d2340', function () {
      var tracks = '';
      [[200, 420, 90, 420, 90, 350], [200, 500, 60, 500], [200, 580, 110, 580, 110, 660], [400, 420, 500, 420, 500, 345], [400, 500, 545, 500], [400, 580, 480, 580, 480, 655], [260, 405, 260, 335], [340, 605, 340, 685]].forEach(function (p) {
        var d = 'M' + p[0] + ' ' + p[1];
        for (var i = 2; i < p.length; i += 2) d += 'L' + p[i] + ' ' + p[i + 1];
        tracks += '<path d="' + d + '" fill="none" stroke="#59c7b5" stroke-width="7" stroke-linejoin="round"/><circle cx="' + p[p.length - 2] + '" cy="' + p[p.length - 1] + '" r="12" fill="#ffcf4a"/>';
      });
      return tracks + '<rect x="200" y="405" width="200" height="200" rx="16" fill="#f4f6fb"/><rect x="236" y="441" width="128" height="128" rx="8" fill="#1d2340"/><path d="M276 478L250 505L276 532M324 478L350 505L324 532" fill="none" stroke="#8fd3ff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>';
    }],
    agric: ['#3f4a1c', function () {
      var plants = [150, 300, 450].map(function (x, i) {
        var h = [130, 200, 160][i];
        return line(x, 590, x, 590 - h, '#9ed15a', 10) + '<path d="M' + x + ' ' + (590 - h * .45) + 'q-70 -5 -80 -60q60 -5 80 60ZM' + x + ' ' + (590 - h * .7) + 'q70 -5 80 -60q-60 -5 -80 60Z" fill="#7dbb3f"/>' + atom(x, 590 - h, 22, '#f4b63f') +
          '<path d="M' + x + ' 590q-10 40 -40 60M' + x + ' 590q8 45 0 80M' + x + ' 590q15 35 42 55" stroke="#e8d3ae" stroke-width="5" fill="none"/>';
      }).join('');
      return '<rect x="0" y="590" width="600" height="600" fill="#6b4a2b"/>' + plants + '<circle cx="505" cy="370" r="40" fill="#ffcf4a"/>';
    }],
    general: ['#24304f', function () {
      return '<circle cx="220" cy="470" r="125" fill="#f4b63f"/><rect x="250" y="450" width="210" height="210" fill="#59c7b5" opacity=".92"/><path d="M400 340L520 545H280Z" fill="#ef6f55" opacity=".92"/>' +
        '<path d="M80 650C190 560 320 700 520 610" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>' + atom(160, 610, 24, '#fff');
    }]
  };

  function artFor(subject) {
    var s = key(subject);
    var table = [
      [/biolog|basic science|health|physiolog/, 'biology'], [/chemi/, 'chemistry'], [/physic(?!al)|basic tech|technical|drawing|integrated science/, 'physics'],
      [/math|further|statistic|quantitative/, 'maths'], [/english|literature|french|yoruba|igbo|hausa|arabic|verbal|language|religio|crs|crk|irs|irk|christian|islamic/, 'english'],
      [/econom|commerce|account|book ?keeping|market|business|office|insurance/, 'business'], [/govern|civic|histor|social|citizen|security|national/, 'civics'],
      [/geograph/, 'geography'], [/computer|data|ict|digital|programming/, 'computing'], [/agric|animal|farm|fisher/, 'agric']
    ];
    for (var i = 0; i < table.length; i++) if (table[i][0].test(s)) return ART[table[i][1]];
    return ART.general;
  }

  /* break a subject name into lines that fit the cover */
  function titleLines(title) {
    var words = String(title || 'Lessons').trim().split(/\s+/), lines = [''];
    words.forEach(function (w) {
      var cur = lines[lines.length - 1];
      if (cur && (cur + ' ' + w).length > 13 && lines.length < 3) lines.push(w);
      else lines[lines.length - 1] = cur ? cur + ' ' + w : w;
    });
    return lines;
  }

  /* `shape` is the size of the book on screen; the design is laid out to fill it exactly. */
  function builtIn(subject, shape) {
    var art = artFor(subject), lines = titleLines(subject);
    var ratio = shape ? shape.h / shape.w : 850 / 600;
    /* portrait books keep 600 units across; a short, wide screen keeps 600 units down */
    var wide = ratio < 1.17;
    var vw = wide ? Math.round(600 / ratio) : 600, vh = wide ? 600 : Math.round(600 * ratio);
    var artAt = wide ? 'translate(' + (vw - 465) + ' -50) scale(.72)'
      : vh >= 850 ? 'translate(0 ' + Math.round((vh - 850) * .6) + ')'
      : 'translate(' + (300 - 300 * (vh - 340) / 510).toFixed(1) + ' ' + (200 - 200 * (vh - 340) / 510).toFixed(1) + ') scale(' + ((vh - 340) / 510).toFixed(3) + ')';
    var longest = Math.max.apply(null, lines.map(function (l) { return l.length; }));
    var size = Math.min(92, Math.floor(490 / (longest * .58)), lines.length > 2 ? 62 : 92);
    var title = lines.map(function (l, i) {
      return '<text x="70" y="' + (138 + i * size * 1.08).toFixed(0) + '" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="' + size + '" fill="#ffffff">' + esc(l) + '</text>';
    }).join('');
    var band = vh - 142;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw + ' ' + vh + '">' +
      '<rect width="' + vw + '" height="' + vh + '" fill="' + art[0] + '"/>' +
      '<g transform="' + artAt + '">' + art[1]() + '</g>' +
      title +
      '<rect y="' + band + '" width="' + vw + '" height="142" fill="#fbf9f3"/>' +
      '<g transform="translate(0 ' + (band - 708) + ')"><text x="70" y="786" font-family="Georgia,serif" font-weight="700" font-size="54" fill="' + art[0] + '">{{CLASS}}</text>' +
      '<text x="70" y="822" font-family="Georgia,serif" font-style="italic" font-size="23" fill="#5b6070">{{TERM}}</text>' +
      '<g transform="translate(' + (vw - 600) + ' 0)" font-family="Georgia,serif" text-anchor="end" fill="' + art[0] + '"><text x="558" y="778" font-weight="700" font-size="25">Vertex</text><text x="558" y="808" font-size="21">Tutorial Centre</text></g>' +
      '</g>' +
      '<rect x="22" width="7" height="' + vh + '" fill="#000" opacity=".22"/><rect x="29" width="3" height="' + vh + '" fill="#fff" opacity=".18"/>' +
      '</svg>';
  }

  /* Turns saved (or built-in) SVG into the picture for one class. */
  function fill(svg, info) {
    var cls = classLabel(info.cls);
    var hasClass = /\{\{\s*CLASS\s*\}\}/i.test(svg);
    var out = svg
      .replace(/\{\{\s*CLASS\s*\}\}/gi, function () { return esc(cls); })
      .replace(/\{\{\s*SUBJECT\s*\}\}/gi, function () { return esc(info.subject); })
      .replace(/\{\{\s*TERM\s*\}\}/gi, function () { return esc(info.term); });
    if (!hasClass && cls) {                              // the design forgot the class: stamp it on
      var doc = new DOMParser().parseFromString(out, 'image/svg+xml');
      var box = (doc.documentElement.getAttribute('viewBox') || '0 0 600 850').split(/[\s,]+/).map(Number);
      var u = box[2] / 600, x = box[0] + box[2] - 70 * u, y = box[1] + box[3] - 40 * u, wd = (cls.length * 26 + 44) * u;
      out = out.replace(/<\/svg>\s*$/i, '<g><rect x="' + (x - wd) + '" y="' + (y - 62 * u) + '" width="' + wd + '" height="' + 62 * u + '" rx="' + 6 * u + '" fill="#fbf9f3"/>' +
        '<text x="' + (x - wd / 2) + '" y="' + (y - 18 * u) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + 40 * u + '" fill="#14213d">' + esc(cls) + '</text></g></svg>');
    }
    return out;
  }
  /* The picture needs a real width and height, or it cannot be copied onto a turning page.
     A teacher's design is made to fill the book: a small difference in shape is trimmed
     away; for a bigger one the design's background colour carries on to the edges. */
  function dataUrl(svg, shape) {
    var back = /<rect\b[^>]*?\sfill\s*=\s*["'](#[0-9a-f]{3,8}|[a-z]+|rgb\([^"']*\))["']/i.exec(svg);
    var sized = svg.replace(/<svg\b[^>]*>/i, function (tag) {
      var box = /\sviewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i.exec(tag);
      if (!box) return tag;
      var x = +box[1], y = +box[2], w = +box[3], h = +box[4], extra = '', fit = '';
      if (shape) {
        var want = shape.h / shape.w, off = want / (h / w) - 1;
        tag = tag.replace(/\spreserveAspectRatio\s*=\s*("[^"]*"|'[^']*')/gi, '');
        if (Math.abs(off) <= .14) { fit = ' preserveAspectRatio="xMidYMid slice"'; h = w * want; }
        else {
          if (off > 0) { y -= (w * want - h) / 2; h = w * want; }
          else { x -= (h / want - w) / 2; w = h / want; }
          tag = tag.replace(box[0], ' viewBox="' + [x, y, w, h].join(' ') + '"');
          if (back) extra = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + back[1] + '"/>';
        }
      }
      return tag.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '')
        .replace(/^<svg/i, '<svg width="' + Math.round(w) + '" height="' + Math.round(h) + '"' + fit) + extra;
    });
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
  }
  function picture(info, custom, shape) { return dataUrl(fill(custom || builtIn(info.subject, shape), info), shape); }

  /* Returns { ok, svg } or { ok:false, reason } */
  function check(code) {
    var s = String(code || '').trim().replace(/^```\w*\s*|\s*```$/g, '').replace(/^<\?xml[^>]*>\s*/i, '').replace(/<!DOCTYPE[^>]*>\s*/i, '');
    if (!s) return { ok: false, reason: 'Paste your SVG code first.' };
    if (!/^(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(s)) return { ok: false, reason: 'The code must start with <svg and end with </svg>. HTML pages are not supported.' };
    if (s.length > MAX_CHARS) return { ok: false, reason: 'This design is too large (over 300 KB). Remove embedded photos or simplify it.' };
    if (!/<svg[^>]*\sxmlns\s*=/i.test(s)) s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    var probe = s.replace(/\{\{\s*\w+\s*\}\}/g, 'x');
    var doc = new DOMParser().parseFromString(probe, 'image/svg+xml');
    if (doc.getElementsByTagName('parsererror').length) return { ok: false, reason: 'The SVG has a mistake in it (an unclosed tag, or a bare & sign). Copy the whole code again.' };
    var root = doc.documentElement;
    if (!root.getAttribute('viewBox')) {
      var w = parseFloat(root.getAttribute('width')), h = parseFloat(root.getAttribute('height'));
      if (!(w > 0 && h > 0)) return { ok: false, reason: 'Add viewBox="0 0 600 850" to the opening <svg> tag.' };
      s = s.replace(/<svg/i, '<svg viewBox="0 0 ' + w + ' ' + h + '"');
    }
    return { ok: true, svg: s };
  }

  /* ── storage ── */
  function lsKey(subject) { return 'vtx_cover_' + docId(subject); }
  function local(subject) { try { return localStorage.getItem(lsKey(subject)) || ''; } catch (e) { return ''; } }
  function remember(subject, svg) {
    cache[key(subject)] = svg;
    try { if (svg) localStorage.setItem(lsKey(subject), svg); else localStorage.removeItem(lsKey(subject)); } catch (e) {}
  }
  function peek(subject) { var k = key(subject); return k in cache ? cache[k] : local(subject); }
  function load(subject) {
    if (key(subject) in cache) return Promise.resolve(cache[key(subject)]);
    return window.fbDb.collection('studyroom_settings').doc(docId(subject)).get().then(function (snap) {
      var d = snap && snap.exists ? snap.data() : null;
      var svg = d && typeof d.svg === 'string' && check(d.svg).ok ? d.svg : '';
      remember(subject, svg);
      return svg;
    }).catch(function () { return local(subject); });
  }
  function save(subject, svg) {
    return window.fbDb.collection('studyroom_settings').doc(docId(subject))
      .set({ subject: subject, svg: svg, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
      .then(function () { remember(subject, svg); });
  }
  function remove(subject) {
    return window.fbDb.collection('studyroom_settings').doc(docId(subject)).delete()
      .then(function () { remember(subject, ''); });
  }

  function brief(subject) {
    return 'Design a secondary school textbook front cover for ' + (subject || '[subject]') + ' as ONE self-contained SVG.\n' +
      'Rules:\n' +
      '- Start with <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 850"> and fill the whole area.\n' +
      '- Screens differ, so up to 50 units may be trimmed from any edge: keep all words at least 60 units inside.\n' +
      '- Write the subject name large and clear near the top.\n' +
      '- Write {{CLASS}} exactly like that where the class name should appear, and {{TERM}} where the term should appear.\n' +
      '- Include "Vertex Tutorial Centre" near the bottom.\n' +
      '- Use colourful, accurate diagrams related to the subject, drawn with SVG shapes.\n' +
      '- Use only fonts such as Georgia or Arial. No external images, links, scripts or web fonts.\n' +
      '- Keep the left 40 units clear of text (that is the book spine).\n' +
      'Reply with the SVG code only.';
  }

  /* ═══════════════ teacher page: Study Room → Book covers ═══════════════ */
  function teacherPage(box, opts) {
    var subjects = opts.subjects.slice();
    var classes = opts.classes;
    box.innerHTML =
      '<div class="cv-page">' +
        '<div class="sr-form-card cv-editor">' +
          '<div class="sr-form-card__title">Book cover</div>' +
          '<p class="cv-help">One cover per subject. Every class that offers the subject gets the same design, with its own class name on it. Until you save one, students see the built-in design.</p>' +
          '<label class="cv-label" for="cvSubject">Subject</label>' +
          '<select id="cvSubject"><option value="">Select subject…</option>' + subjects.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '<option value="__new__">Another subject…</option></select>' +
          '<input type="text" id="cvSubjectNew" placeholder="Type the subject name exactly as in lessons" hidden>' +
          '<label class="cv-label" for="cvCode">Cover design code (SVG)</label>' +
          '<textarea id="cvCode" class="sr-content-editor cv-code" spellcheck="false" placeholder="&lt;svg viewBox=&quot;0 0 600 850&quot;&gt; … &lt;/svg&gt;"></textarea>' +
          '<div class="cv-row">' +
            '<label class="btn bg-gray-500 cv-file">Upload .svg file<input type="file" id="cvFile" accept=".svg,image/svg+xml" hidden></label>' +
            '<button type="button" class="btn bg-gray-500" id="cvBrief">Copy design request for an AI</button>' +
            '<button type="button" class="btn bg-gray-500" id="cvStart">Edit the built-in design</button>' +
          '</div>' +
          '<p class="cv-help">No design skills needed: press “Copy design request”, paste it into an AI chat, then paste the SVG it gives you into the box. Use <code>{{CLASS}}</code> where the class goes, and <code>{{TERM}}</code> for the term.</p>' +
          '<p class="cv-error" id="cvError" role="alert"></p>' +
          '<div class="cv-row"><button type="button" class="btn bg-green-600" id="cvSave">Save cover</button>' +
          '<button type="button" class="btn bg-gray-500" id="cvRemove" hidden>Go back to the built-in design</button></div>' +
        '</div>' +
        '<div class="sr-form-card cv-preview">' +
          '<div class="sr-form-card__title">Preview</div>' +
          '<div class="cv-row"><select id="cvClass" aria-label="Preview class">' + classes.map(function (c) { return '<option' + (c === 'SSS1' ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
          '<img id="cvImg" alt="Cover preview">' +
        '</div>' +
        '<div class="sr-form-card cv-all"><div class="sr-form-card__title">All subjects</div><div class="cv-grid" id="cvGrid"></div></div>' +
      '</div>';

    function $(id) { return box.querySelector('#' + id); }
    var saved = '';
    function subject() { return $('cvSubject').value === '__new__' ? $('cvSubjectNew').value.trim() : $('cvSubject').value; }
    function preview() {
      var code = $('cvCode').value.trim(), result = code ? check(code) : null;
      $('cvError').textContent = result && !result.ok ? result.reason : '';
      var info = { subject: subject() || 'Subject', cls: $('cvClass').value, term: 'First Term' };
      $('cvImg').src = picture(info, result && result.ok ? result.svg : saved);
    }
    function grid() {
      $('cvGrid').innerHTML = subjects.map(function (s) {
        return '<button type="button" class="cv-tile" data-s="' + esc(s) + '"><img alt="" src="' + picture({ subject: s, cls: $('cvClass').value, term: 'First Term' }, peek(s)) + '">' +
          '<span>' + esc(s) + '</span><small>' + (peek(s) ? 'Your design' : 'Built-in') + '</small></button>';
      }).join('') || '<p class="cv-help">Subjects appear here once you publish lessons.</p>';
    }
    function choose() {
      $('cvSubjectNew').hidden = $('cvSubject').value !== '__new__';
      var s = subject();
      saved = ''; $('cvCode').value = ''; $('cvRemove').hidden = true;
      preview();
      if (!s) return;
      load(s).then(function (svg) {
        if (s !== subject()) return;
        saved = svg; $('cvCode').value = svg; $('cvRemove').hidden = !svg;
        preview();
      });
    }

    $('cvSubject').addEventListener('change', choose);
    $('cvSubjectNew').addEventListener('change', choose);
    $('cvClass').addEventListener('change', function () { preview(); grid(); });
    var t = null;
    $('cvCode').addEventListener('input', function () { clearTimeout(t); t = setTimeout(preview, 300); });
    $('cvFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { $('cvCode').value = r.result; preview(); };
      r.readAsText(f);
      this.value = '';
    });
    $('cvBrief').addEventListener('click', function () {
      var text = brief(subject());
      var manual = function () { $('cvCode').value = text; $('cvCode').select(); UI.toast('Copy the text in the box.', 'info'); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { UI.toast('Design request copied.', 'success'); }, manual);
      else manual();
    });
    $('cvStart').addEventListener('click', function () {
      if (!subject()) { UI.toast('Choose a subject first.', 'warning'); return; }
      $('cvCode').value = builtIn(subject()).replace(/></g, '>\n<'); preview();
    });
    $('cvSave').addEventListener('click', function () {
      var s = subject(), result = check($('cvCode').value);
      if (!s) { UI.toast('Choose a subject first.', 'warning'); return; }
      if (!result.ok) { $('cvError').textContent = result.reason; return; }
      var btn = this; btn.disabled = true;
      save(s, result.svg).then(function () {
        saved = result.svg; $('cvRemove').hidden = false;
        if (!subjects.some(function (x) { return key(x) === key(s); })) subjects.push(s);
        grid(); UI.toast('Cover saved for ' + s + '.', 'success');
      }).catch(function (e) {
        console.error('[covers] save failed:', e); UI.toast('Could not save the cover. Check your connection.', 'error');
      }).then(function () { btn.disabled = false; });
    });
    $('cvRemove').addEventListener('click', function () {
      var s = subject();
      UI.confirmAction('Remove your cover for ' + s + '?').then(function (ok) {
        if (!ok) return;
        remove(s).then(function () { choose(); grid(); }).catch(function () { UI.toast('Could not remove the cover.', 'error'); });
      });
    });
    $('cvGrid').addEventListener('click', function (e) {
      var tile = e.target.closest('[data-s]');
      if (!tile) return;
      $('cvSubject').value = tile.getAttribute('data-s');
      choose();
      $('cvSubject').scrollIntoView({ block: 'center', behavior: 'smooth' });
    });

    preview(); grid();
    Promise.all(subjects.map(load)).then(grid);
  }

  window.VtxCovers = { picture: picture, peek: peek, load: load, check: check, teacherPage: teacherPage };
}());
