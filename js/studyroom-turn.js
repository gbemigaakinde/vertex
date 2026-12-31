/* ============================================================
   js/studyroom-turn.js — pages that turn like paper
   ============================================================
   The page-turning engine of the opening textbook (js/book-loader.js, whose
   paper lighting follows js/paper.js of the Fahmid portal), applied to the
   real pages of a lesson:

   - a leaf is a mesh that bends as it moves, the lower corner leading
   - it follows the finger while held, and springs or is flung to rest
   - several leaves can be in the air, so quick taps never have to wait

   The reader keeps showing ordinary HTML while a page lies still. Only while
   leaves are moving is a WebGL drawing of the same pages laid over it.

     VtxPaper.painter()  draws a laid-out page element onto a canvas
     VtxTurn(options)    the leaves and their physics
   ============================================================ */
(function () {
  'use strict';

  /* ═══════════════ painting an HTML page onto a canvas ═══════════════ */
  function painter() {
    var pictures = new Map();                            // what it shows → { img, done }

    function clear(colour) { return !colour || colour === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(colour); }

    /* an inline SVG becomes a picture, carrying the styles the page gave it */
    function svgSource(svg, w, h) {
      var clone = svg.cloneNode(true);
      var from = [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));
      var to = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
      var props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
        'stroke-opacity', 'opacity', 'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor',
        'dominant-baseline', 'stop-color', 'stop-opacity', 'display', 'visibility'];
      from.forEach(function (n, i) {
        var cs = getComputedStyle(n), css = '';
        props.forEach(function (p) { var v = cs.getPropertyValue(p); if (v && !(i === 0 && (p === 'visibility' || p === 'display'))) css += p + ':' + v + ';'; });
        to[i].setAttribute('style', css);
      });
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', Math.max(1, Math.round(w * 2)));
      clone.setAttribute('height', Math.max(1, Math.round(h * 2)));
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    }

    function picture(el) {
      var id = el.tagName === 'IMG' ? el.getAttribute('src') || ''
        : el.outerHTML + '|' + Math.round(el.getBoundingClientRect().width) + '|' + getComputedStyle(el).color;
      var rec = pictures.get(id);
      if (rec) return rec;
      var img = new Image();
      rec = { img: img, ok: false };
      rec.done = new Promise(function (res) {
        img.onload = function () { rec.ok = true; res(); };
        img.onerror = function () { res(); };
      });
      try {
        if (el.tagName === 'IMG') {
          var src = el.getAttribute('src') || '';
          if (!/^(data|blob):/.test(src)) img.crossOrigin = 'anonymous';   // a tainted picture cannot go on a leaf
          img.src = src;
        } else {
          var r = el.getBoundingClientRect();
          img.src = svgSource(el, r.width, r.height);
        }
      } catch (e) { rec.done = Promise.resolve(); }
      pictures.set(id, rec);
      return rec;
    }

    /* load every picture on an attached page before it is painted */
    function prepare(root) {
      var list = Array.prototype.slice.call(root.querySelectorAll('img, svg')).filter(function (e) {
        return !e.parentNode.closest || !e.parentNode.closest('svg');
      });
      return Promise.all(list.map(function (e) { return picture(e).done; }));
    }

    /* `root` must be in the document and laid out */
    function paint(root, k) {
      var o = root.getBoundingClientRect();
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(o.width * k));
      canvas.height = Math.max(1, Math.round(o.height * k));
      var g = canvas.getContext('2d');
      g.scale(k, k);
      var range = document.createRange();

      function rect(r) { return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }
      function round(b, rad) {
        g.beginPath();
        rad = Math.max(0, Math.min(rad, b.w / 2, b.h / 2));
        g.moveTo(b.x + rad, b.y);
        g.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, rad);
        g.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, rad);
        g.arcTo(b.x, b.y + b.h, b.x, b.y, rad);
        g.arcTo(b.x, b.y, b.x + b.w, b.y, rad);
        g.closePath();
      }
      function fontOf(cs, scale) {
        return cs.fontStyle + ' ' + cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * scale) + 'px ' + cs.fontFamily;
      }
      function word(str, r, cs, scale) {
        var m = g.measureText(str);
        var up = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * scale * .8;
        var down = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * scale * .2;
        var y = r.y + (r.h + up - down) / 2;
        g.fillText(str, r.x, y);
        if (cs.textDecorationLine && cs.textDecorationLine !== 'none') {
          g.fillRect(r.x, cs.textDecorationLine.indexOf('through') >= 0 ? y - up * .3 : y + 2, r.w, 1);
        }
      }
      function cased(s, cs) { return cs.textTransform === 'uppercase' ? s.toUpperCase() : s; }

      function text(node, cs, scale) {
        g.font = fontOf(cs, scale); g.fillStyle = cs.color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        var re = /\S+/g, m, value = node.nodeValue;
        while ((m = re.exec(value))) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          var rs = range.getClientRects();
          if (!rs.length) continue;
          if (rs.length === 1) { word(cased(m[0], cs), rect(rs[0]), cs, scale); continue; }
          /* a word broken over two lines: paint it letter by letter and add the hyphen */
          var prev = null;
          for (var i = m.index; i < m.index + m[0].length; i++) {
            range.setStart(node, i); range.setEnd(node, i + 1);
            var c = range.getClientRects()[0];
            if (!c || !c.width) continue;
            var b = rect(c);
            if (prev && b.y > prev.y + prev.h * .6 && cs.hyphens !== 'manual') word('-', { x: prev.x + prev.w, y: prev.y, w: 4, h: prev.h }, cs, scale);
            word(cased(value[i], cs), b, cs, scale);
            prev = b;
          }
        }
      }

      function box(el, cs) {
        var rects = cs.display === 'inline' ? Array.prototype.map.call(el.getClientRects(), rect) : [rect(el.getBoundingClientRect())];
        var radius = parseFloat(cs.borderTopLeftRadius) || 0;
        rects.forEach(function (b) {
          if (!clear(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; round(b, radius); g.fill(); }
          var sides = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) {
            var w = parseFloat(cs['border' + s + 'Width']) || 0;
            var style = cs['border' + s + 'Style'];
            return { w: style === 'none' || clear(cs['border' + s + 'Color']) ? 0 : w, c: cs['border' + s + 'Color'], dot: style === 'dotted' || style === 'dashed' };
          });
          if (sides[0].w && radius && sides.every(function (s) { return s.w === sides[0].w && s.c === sides[0].c; })) {
            g.strokeStyle = sides[0].c; g.lineWidth = sides[0].w;
            round({ x: b.x + sides[0].w / 2, y: b.y + sides[0].w / 2, w: b.w - sides[0].w, h: b.h - sides[0].w }, radius); g.stroke();
            return;
          }
          [[b.x, b.y, b.w, sides[0].w], [b.x + b.w - sides[1].w, b.y, sides[1].w, b.h],
            [b.x, b.y + b.h - sides[2].w, b.w, sides[2].w], [b.x, b.y, sides[3].w, b.h]].forEach(function (q, i) {
            if (!sides[i].w) return;
            g.fillStyle = sides[i].c;
            if (!sides[i].dot || i % 2) { g.fillRect(q[0], q[1], q[2], q[3]); return; }
            for (var x = 0; x < q[2]; x += sides[i].w * 3) g.fillRect(q[0] + x, q[1], sides[i].w, q[3]);
          });
        });
      }

      function marker(li, cs) {
        if (cs.display !== 'list-item' || cs.listStyleType === 'none') return;
        var first = li.getClientRects()[0];
        if (!first) return;
        var ms = getComputedStyle(li, '::marker');
        var size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || size * 1.5;
        var x = first.left - o.left, y = first.top - o.top + lh / 2;
        g.fillStyle = ms.color || cs.color;
        if (li.parentNode.tagName === 'OL') {
          var n = parseInt(li.parentNode.getAttribute('start') || '1', 10);
          for (var p = li.previousElementSibling; p; p = p.previousElementSibling) n++;
          g.font = '600 ' + size + 'px ' + cs.fontFamily; g.textAlign = 'right'; g.textBaseline = 'middle';
          g.fillText(n + '.', x - size * .4, y);
          g.textAlign = 'left';
        } else {
          g.beginPath(); g.arc(x - size * .75, y, size * .17, 0, Math.PI * 2);
          if (cs.listStyleType === 'circle') { g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke(); } else g.fill();
        }
      }

      function walk(el, scale) {
        var cs = getComputedStyle(el);
        if (cs.display === 'none') return;
        var shown = cs.visibility !== 'hidden' && cs.opacity !== '0';
        if (el !== root && cs.transform !== 'none') {
          var mx = new DOMMatrixReadOnly(cs.transform);
          scale *= Math.hypot(mx.a, mx.b) || 1;
        }
        var tag = el.tagName.toLowerCase(), b = rect(el.getBoundingClientRect());
        if (el.classList.contains('katex-mathml')) return;
        if (tag === 'svg' || tag === 'img') {
          var rec = picture(el);
          if (shown) box(el, cs);                              // the paper behind a diagram
          if (shown && rec.ok && b.w && b.h) {
            var pad = function (s) { return (parseFloat(cs['padding' + s]) || 0) + (parseFloat(cs['border' + s + 'Width']) || 0); };
            var x = b.x + pad('Left'), y = b.y + pad('Top'), w = b.w - pad('Left') - pad('Right'), h = b.h - pad('Top') - pad('Bottom');
            if (tag === 'img' && cs.objectFit === 'cover') {
              var s = Math.max(w / rec.img.naturalWidth, h / rec.img.naturalHeight);
              var sw = w / s, sh = h / s;
              g.drawImage(rec.img, (rec.img.naturalWidth - sw) / 2, (rec.img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
            } else if (tag === 'svg' && el.closest('.katex')) {
              var vb = el.viewBox.baseVal;                 // KaTeX stretches these far past their box
              if (vb && vb.width) g.drawImage(rec.img, x, y, w, h);
            } else g.drawImage(rec.img, x, y, w, h);
          }
          return;
        }
        if (tag === 'input') {
          if (!/radio|checkbox/.test(el.type)) return;
          var r = Math.min(b.w, b.h) / 2, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          g.lineWidth = 1.5; g.strokeStyle = cs.color; g.fillStyle = cs.color;
          if (el.type === 'radio') { g.beginPath(); g.arc(cx, cy, r - 1, 0, 7); g.stroke(); if (el.checked) { g.beginPath(); g.arc(cx, cy, r * .5, 0, 7); g.fill(); } }
          else { g.strokeRect(cx - r + 1, cy - r + 1, 2 * r - 2, 2 * r - 2); if (el.checked) g.fillRect(cx - r / 2, cy - r / 2, r, r); }
          return;
        }
        g.save();
        if (shown && el !== root) box(el, cs);
        if (el !== root && cs.overflow !== 'visible' && cs.display !== 'inline') { round(b, parseFloat(cs.borderTopLeftRadius) || 0); g.clip(); }
        if (shown) {
          if (tag === 'li') marker(el, cs);
          if (tag === 'pre' && el.dataset.lang) {
            g.font = '600 ' + (parseFloat(cs.fontSize) * .68) + 'px sans-serif'; g.fillStyle = cs.color;
            g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(el.dataset.lang.toUpperCase(), b.x + b.w - 10, b.y + 6); g.textAlign = 'left';
          }
        }
        for (var n = el.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 1) walk(n, scale);
          else if (shown && n.nodeType === 3 && n.nodeValue.trim()) text(n, cs, scale);
        }
        g.restore();
      }

      var rs = getComputedStyle(root);
      g.fillStyle = clear(rs.backgroundColor) ? '#fff' : rs.backgroundColor;
      g.fillRect(0, 0, o.width, o.height);
      walk(root, 1);
      return canvas;
    }

    return { paint: paint, prepare: prepare };
  }

  /* ═══════════════ the leaves ═══════════════
     A "view" is what lies open: one page, or two facing pages. A leaf goes from
     view `from` (p = 0) to view `dest` (p = 1). Leaves in the air are kept in
     order; only the newest may be on its way back.

     options: stage            element to draw over (position: relative)
              count()          number of views
              spread()         two facing pages?
              face(view, side) { tex key, x, y, w, h } of the page on 'left' or 'right',
                               in stage pixels, or null; paint(key) gives its canvas
              paint(key)
              onStart()        the drawing is about to cover the page
              onView(view)     where the book is heading has changed
              onRest(view)     all leaves have landed                                */
  function VtxTurn(opt) {
    var stage = opt.stage;
    var canvas = document.createElement('canvas');
    canvas.className = 'bk-gl'; canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    var leaves = [], held = null, rest = 0, raf = 0, last = 0, lost = false, textures = {}, loc = {}, vbo, ibo, watchdog = 0;

    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function setup() {
      var prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, [
        'attribute vec3 p, q; attribute vec2 uv; uniform vec2 view, centre; uniform float eye;',
        'varying vec2 v; varying vec3 n, at;',
        'void main() {',
        '  float w = (eye - p.z) / eye;',
        '  vec2 s = centre + (p.xy - centre) / w;',
        '  v = uv; n = q; at = p;',
        '  gl_Position = vec4((s.x / view.x * 2.0 - 1.0) * w, (1.0 - s.y / view.y * 2.0) * w, -p.z / 4000.0 * w, w);',
        '}'].join('\n')));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, [
        'precision mediump float;',
        'uniform sampler2D front, back; uniform int mode; uniform float blank;',
        'uniform vec4 box, cloth; uniform vec2 thrown, edge; uniform float spine, width;',
        'varying vec2 v; varying vec3 n, at;',
        'void main() {',
        '  if (mode == 2) {',                                       /* soft shadow on the desk */
        '    vec2 d = abs(at.xy - box.xy) - box.zw;',
        '    float far = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);',
        '    float a = .10 * (1.0 - smoothstep(-6.0, 22.0, far));',
        '    gl_FragColor = vec4(0.0, 0.0, 0.0, a); return;',
        '  }',
        '  vec3 N = normalize(n);',
        '  bool under = N.z < 0.0;',                                /* the other side of the leaf */
        '  vec3 c = texture2D(front, v).rgb;',
        '  if (under) {',
        '    N = -N;',
        '    if (blank > 0.5) c = mix(texture2D(front, vec2(.04, .02)).rgb, c, .09) * .97;',
        '    else c = texture2D(back, vec2(1.0 - v.x, v.y)).rgb;',
        '    if (cloth.a > 0.5 && (v.x > 1.0 - edge.x || v.y < edge.y || v.y > 1.0 - edge.y)) c = cloth.rgb;',   /* inside the front board */
        '  }',
        '  vec3 L = normalize(vec3(-.35, -.45, .82));',
        '  float light = clamp(1.0 + (dot(N, L) - L.z) * .55, .58, 1.08);',
        '  if (mode == 0) {',                                       /* a resting page: shadow of the leaf above it */
        '    float u = abs(at.x - spine) / width;',
        '    if (thrown.x >= 0.0) c *= 1.0 - thrown.y * (1.0 - smoothstep(thrown.x - .08, thrown.x + .2, u));',
        '  }',
        '  gl_FragColor = vec4(c * light, 1.0);',
        '}'].join('\n')));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      ['p', 'q', 'uv'].forEach(function (a) { loc[a] = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(loc[a]); });
      ['view', 'centre', 'eye', 'front', 'back', 'mode', 'blank', 'box', 'cloth', 'edge', 'thrown', 'spine', 'width'].forEach(function (u) { loc[u] = gl.getUniformLocation(prog, u); });
      gl.uniform1i(loc.front, 0); gl.uniform1i(loc.back, 1);
      vbo = gl.createBuffer(); ibo = gl.createBuffer();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthFunc(gl.LEQUAL);
    }
    if (gl) {
      try { setup(); stage.appendChild(canvas); } catch (e) { console.warn('Page effect unavailable:', e); gl = null; }
      canvas.addEventListener('webglcontextlost', function () { lost = true; flush(); });
    }

    /* ── textures ── */
    function upload(key, art) {
      if (!gl || lost) return;
      drop(key);
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
        .forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      textures[key] = t;
    }
    function texture(key) {
      if (!textures[key]) upload(key, opt.paint(key));
      return textures[key];
    }
    function drop(key) { if (textures[key]) { gl.deleteTexture(textures[key]); delete textures[key]; } }
    function forget() { if (gl) Object.keys(textures).forEach(drop); }
    function keepOnly(keys) { Object.keys(textures).forEach(function (k) { if (keys.indexOf(+k) < 0) drop(k); }); }

    /* ── drawing ── */
    function mesh(cols, rows, point) {
      var P = [], data = new Float32Array((cols + 1) * (rows + 1) * 8), idx = [], i, j, W = cols + 1;
      for (j = 0; j <= rows; j++) for (i = 0; i <= cols; i++) P.push(point(i, j));
      for (j = 0; j <= rows; j++) for (i = 0; i <= cols; i++) {
        var k = j * W + i;
        var l = P[i ? k - 1 : k], r = P[i < cols ? k + 1 : k], t = P[j ? k - W : k], b = P[j < rows ? k + W : k];
        var ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = b[0] - t[0], by = b[1] - t[1], bz = b[2] - t[2];
        var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        var d = Math.hypot(nx, ny, nz) || 1;
        data.set([P[k][0], P[k][1], P[k][2], nx / d, ny / d, nz / d, i / cols, j / rows], k * 8);
        if (i < cols && j < rows) idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(loc.q, 3, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 32, 24);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    function flat(x, y, w, h, z) { mesh(1, 1, function (i, j) { return [x + i * w, y + j * h, z]; }); }
    function bind(front, back) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, back);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, front);
    }
    var ease = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); };

    /* the shape of a leaf in the air */
    function geometry(leaf) {
      /* With two pages a leaf swings right over the fold. With one page on screen there is
         nothing left of the spine, so it swings up into the binding and stays hinged there. */
      var reach = opt.spread() ? Math.PI : Math.PI / 2;
      var COLS = 36, ROWS = 10, theta = leaf.p * reach;
      var a = opt.face(leaf.from, 'right'), b = opt.face(leaf.dest, opt.spread() ? 'right' : 'left') || opt.face(leaf.dest, 'right');
      if (!a) return null;
      /* a cover that lies centred when shut slides to the spine as it opens */
      var x0 = a.x + opt.slide(leaf.from, leaf.dest) * leaf.p;
      var pts = [];
      for (var j = 0; j <= ROWS; j++) {
        var v = j / ROWS, row = [], lag = leaf.lag * (1 - .75 * (v - .5));   // the lower corner leads
        var x = 0, z = 0;
        for (var i = 0; i <= COLS; i++) {
          row.push([x0 + x * a.w, a.y + v * a.h, z * a.w * .72 + 1 + leaf.lift]);
          var um = (i + .5) / COLS;
          var ang = Math.max(0, Math.min(reach, theta - lag * um * um * 1.7 + lag * .34));
          var eased = theta + (ang - theta) * ease(Math.min(leaf.p, 1 - leaf.p) * 9);
          x += Math.cos(eased) / COLS; z += Math.sin(eased) / COLS;
        }
        pts.push(row);
      }
      return { COLS: COLS, ROWS: ROWS, pts: pts, face: a, dest: b, spine: x0 };
    }

    function size() {
      var w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(loc.view, w, h); gl.uniform2f(loc.centre, w / 2, h / 2);
    }

    function draw() {
      if (!leaves.length) return;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var flying = leaves.map(geometry).map(function (m, i) { return { m: m, leaf: leaves[i] }; }).filter(function (f) { return f.m; });
      if (!flying.length) return;
      var spread = opt.spread();
      var first = leaves[0], top = leaves[leaves.length - 1];
      var right = opt.face(top.dest, 'right'), left = spread ? opt.face(first.from, 'left') : null;
      var f0 = flying[0].m;
      /* seen from straight in front of the hinge, so the hinge never drifts off the spine */
      gl.uniform1f(loc.eye, Math.max(2400, f0.face.w * 9, f0.face.h * 8));
      gl.uniform2f(loc.centre, f0.spine, stage.clientHeight / 2);
      if (opt.onFrame) opt.onFrame(leaves[0].from, leaves[0].dest, leaves[0].p);

      /* shadows the leaves throw onto the pages beneath */
      var sr = -1, sl = -1, kr = 0, kl = 0;
      flying.forEach(function (f) {
        var tip = (f.m.pts[f.m.ROWS >> 1][f.m.COLS][0] - f.m.spine) / f.m.face.w, s = .32 * Math.sin(f.leaf.p * Math.PI);
        if (tip > -.25 && s > kr) { kr = s; sr = Math.max(0, tip); }
        if (tip < .25 && s > kl) { kl = s; sl = Math.max(0, -tip); }
      });

      var slide = leaves.length === 1 ? opt.slide(first.from, first.dest) : 0;
      var pages = [];
      if (right) pages.push({ f: right, x: right.x - slide * (1 - first.p), cast: sr, k: kr });
      if (left) pages.push({ f: left, x: left.x + slide * first.p, cast: sl, k: kl });

      gl.disable(gl.DEPTH_TEST);
      gl.uniform1i(loc.mode, 2);
      pages.forEach(function (p) {
        gl.uniform4f(loc.box, p.x + p.f.w / 2, p.f.y + p.f.h / 2 + 8, p.f.w / 2, p.f.h / 2);
        flat(p.x - 30, p.f.y - 30, p.f.w + 60, p.f.h + 70, 0);
      });
      gl.uniform1i(loc.mode, 0); gl.uniform1f(loc.blank, 0);
      pages.forEach(function (p) {
        var t = texture(p.f.key); bind(t, t);
        gl.uniform1f(loc.spine, f0.spine); gl.uniform1f(loc.width, p.f.w);
        gl.uniform2f(loc.thrown, p.cast, p.k);
        flat(p.x, p.f.y, p.f.w, p.f.h, 0);
      });

      gl.enable(gl.DEPTH_TEST);
      gl.uniform1i(loc.mode, 1); gl.uniform2f(loc.thrown, -1, 0);
      flying.forEach(function (f) {
        var front = texture(f.m.face.key);
        var other = spread ? opt.face(f.leaf.dest, 'left') : null;
        bind(front, other ? texture(other.key) : front);
        gl.uniform1f(loc.blank, other ? 0 : 1);
        var board = f.leaf.from === 0 && spread && opt.board ? opt.board() : null;
        gl.uniform4f(loc.cloth, board ? board[0] : 0, board ? board[1] : 0, board ? board[2] : 0, board ? 1 : 0);
        gl.uniform2f(loc.edge, 14 / f.m.face.w, 8 / f.m.face.h);
        mesh(f.m.COLS, f.m.ROWS, function (i, j) { return f.m.pts[j][i]; });
      });
    }

    /* ── motion ── */
    function newest() { return leaves[leaves.length - 1]; }
    function heading() {
      for (var i = leaves.length - 1; i >= 0; i--) if (leaves[i].to === 1) return leaves[i].dest;
      return leaves.length ? leaves[0].from : rest;
    }
    function add(dest) {
      var from = leaves.length ? newest().dest : rest;
      if (leaves.length >= 3 || dest === null && from + 1 >= opt.count()) return null;
      var leaf = { from: from, dest: dest === null ? from + 1 : dest, p: 0, v: 0, lag: 0, to: 1, k: 13, d: 6.6, lift: 0 };
      leaves.push(leaf); return leaf;
    }
    function takeBack() {
      if (leaves.length || rest < 1) return null;
      var leaf = { from: rest - 1, dest: rest, p: 1, v: 0, lag: 0, to: 0, k: 22, d: 9, lift: 0 };
      rest -= 1;
      leaves.push(leaf); return leaf;
    }
    /* the leaf a touch or key acts on: forward (+1) or back (-1) */
    function leafFor(dir, dest) {
      var lastLeaf = newest();
      if (dir > 0) {
        if (lastLeaf && lastLeaf.to === 0) { lastLeaf.to = 1; return lastLeaf; }
        return add(dest === undefined ? null : dest);
      }
      if (lastLeaf) { lastLeaf.to = 0; return lastLeaf; }
      return takeBack();
    }
    function show() {
      if (canvas.classList.contains('is-on')) return;
      size(); draw();
      canvas.classList.add('is-on');
      opt.onStart();
    }
    function hide() { canvas.classList.remove('is-on'); }
    function land() {
      while (leaves.length && leaves[0].to === 1 && leaves[0].p > .994 && (!held || held.leaf !== leaves[0])) {
        rest = leaves.shift().dest;
      }
      var lastLeaf = newest();
      while (lastLeaf && lastLeaf.to === 0 && lastLeaf.p < .006 && (!held || held.leaf !== lastLeaf)) {
        rest = lastLeaf.from; leaves.pop(); lastLeaf = newest();
      }
      if (!leaves.length) done();
    }
    function done() {
      cancelAnimationFrame(raf); raf = 0; clearTimeout(watchdog);
      opt.onRest(rest);
      hide();
    }
    function step(dt) {
      for (var n = 0; n < leaves.length; n++) {
        var leaf = leaves[n], before = leaf.p;
        if (!held || held.leaf !== leaf) {
          leaf.v += ((leaf.to - leaf.p) * leaf.k - leaf.v * leaf.d) * dt;
          leaf.p += leaf.v * dt;
          /* the last few degrees are quick, so the page can be read and touched again */
          if (Math.abs(leaf.to - leaf.p) < .05) leaf.p += (leaf.to - leaf.p) * Math.min(1, dt * 12);
        } else {
          leaf.p += (held.p - leaf.p) * Math.min(1, dt * 24);
          leaf.v = (leaf.p - before) / dt;
        }
        if (n) leaf.p = Math.min(leaf.p, leaves[n - 1].p);              // leaves cannot pass each other
        leaf.p = Math.max(0, Math.min(1, leaf.p));
        leaf.lift = (leaves.length - n) * (leaf.p < .5 ? 1.5 : 0) + (leaf.p >= .5 ? n * 1.5 : 0);
        var want = Math.sin(leaf.p * Math.PI) * Math.max(-1.25, Math.min(1.25, .5 + leaf.v * .5));
        leaf.lag += (want - leaf.lag) * Math.min(1, dt * 9);
      }
    }
    function tick(now) {
      raf = 0;
      if (!leaves.length) return;
      var total = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
      for (var t = total; t > 0; t -= 1 / 90) step(Math.min(t, 1 / 90));
      draw(); land();
      if (leaves.length) run();
    }
    function run() {
      if (!raf) raf = requestAnimationFrame(tick);
      clearTimeout(watchdog);                                            // a hidden tab draws no frames
      if (!held) watchdog = setTimeout(flush, 1500);
    }
    function start() { if (!raf) last = performance.now(); run(); }
    /* everything lands at once */
    function flush() {
      if (!leaves.length) return;
      held = null;
      rest = heading(); leaves = [];
      done();
    }

    return {
      ready: function () { return !!gl && !lost; },
      moving: function () { return leaves.length > 0; },
      holding: function () { return !!held; },
      view: heading,
      set: function (v) { held = null; leaves = []; cancelAnimationFrame(raf); raf = 0; clearTimeout(watchdog); rest = v; hide(); },
      has: function (key) { return !!textures[key]; },
      upload: upload, keepOnly: keepOnly, forget: forget, drop: drop, flush: flush,
      /* a key, button or tap turns a whole leaf */
      turn: function (dir, dest) {
        if (held) return false;
        var leaf = leafFor(dir, dest);
        if (!leaf) return false;
        leaf.k = 30; leaf.d = 10;
        show(); start(); opt.onView(heading());
        return true;
      },
      /* a finger or the mouse takes hold of a leaf; progress() says where it is pulled to */
      grab: function (dir, dest) {
        if (held) return null;
        var leaf = leafFor(dir, dest);
        if (!leaf) return null;
        held = { leaf: leaf, p: leaf.p, was: dir > 0 ? 0 : 1 };
        show(); start();
        return {
          pull: function (p) { if (held) { held.p = Math.max(0, Math.min(1, p)); run(); } },
          release: function (flick, cancelled) {                       // flick: +1 onwards, -1 back, 0 none
            if (!held) return;
            var l = held.leaf;
            var to = cancelled ? held.was : flick > 0 ? 1 : flick < 0 ? 0 : held.p > (held.was ? .65 : .35) ? 1 : 0;
            if (l !== newest()) to = 1;
            l.to = to; l.k = 26; l.d = 9.4;
            l.v = Math.max(-4, Math.min(4, l.v + (flick || 0) * 1.2));
            held = null;
            start(); opt.onView(heading());
          }
        };
      },
      destroy: function () {
        cancelAnimationFrame(raf); clearTimeout(watchdog); leaves = []; held = null;
        if (gl) { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
        if (canvas.parentNode) canvas.remove();
      }
    };
  }

  window.VtxPaper = { painter: painter };
  window.VtxTurn = VtxTurn;
}());
