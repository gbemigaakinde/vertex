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
    var chapterStart = 1, anim = null, drag = null, dead = false, ready = false;
    var coverSrc = o.cover;
    var source = o.source;                               // pristine lesson blocks

    function sizeUp() {
      var w = stage.clientWidth, h = stage.clientHeight;
      spread = w >= 860 && h >= 500 && w > h * 1.15;
      var pref = o.pageWidth();
      var gap = w < 600 ? 6 : 20;
      ph = Math.max(200, h - gap * 2);
      if (spread) {
        pw = Math.floor(Math.min((w - 48) / 2, ph * .76, { 540: 470, 680: 560, 820: 660 }[pref] || 560));
        ph = Math.floor(Math.min(ph, pw * 1.55));
      } else {
        pw = Math.floor(Math.min(w - gap * 2, { 540: 540, 680: 620, 820: 720 }[pref] || 620));
        if (w >= 600) ph = Math.floor(Math.min(ph, pw * 1.6));
        if (w >= 600 && h < 500) ph = Math.max(200, h - 16);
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
      img.src = coverSrc;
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
    function copy(i) {
      var n = pageNode(i);
      if (!n) return el('div', 'bk-page bk-blank');
      var c = n.cloneNode(true);
      c.querySelectorAll('[name]').forEach(function (x) { x.removeAttribute('name'); });
      c.querySelectorAll('.bk-wide, .sr-table-wrap').forEach(function (x) { x.scrollLeft = 0; });
      return c;
    }
    function shift(v) { return spread && v === 0 ? -pw / 2 : 0; }

    function show() {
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

    /* ── the turning leaf ── */
    function makeLeaf(low) {                             // leaf between view `low` and `low + 1`
      var a = pagesOfView(low), b = pagesOfView(low + 1);
      book.replaceChildren();
      var leaf = el('div', 'bk-leaf');
      var frontFace = el('div', 'bk-face bk-face--front'), back = el('div', 'bk-face bk-face--back');
      if (spread) {
        book.appendChild(slot('bk-slot--left' + (low === 0 ? ' is-empty' : ''), low === 0 ? null : copy(a[0])));
        book.appendChild(slot('bk-slot--right', copy(b[1])));
        frontFace.appendChild(copy(a[1]));
        back.appendChild(copy(b[0]));
        leaf.classList.add('bk-leaf--right');
      } else {
        book.appendChild(slot('bk-slot--single', copy(b[0])));
        frontFace.appendChild(copy(a[0]));
        back.appendChild(el('div', 'bk-page bk-blank'));
      }
      var shade = el('div', 'bk-cast');
      book.appendChild(shade);
      leaf.appendChild(frontFace); leaf.appendChild(back);
      book.appendChild(leaf);
      return { low: low, leaf: leaf, shade: shade, t: 0 };
    }
    function pose(f, t) {
      f.t = t;
      f.leaf.style.transform = 'rotateY(' + (-180 * t) + 'deg)';
      var s = Math.sin(t * Math.PI);
      f.leaf.style.setProperty('--curl', s.toFixed(3));
      f.shade.style.opacity = (s * .5).toFixed(3);
      f.leaf.style.opacity = !spread && t > .82 ? String(Math.max(0, (1 - t) / .18)) : '1';
      book.style.transform = 'translateX(' + (shift(f.low) + (shift(f.low + 1) - shift(f.low)) * t) + 'px)';
    }
    function run(f, to) {
      var from = f.t, start = null, time = Math.max(160, 560 * Math.abs(to - from));
      anim = f;
      function step(now) {
        if (dead || anim !== f) return;
        if (start == null) start = now;
        var k = Math.min(1, (now - start) / time);
        var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        pose(f, from + (to - from) * e);
        if (k < 1) { requestAnimationFrame(step); return; }
        finish(f, to);
      }
      requestAnimationFrame(step);
      clearTimeout(f.timer);
      f.timer = setTimeout(function () { if (anim === f) finish(f, to); }, time + 250);   // hidden tabs get no frames
    }
    function finish(f, to) {
      clearTimeout(f.timer);
      anim = null;
      var next = to >= 1 ? f.low + 1 : f.low;
      var moved = next !== view;
      view = next;
      show();
      if (moved) changed();
    }

    function settle() { if (anim) finish(anim, anim.to); }

    function go(dir) {
      if (!ready || drag) return;
      settle();
      var target = view + dir;
      if (target >= viewCount()) { if (o.onEdge) o.onEdge(1); return; }
      if (target < 0) { if (o.onEdge) o.onEdge(-1); return; }
      /* from the cover, a returning reader opens at the bookmark */
      if (view === 0 && dir > 0 && o.anchor) {
        var mark = viewOfAnchor(o.anchor);
        o.anchor = null;
        if (mark > 1) { jump(mark); return; }
      }
      if (reduced) { view = target; show(); changed(); return; }
      var f = makeLeaf(Math.min(view, target));
      pose(f, dir > 0 ? 0 : 1);
      f.to = dir > 0 ? 1 : 0;
      run(f, f.to);
    }
    function jump(v) {
      if (!ready) return;
      anim = null;
      view = Math.max(0, Math.min(viewCount() - 1, v));
      show();
      if (!reduced) { book.classList.remove('is-jump'); void book.offsetWidth; book.classList.add('is-jump'); }
      changed();
    }

    /* ── touch and mouse ── */
    function scrollsSideways(target) {
      for (var n = target; n && n !== stage; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      }
      return false;
    }
    function onDown(e) {
      if (!ready || drag || e.button > 0 || e.isPrimary === false) return;
      swallow = false;                                    // a swipe produces no click to use it up
      /* swipes may start on a contents line or a button; a plain tap still clicks it */
      if (e.target.closest('input, select, textarea') || scrollsSideways(e.target)) return;
      if (e.pointerType === 'mouse' && e.target.closest('.bk-body')) return;   // leave text selectable
      settle();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), f: null, dir: 0 };
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.f) {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        var dir = dx < 0 ? 1 : -1, target = view + dir;
        if (reduced || target < 0 || target >= viewCount() || (view === 0 && o.anchor)) { drag.dir = dir; return; }
        drag.dir = dir;
        drag.f = makeLeaf(Math.min(view, target));
        anim = null;
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var p = Math.min(1, Math.abs(dx) / (pw * 1.15));
      if ((drag.dir > 0 && dx > 0) || (drag.dir < 0 && dx < 0)) p = 0;
      pose(drag.f, drag.dir > 0 ? p : 1 - p);
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      var dx = e.clientX - d.x, cancelled = e.type === 'pointercancel';
      var quick = performance.now() - d.at < 320 && Math.abs(dx) > 30;
      if (d.f) {
        var done = !cancelled && (quick || Math.abs(d.f.t - (d.dir > 0 ? 0 : 1)) > .28) && (d.dir > 0 ? dx < 0 : dx > 0);
        d.f.to = done ? (d.dir > 0 ? 1 : 0) : (d.dir > 0 ? 0 : 1);
        run(d.f, d.f.to);
        swallow = true;
        return;
      }
      if (d.dir && !cancelled && Math.abs(dx) > 30) { swallow = true; go(d.dir); }
    }
    var swallow = false;
    function onClick(e) {
      if (swallow) { swallow = false; e.preventDefault(); return; }
      if (!ready || anim) return;
      var jumpTo = e.target.closest('[data-bk-page]');
      if (jumpTo) { e.preventDefault(); e.stopPropagation(); jump(viewOfPage(chapterStart + (+jumpTo.getAttribute('data-bk-page')) - 1)); return; }
      var quiz = e.target.closest('button[data-q]');
      if (quiz) { answer(quiz); return; }
      if (e.target.closest('a, button, input, label, summary')) return;
      var picture = e.target.closest('.bk-body svg, .bk-body img');
      if (picture && !picture.closest('.katex')) { zoom(picture); return; }
      if (e.target.closest('.bk-cover')) { go(1); return; }
      var page = e.target.closest('.bk-page');
      if (!page || String(window.getSelection && window.getSelection()).length) return;
      var r = page.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (x > .9) go(1); else if (x < .1) go(-1);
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
    stage.addEventListener('click', onClick);
    stage.addEventListener('click', onToggle);

    /* ── resize and settings: lay the pages out again, keep the place ── */
    function reflow() {
      if (!ready || dead) return;
      var cover = view === 0, contents = !cover && info().contents, a = keep;
      anim = null; drag = null;
      build();
      view = cover ? 0 : contents ? 1 : a ? viewOfAnchor(a) : viewOfPage(chapterStart);
      show();
      changed(true);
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
      show();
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
      setCover: function (src) {
        coverSrc = src;
        stage.querySelectorAll('.bk-cover img').forEach(function (i) { i.src = src; });
        if (pages[0]) pages[0].querySelector('img').src = src;
      },
      info: info,
      reflow: reflow,
      destroy: function () {
        dead = true; anim = null;
        clearTimeout(timer);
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
