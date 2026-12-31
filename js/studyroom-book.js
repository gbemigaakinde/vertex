/* ============================================================
   js/studyroom-book.js — the Study Room lesson as a real book
   ============================================================
   window.VtxReader.create(options) lays a lesson out on fixed-size
   pages (cover, contents, chapter) and lets the student flip them.

   Page-making rules, as in a printed textbook:
   - a heading is never left at the foot of a page
   - a paragraph never leaves a single line behind or carries one over
   - long tables break between rows and repeat their header row
   - a diagram that does not fit shrinks a little, or moves to the top
     of the next page while the text closes up the gap
   - nothing is allowed to run off a page
   ============================================================ */
(function () {
  'use strict';

  var MEDIA = 'img, svg:not(.katex svg)';
  var ATOMIC = { FIGURE: 1, SVG: 1, svg: 1, IMG: 1, BUTTON: 1, INPUT: 1, LABEL: 1, HR: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, SUMMARY: 1 };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function roman(n) { return ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][n - 1] || String(n); }
  function isHeading(n) { return n && n.nodeType === 1 && (/^H[1-6]$/.test(n.tagName) || n.classList.contains('bk-keep')); }
  function isLeadIn(n) { return n && n.nodeType === 1 && n.tagName === 'P' && /:\s*$/.test(n.textContent) && n.textContent.length < 140; }

  /* A block that is mostly a picture: it moves as one piece. */
  function isFigure(n) {
    if (n.nodeType !== 1) return false;
    if (n.matches('figure, svg, img')) return true;
    var media = n.querySelector(MEDIA);
    if (!media || n.querySelector('table, ul, ol, h1, h2, h3, h4')) return false;
    var text = n.textContent.length;
    n.querySelectorAll('svg').forEach(function (s) { text -= s.textContent.length; });
    return text < 220;
  }

  /* ── splitting a block across two pages ──────────────────────
     The block is attached to the page and overflows it. On success it is
     trimmed to what fits and the remainder is returned. */
  function split(node, fits) {
    if (node.nodeType !== 1 || ATOMIC[node.tagName] || isFigure(node)) return null;
    if (node.matches('.katex, .katex-display, .sr-scrollhint')) return null;
    if (node.tagName === 'TABLE') return splitTable(node, fits);
    if (node.tagName === 'PRE') return splitPre(node, fits);
    var blocky = Array.prototype.some.call(node.children, function (c) {
      return !/^(A|ABBR|B|BR|CODE|DEL|EM|I|INPUT|MARK|SMALL|SPAN|STRONG|SUB|SUP|U|S|IMG)$/i.test(c.tagName) || c.classList.contains('katex-display');
    });
    if (blocky) return splitBox(node, fits);
    if (/^H[1-6]$/.test(node.tagName)) return null;
    return splitText(node, fits);
  }

  function splitText(node, fits) {
    var original = node.cloneNode(true);
    var full = node.getBoundingClientRect().height;
    var lh = parseFloat(getComputedStyle(node).lineHeight) || parseFloat(getComputedStyle(node).fontSize) * 1.5;
    if (full < lh * 3.5) return null;                    // fewer than 4 lines: keep together

    var points = [];                                     // places a line may end
    var walker = document.createTreeWalker(original, NodeFilter.SHOW_TEXT);
    var t, seenMath = null;
    while ((t = walker.nextNode())) {
      var math = t.parentElement.closest('.katex');
      if (math) {                                        // a formula is one word
        if (math !== seenMath) { points.push({ after: math }); seenMath = math; }
        continue;
      }
      var re = /\s+/g, m;
      while ((m = re.exec(t.nodeValue))) points.push({ node: t, offset: m.index + m[0].length });
    }
    if (points.length < 4) return null;

    function range(from, to) {
      var r = document.createRange();
      r.selectNodeContents(original);
      if (from) { if (from.after) r.setStartAfter(from.after); else r.setStart(from.node, from.offset); }
      if (to) { if (to.after) r.setEndAfter(to.after); else r.setEnd(to.node, to.offset); }
      return r.cloneContents();
    }
    function search(maxHeight) {
      var lo = 0, hi = points.length - 1, best = -1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        node.replaceChildren(range(null, points[mid]));
        if (fits() && node.getBoundingClientRect().height <= maxHeight) { best = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      if (best >= 0) node.replaceChildren(range(null, points[best]));
      return best;
    }
    var k = search(full - lh * 1.5);                     // leaves at least two lines over
    if (k < 0 || node.getBoundingClientRect().height < lh * 1.8) {
      node.replaceChildren.apply(node, Array.prototype.slice.call(original.cloneNode(true).childNodes));
      return null;
    }
    var tail = original.cloneNode(false);
    tail.appendChild(range(points[k], null));
    tail.removeAttribute('id');
    tail.classList.add('bk-cont');
    return tail;
  }

  function splitBox(node, fits) {
    var all = Array.prototype.slice.call(node.childNodes).filter(function (c) {
      return c.nodeType === 1 || (c.nodeType === 3 && c.nodeValue.trim());
    });
    all = all.map(function (c) {
      if (c.nodeType !== 3) return c;
      var s = el('span'); s.textContent = c.nodeValue; return s;
    });
    node.replaceChildren();
    var i = 0, rest = null;
    for (; i < all.length; i++) {
      node.appendChild(all[i]);
      if (fits()) continue;
      var part = split(all[i], fits);
      if (part) { rest = part; i++; } else node.removeChild(all[i]);
      break;
    }
    var remaining = all.slice(i);
    if (rest) remaining.unshift(rest);
    /* never end a part on a heading */
    while (node.lastElementChild && !rest && (isHeading(node.lastElementChild) || isLeadIn(node.lastElementChild) || node.lastElementChild.tagName === 'SUMMARY')) {
      remaining.unshift(node.removeChild(node.lastElementChild));
    }
    /* nor carry a single short list item over */
    if (/^(UL|OL)$/.test(node.tagName) && !rest && remaining.length === 1 && remaining[0].textContent.length < 60 && node.children.length > 2) {
      remaining.unshift(node.removeChild(node.lastElementChild));
    }
    if (!node.childNodes.length || !remaining.length || !node.textContent.trim() && !node.querySelector(MEDIA)) {
      node.replaceChildren.apply(node, all);
      return null;
    }
    var tail = node.cloneNode(false);
    tail.removeAttribute('id');
    tail.classList.add('bk-cont');
    if (tail.tagName === 'OL') {
      var start = parseInt(node.getAttribute('start') || '1', 10);
      tail.setAttribute('start', String(start + node.children.length - (rest ? 1 : 0)));
    }
    remaining.forEach(function (c) { tail.appendChild(c); });
    return tail;
  }

  function splitTable(table, fits) {
    var rows = [];
    Array.prototype.forEach.call(table.tBodies, function (b) { rows.push.apply(rows, b.rows); });
    if (rows.length < 3) return null;
    var safe = [], span = 0;                             // rows where a break cuts no merged cell
    rows.forEach(function (r, i) {
      Array.prototype.forEach.call(r.cells, function (c) { span = Math.max(span, i + (c.rowSpan || 1) - 1); });
      safe[i + 1] = span <= i;
    });
    var tail = table.cloneNode(false);
    tail.removeAttribute('id');
    tail.classList.add('bk-cont');
    if (table.tHead) tail.appendChild(table.tHead.cloneNode(true));
    var body = document.createElement('tbody');
    var moved = [];
    while (rows.length && (!fits() || !safe[rows.length])) { moved.unshift(rows.pop()); moved[0].remove(); }
    if (moved.length === 1 && rows.length > 2) { moved.unshift(rows.pop()); moved[0].remove(); }   // no lonely last row
    if (rows.length < 2 || !moved.length || !safe[rows.length]) {
      moved.forEach(function (r) { (table.tBodies[0]).appendChild(r); });
      return null;
    }
    moved.forEach(function (r) { body.appendChild(r); });
    tail.appendChild(body);
    return tail;
  }

  function splitPre(pre, fits) {
    var code = pre.querySelector('code') || pre;
    var lines = code.textContent.split('\n');
    if (lines.length < 5) return null;
    var k = lines.length - 2;
    for (; k >= 2; k--) { code.textContent = lines.slice(0, k).join('\n'); if (fits()) break; }
    if (k < 2) { code.textContent = lines.join('\n'); return null; }
    var tail = pre.cloneNode(true);
    (tail.querySelector('code') || tail).textContent = lines.slice(k).join('\n');
    tail.classList.add('bk-cont');
    return tail;
  }

  /* ── shrink things that are too wide or too tall ── */
  function fitWidth(node) {
    var whole = node;
    var list = node.matches('.sr-table-wrap, .katex-display, pre') ? [node] : [];
    list = list.concat(Array.prototype.slice.call(node.querySelectorAll('.sr-table-wrap, .katex-display')));
    list.forEach(function (box) {
      if (box.classList.contains('bk-wide') || box.clientWidth === 0) return;
      var size = 100, least = box.classList.contains('katex-display') ? 56 : 72;
      while (box.scrollWidth > box.clientWidth + 1 && size > least) { size -= 4; box.style.fontSize = size + '%'; }
      if (box.scrollWidth <= box.clientWidth + 1) return;
      box.classList.add('bk-wide');                      // still wide: scrolls sideways
      if (box.matches('pre')) return;
      var note = el('span', 'bk-swipe', 'Swipe sideways to see the rest');
      if (box !== node) { box.after(note); return; }
      var wrap = el('div');                               // the note travels with its table or formula
      if (node.dataset.b) wrap.dataset.b = node.dataset.b;
      node.replaceWith(wrap);
      wrap.append(node, note);
      whole = wrap;
    });
    return whole;
  }

  function shrinkMedia(node, room) {
    var media = node.matches(MEDIA) ? [node] : Array.prototype.slice.call(node.querySelectorAll(MEDIA));
    if (!media.length) return false;
    var total = node.getBoundingClientRect().height;
    var pictures = media.reduce(function (s, m) { return s + m.getBoundingClientRect().height; }, 0);
    var scale = (room - (total - pictures) - 2) / pictures;
    if (scale < .62 || scale >= 1) return false;
    media.forEach(function (m) {
      var r = m.getBoundingClientRect();
      m.style.setProperty('height', Math.floor(r.height * scale) + 'px', 'important');
      m.style.setProperty('width', Math.floor(r.width * scale) + 'px', 'important');
      m.style.marginLeft = m.style.marginRight = 'auto';
      m.style.display = 'block';
    });
    return true;
  }

  /* ── flow a list of blocks into pages ── */
  function flow(blocks, newPage) {
    var pages = [], page, body, limit;
    var queue = blocks.slice(), floated = [];

    function open() {
      page = newPage(pages.length);
      pages.push(page);
      body = page.querySelector('.bk-body');
      limit = body.getBoundingClientRect().bottom + .5;
    }
    function turn() {
      open();
      if (floated.length) { queue = floated.concat(queue); floated = []; }
    }
    function bottom(n) {
      var r = n.getBoundingClientRect();
      return r.height ? r.bottom : 0;
    }
    function room() {
      var last = body.lastElementChild;
      if (!last) return body.clientHeight;
      return limit - bottom(last) - parseFloat(getComputedStyle(last).marginBottom || 0);
    }

    open();
    var guard = 0;
    while ((queue.length || floated.length) && guard++ < 4000) {
      if (!queue.length) { turn(); continue; }
      var node = queue.shift();
      var empty = !body.childElementCount;
      if (empty && node.tagName === 'HR') continue;
      body.appendChild(node);
      node = fitWidth(node);
      if (node.tagName === 'STYLE') continue;
      var fits = (function (n) { return function () { return bottom(n) <= limit; }; }(node));
      if (fits()) continue;

      /* a page holding nothing but the closing buttons is wasted paper */
      if (!empty && node.classList.contains('bk-end')) { body.removeChild(node); continue; }

      var figure = isFigure(node);
      var space = limit - node.getBoundingClientRect().top;
      if (figure && shrinkMedia(node, space) && fits()) continue;

      /* a quiz stays with its button whenever one page can hold it */
      var whole = figure || (node.querySelector('button[data-q]') && node.getBoundingClientRect().height <= body.clientHeight);
      var tail = whole ? null : split(node, fits);
      if (tail) { queue.unshift(tail); turn(); continue; }

      if (!empty) {
        body.removeChild(node);
        /* float the picture to the next page and let the text close the gap */
        if (figure && !floated.length && queue.length && room() > body.clientHeight * .16 &&
            !isHeading(queue[0]) && !isFigure(queue[0]) && !isLeadIn(body.lastElementChild) && !queue[0].classList.contains('bk-end')) {
          floated.push(node);
          continue;
        }
        var carried = [node];
        while (body.childElementCount > 1 && (isHeading(body.lastElementChild) || isLeadIn(body.lastElementChild))) {
          carried.unshift(body.removeChild(body.lastElementChild));
        }
        queue = carried.concat(queue);
        turn();
        continue;
      }

      /* alone on a page and still too tall: scale the whole block down */
      if (!(figure && shrinkMedia(node, space) && fits())) {
        var h = node.getBoundingClientRect().height, scale = Math.max(.3, space / h);
        var box = el('div', 'bk-scaled');
        if (node.dataset.b) box.dataset.b = node.dataset.b;
        body.replaceChild(box, node);
        box.appendChild(node);
        node.style.transform = 'scale(' + scale + ')';
        node.style.transformOrigin = 'top center';
        box.style.height = Math.floor(h * scale) + 'px';
        if (scale <= .3) body.classList.add('bk-scroll');
      }
    }
    while (pages.length > 1 && !pages[pages.length - 1].querySelector('.bk-body').childElementCount) pages.pop();
    return pages;
  }

  function wait(promise, ms) {
    return Promise.race([Promise.resolve(promise).catch(function () {}), new Promise(function (r) { setTimeout(r, ms); })]);
  }

  /* ═══════════════════════════════════════════════════════
     THE BOOK
  ═══════════════════════════════════════════════════════ */
  function create(o) {
    var stage = o.stage;
    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var book = el('div', 'bk-book');
    var lab = el('div', 'bk-lab');                       // where pages are measured
    lab.setAttribute('aria-hidden', 'true');
    stage.replaceChildren(book, lab);

    var pages = [], front = 0, view = 0, spread = false, pw = 0, ph = 0;
    var chapterStart = 1, dead = false, ready = false;
    /* the hard cover round the pages: boards, spine and the edges of the leaves */
    var binding = el('div', 'bk-case');
    binding.setAttribute('aria-hidden', 'true');
    binding.innerHTML = '<i class="bk-board"></i><i class="bk-edge bk-edge--l"></i><i class="bk-edge bk-edge--r"></i>' +
      '<div class="bk-spine"><i class="bk-spine__band"></i><span class="bk-spine__title"></span><span class="bk-spine__class"></span><i class="bk-spine__band"></i></div><i class="bk-hinge"></i>';
    binding.querySelector('.bk-spine__title').textContent = o.spine ? o.spine.subject : '';
    binding.querySelector('.bk-spine__class').textContent = o.spine ? o.spine.cls : '';
    stage.insertBefore(binding, book);

    var swinging = false;                                // the front cover is in the air
    function bind(v) {
      swinging = false;
      var closed = v === 0, block = spread ? 2 * pw : pw, last = Math.max(1, viewCount() - 1);
      binding.style.left = ((stage.clientWidth - block) / 2 + shift(v) + (spread && closed ? pw : 0)) + 'px';
      binding.style.top = ((stage.clientHeight - ph) / 2) + 'px';
      binding.style.width = (closed ? pw : block) + 'px';
      binding.style.height = ph + 'px';
      /* the two piles of leaves trade thickness as the reader goes through */
      binding.style.setProperty('--read', (2 + Math.round(5 * v / last)) + 'px');
      binding.style.setProperty('--left', (2 + Math.round(5 * (1 - v / last))) + 'px');
      binding.classList.toggle('is-closed', closed);
      binding.classList.toggle('is-spread', spread);
      binding.classList.add('is-bound');
      if (binding.classList.contains('is-moving')) {
        void binding.offsetWidth;                          // settle where it is before easing again
        binding.classList.remove('is-moving');
        binding.style.removeProperty('--swing');
      }
    }
    /* the binding moves with the cover, frame by frame, so the two never come apart */
    function swing(from, dest, p) {
      if (from !== 0) return;
      swinging = true;
      var block = spread ? 2 * pw : pw, shut = (stage.clientWidth - block) / 2 + (spread ? pw / 2 : 0);
      binding.classList.add('is-bound', 'is-moving', 'is-closed');
      binding.style.width = pw + 'px';
      binding.style.left = (shut + (spread ? p * pw / 2 : 0)) + 'px';
      binding.style.setProperty('--swing', Math.max(0, 1 - p * 1.6).toFixed(3));
    }
    /* the boards take the colour of the cover, whoever designed it */
    function dye(img) {
      try {
        var c = document.createElement('canvas'); c.width = 40; c.height = 60;
        var g = c.getContext('2d'); g.drawImage(img, 0, 0, 40, 60);
        var d = g.getImageData(5, 3, 1, 1).data;
        if (d[3] < 200) return;
        var mix = d[0] + d[1] + d[2] > 600 ? .72 : 1;    // a pale cover still needs a visible board
        stage.style.setProperty('--bk-board', 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(d[i] * mix); }).join(',') + ')');
      } catch (e) {}
    }
    var source = o.source;                               // pristine lesson blocks

    function sizeUp() {
      var w = stage.clientWidth, h = stage.clientHeight;
      spread = w >= 860 && h >= 500 && w > h * 1.15;
      var pref = o.pageWidth();
      var side = w < 600 ? 19 : 34, gap = w < 600 ? 11 : 20;      // room for the spine and boards
      ph = Math.max(200, h - gap * 2);
      if (spread) {
        pw = Math.floor(Math.min(w / 2 - side, ph * .76, { 540: 470, 680: 560, 820: 660 }[pref] || 560));
        ph = Math.floor(Math.min(ph, pw * 1.55));
      } else {
        pw = Math.floor(Math.min(w - side * 2, { 540: 540, 680: 620, 820: 720 }[pref] || 620));
        if (w >= 600) ph = Math.floor(Math.min(ph, pw * 1.6));
        if (w >= 600 && h < 500) ph = Math.max(200, h - 20);
        ph = Math.floor(ph);
      }
      stage.style.setProperty('--bk-w', pw + 'px');
      stage.style.setProperty('--bk-h', ph + 'px');
      book.classList.toggle('is-spread', spread);
    }

    function blankPage(cls) {
      var p = el('div', 'bk-page ' + (cls || ''));
      p.innerHTML = '<div class="bk-head"><span></span></div><div class="bk-body sr-content"></div><div class="bk-folio"></div>';
      return p;
    }
    function coverPage() {
      var p = el('div', 'bk-page bk-cover');
      var img = el('img');
      img.alt = o.coverAlt;
      img.draggable = false;
      img.onload = function () { dye(img); };
      img.src = o.cover(pw, ph);
      p.appendChild(img);
      return p;
    }

    function chapterBlocks() {
      var opener = el('header', 'bk-opener bk-keep',
        '<div class="bk-opener__row">' + (o.number ? '<span class="bk-opener__num">' + esc(o.number) + '</span>' : '') +
        '<h1 class="bk-opener__title">' + esc(o.title) + '</h1></div>');
      var list = [opener];
      if (o.topic) { var p = el('p', 'bk-lede'); p.textContent = o.topic; list.push(p); }
      var clone = source.cloneNode(true);
      Array.prototype.slice.call(clone.childNodes).forEach(function (n) {
        if (n.nodeType === 1) list.push(n);
        else if (n.nodeType === 3 && n.nodeValue.trim()) { var t = el('p'); t.textContent = n.nodeValue; list.push(t); }
      });
      list.forEach(function (n, i) { n.dataset.b = i; });
      if (o.end) { var end = el('div', 'bk-end', o.end()); list.push(end); }
      return list;
    }

    function contentsBlocks(chapterPages) {
      var pageOf = {};
      chapterPages.forEach(function (p, i) {
        p.querySelectorAll('[id]').forEach(function (h) { if (!(h.id in pageOf)) pageOf[h.id] = i + 1; });
      });
      var list = [el('h2', 'bk-toc__title', 'Contents')];
      o.chapters.forEach(function (c) {
        var current = c.current;
        var row = el('a', 'bk-toc__ch' + (current ? ' is-current' : '') + (c.done ? ' is-done' : ''),
          '<span class="bk-toc__num">' + esc(c.num) + '</span><span class="bk-toc__name">' + esc(c.title) + '</span>' +
          '<span class="bk-toc__pg">' + (current ? '1' : (c.done ? '<span class="bk-toc__done">Read</span>' : '')) + '</span>');
        row.href = '#';
        row.setAttribute(current ? 'data-bk-page' : 'data-sr-lesson', current ? '1' : c.id);
        list.push(row);
        if (current) {
          o.headings.forEach(function (h) {
            var a = el('a', 'bk-toc__sec bk-toc__sec--' + h.level,
              '<span class="bk-toc__name">' + esc(h.text) + '</span><span class="bk-toc__lead"></span><span class="bk-toc__pg">' + (pageOf[h.id] || '') + '</span>');
            a.href = '#';
            a.setAttribute('data-bk-page', String(pageOf[h.id] || 1));
            list.push(a);
          });
          if (o.headings.length) row.classList.add('bk-keep');
        }
      });
      return list;
    }

    function build() {
      sizeUp();
      var made = [];
      function factory(cls) {
        return function () { var p = blankPage(cls); lab.appendChild(p); made.push(p); return p; };
      }
      var chapter = flow(chapterBlocks(), factory('bk-chapter'));
      var toc = flow(contentsBlocks(chapter), factory('bk-contents'));
      if (o.prepare) o.prepare(chapter);

      var consumed = {};
      chapter.forEach(function (p, i) {
        var head = p.querySelector('.bk-head span'), folio = p.querySelector('.bk-folio');
        head.textContent = i % 2 ? o.bookTitle : o.title;
        folio.textContent = i + 1;
        if (i === 0) p.classList.add('bk-first');
        var blocks = p.querySelector('.bk-body').children;
        Array.prototype.forEach.call(blocks, function (n) {
          if (n.dataset.b == null) return;
          n.dataset.o = consumed[n.dataset.b] || 0;
          consumed[n.dataset.b] = +n.dataset.o + n.textContent.length;
        });
      });
      toc.forEach(function (p, i) {
        p.querySelector('.bk-head span').textContent = o.bookTitle;
        p.querySelector('.bk-folio').textContent = roman(i + 1);
        if (i === 0) p.classList.add('bk-first');
      });
      made.forEach(function (p) { p.remove(); });

      pages = [coverPage()].concat(toc, chapter);
      front = 1 + toc.length;
      chapterStart = front;
      pages.forEach(function (p, i) {
        p.dataset.side = i === 0 ? 'right' : (i % 2 ? 'left' : 'right');
        p.querySelectorAll('.sr-scrollhint, .bk-wide').forEach(function (s) { s.setAttribute('data-noswipe', ''); });
      });
    }

    /* views: one page at a time, or (spread) the cover and then facing pairs */
    function viewCount() { return spread ? Math.ceil((pages.length - 1) / 2) + 1 : pages.length; }
    function viewOfPage(i) { return spread ? Math.ceil(i / 2) : i; }
    function pagesOfView(v) {
      if (!spread) return [v];
      return v === 0 ? [null, 0] : [2 * v - 1, 2 * v < pages.length ? 2 * v : null];
    }
    function slot(cls, node) {
      var s = el('div', 'bk-slot ' + cls);
      if (node) s.appendChild(node);
      return s;
    }
    function pageNode(i) {
      if (i == null || !pages[i]) { return null; }
      return pages[i];
    }
    function shift(v) { return spread && v === 0 ? -pw / 2 : 0; }

    function show() {
      book.classList.remove('is-turning');
      book.replaceChildren();
      var ids = pagesOfView(view);
      if (spread) {
        if (view > 0) book.appendChild(slot('bk-slot--left', pageNode(ids[0]) || el('div', 'bk-page bk-blank')));
        else book.appendChild(slot('bk-slot--left is-empty'));
        book.appendChild(slot('bk-slot--right', pageNode(ids[1]) || el('div', 'bk-page bk-blank')));
      } else {
        book.appendChild(slot('bk-slot--single', pageNode(ids[0])));
      }
      book.style.transform = 'translateX(' + shift(view) + 'px)';
      bind(view);
    }

    function info() {
      var ids = pagesOfView(view).filter(function (i) { return i != null && pages[i]; });
      var ch = ids.filter(function (i) { return i >= chapterStart; }).map(function (i) { return i - chapterStart + 1; });
      return {
        cover: view === 0,
        contents: view > 0 && !ch.length,
        first: ch.length ? ch[0] : 0,
        last: ch.length ? ch[ch.length - 1] : 0,
        total: pages.length - chapterStart,
        view: view, views: viewCount()
      };
    }
    function anchor() {
      var ids = pagesOfView(view);
      for (var k = 0; k < ids.length; k++) {
        if (ids[k] == null || ids[k] < chapterStart || !pages[ids[k]]) continue;
        var n = pages[ids[k]].querySelector('.bk-body > [data-b]');
        if (n) return { b: +n.dataset.b, o: +(n.dataset.o || 0) };
      }
      return null;
    }
    function viewOfAnchor(a) {
      var found = chapterStart;
      for (var i = chapterStart; i < pages.length; i++) {
        var blocks = pages[i].querySelectorAll('.bk-body > [data-b]');
        for (var k = 0; k < blocks.length; k++) {
          var b = +blocks[k].dataset.b, off = +(blocks[k].dataset.o || 0);
          if (b < a.b || (b === a.b && off <= a.o)) found = i;
          else return viewOfPage(found);
        }
      }
      return viewOfPage(found);
    }

    /* `keep` is the reader's place. Only the reader turning pages moves it, so repeated
       relayouts (rotating, text size) can never creep backwards through the chapter. */
    var keep = null;
    function changed(relaid) {
      if (!relaid || !keep) keep = anchor();
      if (o.onChange) o.onChange(info(), keep);
    }

    /* ── turning ──
       A resting page is ordinary HTML. While leaves move, js/studyroom-turn.js draws
       painted copies of the same pages over it. */
    var paper = window.VtxPaper && window.VtxPaper.painter();
    var paintHost = el('div', 'bk-book bk-paint');
    paintHost.setAttribute('aria-hidden', 'true');
    stage.appendChild(paintHost);
    var turner = window.VtxTurn && !reduced ? window.VtxTurn({
      stage: stage,
      count: viewCount,
      spread: function () { return spread; },
      slide: function (a, b) { return shift(b) - shift(a); },
      face: face,
      paint: paint,
      onStart: function () { book.classList.add('is-turning'); },
      onFrame: swing,
      board: function () {
        var m = /(\d+),\s*(\d+),\s*(\d+)/.exec(stage.style.getPropertyValue('--bk-board'));
        return m ? [m[1] / 255, m[2] / 255, m[3] / 255] : [.14, .19, .29];
      },
      onView: function (v) { view = v; if (!swinging) bind(v); changed(); },
      onRest: function (v) { view = v; show(); changed(); soon(); }
    }) : null;
    function curls() { return !!turner && turner.ready() && !!paper; }

    /* where a page of a view lies on the stage */
    function face(v, side) {
      if (v < 0 || v >= viewCount() || (spread ? v === 0 && side === 'left' : side === 'left')) return null;
      var ids = pagesOfView(v), i = spread ? ids[side === 'left' ? 0 : 1] : ids[0];
      var w = pw, h = ph, x = (stage.clientWidth - (spread ? 2 * pw : pw)) / 2 + shift(v) + (spread && side === 'right' ? pw : 0);
      var y = (stage.clientHeight - ph) / 2;
      return { key: i == null ? -1 : i, x: x, y: y, w: w, h: h };
    }
    function copyFor(key) {
      var node = key >= 0 && pages[key] ? pages[key].cloneNode(true) : el('div', 'bk-page bk-blank');
      node.querySelectorAll('[name]').forEach(function (x) { x.removeAttribute('name'); });
      var side = key >= 0 && pages[key] ? pages[key].dataset.side : 'right';
      var slotNode = slot(spread ? 'bk-slot--' + side : 'bk-slot--single', node);
      paintHost.classList.toggle('is-spread', spread);
      paintHost.appendChild(slotNode);
      return { node: node, side: side, remove: function () { slotNode.remove(); } };
    }
    function paintCopy(c, key) {
      var k = Math.min(window.devicePixelRatio || 1, 2);
      var art = paper.paint(c.node, k);
      if (key !== 0) {                                   // where the page curves into the binding
        var left = spread && c.side === 'left';
        var g = art.getContext('2d'), depth = (spread ? 26 : 16) * k, at = left ? art.width : 0, to = left ? art.width - depth : depth;
        var shade = g.createLinearGradient(at, 0, to, 0);
        shade.addColorStop(0, spread ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.12)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = shade; g.fillRect(Math.min(at, to), 0, depth, art.height);
      }
      return art;
    }
    function paint(key) {
      var c = copyFor(key), art = paintCopy(c, key);
      c.remove();
      return art;
    }
    /* paint the neighbouring pages while nothing is happening, so a turn starts at once */
    var prepTimer = null, prepRun = 0;
    function soon() {
      clearTimeout(prepTimer);
      if (!curls()) return;
      var run = ++prepRun;
      prepTimer = setTimeout(function () {
        var keys = [];
        [view, view + 1, view - 1].forEach(function (v) {
          if (v < 0 || v >= viewCount()) return;
          pagesOfView(v).forEach(function (i) { if (i != null) keys.push(i); else if (spread && v > 0) keys.push(-1); });
        });
        turner.keepOnly(keys);
        (function next() {
          if (dead || run !== prepRun || !keys.length || turner.moving()) return;
          var key = keys.shift();
          if (turner.has(key)) { next(); return; }
          var c = copyFor(key);
          wait(paper.prepare(c.node), 1500).then(function () {
            if (!dead && run === prepRun && !turner.moving()) turner.upload(key, paintCopy(c, key));
            c.remove();
            prepTimer = setTimeout(next, 30);
          });
        }());
      }, 60);
    }
    function repaint() { if (turner && !turner.moving()) { turner.forget(); soon(); } }

    function current() { return curls() && turner.moving() ? turner.view() : view; }
    /* from the shut cover, a returning reader opens at the bookmark */
    function destination(dir) {
      if (current() !== 0 || dir < 0 || !o.anchor) return undefined;
      var mark = viewOfAnchor(o.anchor);
      o.anchor = null;
      return mark > 1 ? mark : undefined;
    }

    function go(dir) {
      if (!ready || (curls() && turner.holding())) return;
      var target = current() + dir;
      if (target >= viewCount()) { if (o.onEdge) o.onEdge(1); return; }
      if (target < 0) { if (o.onEdge) o.onEdge(-1); return; }
      var mark = destination(dir);
      if (curls()) { turner.turn(dir, mark); return; }
      view = mark === undefined ? target : mark;
      show(); changed();
    }
    function jump(v) {
      if (!ready) return;
      view = Math.max(0, Math.min(viewCount() - 1, v));
      if (turner) turner.set(view);
      show();
      if (!reduced) { book.classList.remove('is-jump'); void book.offsetWidth; book.classList.add('is-jump'); }
      changed();
      soon();
    }

    /* ── touch and mouse ── */
    function scrollsSideways(target) {
      for (var n = target; n && n !== stage; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      }
      return false;
    }
    var drag = null, swallow = false;
    function onDown(e) {
      if (!ready || drag || e.button > 0 || e.isPrimary === false) return;
      swallow = false;                                    // a swipe produces no click to use it up
      /* a swipe may start on text, a contents line or a button; a plain tap still clicks it */
      if (e.target.closest('input, select, textarea, .bk-zoom') || scrollsSideways(e.target)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, grab: null, dir: 0, trail: [[e.timeStamp, e.clientX]] };
    }
    function pulled(x) {
      var dx = x - drag.x;
      var linear = drag.dir > 0 ? -dx / (pw * drag.reach) : 1 - dx / (pw * drag.reach);
      if (!drag.grip) return linear;
      return Math.acos(Math.max(-1, Math.min(1, (x - drag.spine) / drag.grip))) / Math.PI;
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (e.pointerType === 'mouse' && e.buttons === 0) { onUp(e); return; }   // let go outside the window
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.trail.push([e.timeStamp, e.clientX]);
      if (drag.trail.length > 8) drag.trail.shift();
      if (!drag.dir) {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.4) { drag = null; return; }
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * .7) return;
        drag.dir = dx < 0 ? 1 : -1;
        var target = current() + drag.dir;
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        if (!curls() || target < 0 || target >= viewCount()) return;
        var r = stage.getBoundingClientRect();
        drag.reach = spread ? 1.3 : .9;
        if (spread) {                                     // the corner stays under the finger
          drag.spine = r.left + r.width / 2 + (current() === 0 ? -pw / 2 : 0);
          var from = drag.x - drag.spine;
          if (from * drag.dir > pw * .3) drag.grip = Math.min(pw, Math.abs(from));
        }
        drag.grab = turner.grab(drag.dir, destination(drag.dir));
      }
      if (drag.grab) { drag.grab.pull(pulled(e.clientX)); if (e.cancelable) e.preventDefault(); }
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      var cancelled = e.type === 'pointercancel', now = e.timeStamp;
      /* speed of the last bit of the movement, unless the finger had already stopped */
      var end = d.trail[d.trail.length - 1], ref = d.trail[0], speed = 0;
      for (var i = d.trail.length - 1; i >= 0; i--) if (end[0] - d.trail[i][0] >= 40) { ref = d.trail[i]; break; }
      if (now - end[0] < 100 && end[0] > ref[0]) speed = (end[1] - ref[1]) / (end[0] - ref[0]);   // px per ms
      var flick = speed < -.3 ? 1 : speed > .3 ? -1 : 0;
      if (d.dir) swallow = true;
      if (d.grab) {
        /* about a fifth of a page is enough to turn */
        if (!flick) flick = (d.x - e.clientX) * d.dir > pw * (spread ? .18 : .22) ? d.dir : -d.dir;
        d.grab.release(flick, cancelled);
        return;
      }
      if (d.dir && !cancelled && Math.abs(e.clientX - d.x) > 30) go(d.dir);
    }
    function onTouchMove(e) { if (drag && drag.dir && e.cancelable) e.preventDefault(); }
    var wheelSum = 0, wheelAt = 0, wheelLock = 0;
    function onWheel(e) {
      if (!ready || e.ctrlKey || e.target.closest('.bk-zoom, .bk-scroll') || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && scrollsSideways(e.target))) return;
      e.preventDefault();
      var now = performance.now(), d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
      if (now - wheelAt > 200) { wheelSum = 0; wheelLock = 0; }          // a new gesture
      wheelAt = now;
      if (now < wheelLock) return;
      wheelSum += d;
      if (Math.abs(wheelSum) < 40) return;
      go(wheelSum > 0 ? 1 : -1);
      wheelSum = 0; wheelLock = now + 520;
    }
    function onClick(e) {
      if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); return; }
      if (!ready || e.target.closest('.bk-zoom')) return;
      var jumpTo = e.target.closest('[data-bk-page]');
      if (jumpTo) { e.preventDefault(); e.stopPropagation(); jump(viewOfPage(chapterStart + (+jumpTo.getAttribute('data-bk-page')) - 1)); return; }
      var quiz = e.target.closest('button[data-q]');
      if (quiz) { answer(quiz); repaint(); return; }
      if (e.target.closest('a, button, input, label, summary')) return;
      var picture = e.target.closest('.bk-body svg, .bk-body img');
      if (picture && !picture.closest('.katex')) { zoom(picture); return; }
      if (e.target.closest('.bk-cover')) { go(1); return; }
      /* tap the outer part of the open book to turn */
      var r = stage.getBoundingClientRect(), width = spread ? 2 * pw : pw;
      var x = (e.clientX - r.left - (r.width - width) / 2) / width;
      var edge = spread ? .2 : .27;
      if (current() === 0) { if (x > .5 + edge) go(1); return; }
      if (x > 1 - edge) go(1); else if (x < edge) go(-1);
    }
    function answer(btn) {
      var qId = btn.getAttribute('data-q'), correct = btn.getAttribute('data-ans'), msg = btn.getAttribute('data-msg');
      var selected = null, fb = btn.closest('.bk-page').querySelector('[id="' + qId + '-fb"]');
      pages.forEach(function (p) {
        selected = selected || p.querySelector('input[name="' + qId + '"]:checked');
        fb = fb || p.querySelector('[id="' + qId + '-fb"]');
      });
      var text = !selected ? 'Please select an answer first.'
        : selected.value === correct ? msg : 'Not quite. Review the relevant section and try again.';
      var cls = selected && selected.value === correct ? 'ins-fb ok' : 'ins-fb err';
      if (!fb) { fb = el('div'); fb.id = qId + '-fb'; }
      if (!fb.parentNode) btn.after(fb);
      fb.className = cls;
      fb.textContent = text;
      var body = btn.closest('.bk-body');
      if (body && fb.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom) body.classList.add('bk-scroll');
    }
    /* diagrams are small on a phone: tap to see them large */
    function zoom(picture) {
      var veil = el('div', 'bk-zoom');
      veil.setAttribute('role', 'dialog');
      veil.setAttribute('aria-label', 'Diagram');
      var c = picture.cloneNode(true);
      c.removeAttribute('style'); c.removeAttribute('width'); c.removeAttribute('height');
      var box = el('div', 'bk-zoom__paper');
      box.appendChild(c);
      var close = el('button', 'bk-zoom__close', 'Close');
      close.type = 'button';
      veil.appendChild(box); veil.appendChild(close);
      veil.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === veil || e.target === close) veil.remove(); });
      veil.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      stage.appendChild(veil);
      close.focus({ preventScroll: true });
    }
    function onToggle(e) { if (e.target.closest('summary')) e.preventDefault(); }

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('click', onClick);
    stage.addEventListener('click', onToggle);
    stage.addEventListener('change', repaint);

    /* ── resize and settings: lay the pages out again, keep the place ── */
    function reflow() {
      if (!ready || dead) return;
      if (turner) turner.flush();
      var cover = view === 0, contents = !cover && info().contents, a = keep;
      drag = null;
      build();
      view = cover ? 0 : contents ? 1 : a ? viewOfAnchor(a) : viewOfPage(chapterStart);
      if (turner) { turner.forget(); turner.set(view); }
      show();
      changed(true);
      soon();
    }
    var lastW = 0, lastH = 0, timer = null;
    var observer = window.ResizeObserver ? new ResizeObserver(function () {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (Math.abs(w - lastW) < 6 && Math.abs(h - lastH) < 24) return;
      lastW = w; lastH = h;
      clearTimeout(timer);
      timer = setTimeout(reflow, 180);
    }) : null;

    /* ── start: wait for fonts and pictures so measurements are true ── */
    stage.classList.add('is-setting');
    var images = Array.prototype.slice.call(source.querySelectorAll('img'));
    var pictures = Promise.all(images.map(function (img) {
      var probe = new Image();
      return new Promise(function (res) { probe.onload = probe.onerror = res; probe.src = img.getAttribute('src') || ''; });
    }));
    images.forEach(function (i) { i.setAttribute('loading', 'eager'); });
    var fonts = document.fonts ? Promise.all([
      document.fonts.load("17px 'Lora'"), document.fonts.load("700 17px 'Lora'"), document.fonts.load("italic 17px 'Lora'")
    ]).then(function () { return document.fonts.ready; }) : null;

    Promise.all([wait(fonts, 2000), wait(pictures, 3500), wait(o.typeset, 4500)]).then(function () {
      if (dead) return;
      build();
      ready = true;
      lastW = stage.clientWidth; lastH = stage.clientHeight;
      if (o.start === 'cover') view = 0;
      else if (o.start === 'bookmark' && o.anchor) { view = viewOfAnchor(o.anchor); o.anchor = null; }
      else view = viewOfPage(chapterStart);
      stage.classList.remove('is-setting');
      if (turner) turner.set(view);
      show();
      soon();
      if (observer) observer.observe(stage);
      changed();
    });

    return {
      next: function () { go(1); },
      prev: function () { go(-1); },
      goView: function (v) { jump(v); },
      cover: function () { jump(0); },
      contents: function () { jump(1); },
      chapterPage: function (n) { jump(viewOfPage(chapterStart + n - 1)); },
      heading: function (id) {
        for (var i = chapterStart; i < pages.length; i++) {
          if (pages[i].querySelector('[id="' + id + '"]')) { jump(viewOfPage(i)); return; }
        }
      },
      setCover: function () {
        /* the teacher's design has arrived */
        var img = pages[0] && pages[0].querySelector('img');
        var src = o.cover(pw, ph);
        if (img && img.getAttribute('src') !== src) { img.src = src; repaint(); }
      },
      info: info,
      reflow: reflow,
      destroy: function () {
        dead = true;
        clearTimeout(timer); clearTimeout(prepTimer);
        if (turner) turner.destroy();
        stage.removeEventListener('touchmove', onTouchMove);
        stage.removeEventListener('wheel', onWheel);
        stage.removeEventListener('change', repaint);
        if (observer) observer.disconnect();
        stage.removeEventListener('pointerdown', onDown);
        stage.removeEventListener('pointermove', onMove);
        stage.removeEventListener('pointerup', onUp);
        stage.removeEventListener('pointercancel', onUp);
        stage.removeEventListener('click', onClick);
        stage.removeEventListener('click', onToggle);
      }
    };
  }

  window.VtxReader = { create: create };
}());
