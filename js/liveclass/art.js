/* ============================================================
   js/liveclass/art.js  -  Live Class drawing kit
   ============================================================
   Everything you see in a Live Class video is drawn by this file
   and the lesson files, on a 1280 x 720 canvas. No images and no
   video files are used, so lessons are tiny and stay sharp on
   any screen.

   Public object: window.LiveClassArt
   ============================================================ */

(function () {
  'use strict';

  const W = 1280, H = 720;
  const FONT = "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const INK = '#22223b';

  /* ── Timing helpers ─────────────────────────────── */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp  = (a, b, k) => a + (b - a) * k;
  const easeOut   = k => 1 - Math.pow(1 - clamp(k), 3);
  const easeInOut = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const backOut   = k => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  /* Repeatable "random" number for particle positions */
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ── Basic shapes ───────────────────────────────── */
  function paint(c, fill, stroke, lw) {
    if (fill)   { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 4; c.lineJoin = 'round'; c.stroke(); }
  }

  function rr(c, x, y, w, h, r, fill, stroke, lw) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    paint(c, fill, stroke, lw);
  }

  function circle(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); paint(c, fill, stroke, lw);
  }

  function ellipse(c, x, y, rx, ry, fill, stroke, lw, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, Math.PI * 2); paint(c, fill, stroke, lw);
  }

  function poly(c, pts, fill, stroke, lw, open) {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    if (!open) c.closePath();
    paint(c, fill, stroke, lw);
  }

  function line(c, x1, y1, x2, y2, color, lw) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = color; c.lineWidth = lw || 4; c.lineCap = 'round'; c.stroke();
  }

  /* Arrow that "draws itself" as k goes from 0 to 1 */
  function arrow(c, x1, y1, x2, y2, color, lw, k) {
    k = k == null ? 1 : clamp(k);
    if (k <= 0) return;
    const ex = lerp(x1, x2, easeOut(k)), ey = lerp(y1, y2, easeOut(k));
    const a = Math.atan2(y2 - y1, x2 - x1), head = (lw || 8) * 2.4;
    line(c, x1, y1, ex - Math.cos(a) * head * .6, ey - Math.sin(a) * head * .6, color, lw || 8);
    poly(c, [[ex, ey],
      [ex - Math.cos(a - .5) * head, ey - Math.sin(a - .5) * head],
      [ex - Math.cos(a + .5) * head, ey - Math.sin(a + .5) * head]], color);
  }

  /* ── Text ───────────────────────────────────────── */
  function font(c, size, weight) { c.font = `${weight || 700} ${size}px ${FONT}`; }

  function wrap(c, str, maxW) {
    const out = [];
    String(str).split('\n').forEach(part => {
      let row = '';
      part.split(' ').forEach(word => {
        const t = row ? row + ' ' + word : word;
        if (maxW && row && c.measureText(t).width > maxW) { out.push(row); row = word; }
        else row = t;
      });
      out.push(row);
    });
    return out;
  }

  /* y is the vertical MIDDLE of the whole text block */
  function text(c, str, x, y, o) {
    o = o || {};
    const size = o.size || 44;
    font(c, size, o.weight || 700);
    c.textAlign = o.align || 'center';
    c.textBaseline = 'middle';
    const rows = wrap(c, str, o.maxW);
    const lh = size * (o.lh || 1.25);
    const top = y - (rows.length - 1) * lh / 2;
    rows.forEach((r, i) => {
      if (o.outline) { c.strokeStyle = o.outline; c.lineWidth = o.outlineW || size * .18; c.lineJoin = 'round'; c.strokeText(r, x, top + i * lh); }
      c.fillStyle = o.color || INK;
      c.fillText(r, x, top + i * lh);
    });
    return rows.length;
  }

  /* Draw something "popping" into place. k: 0 hidden, 1 fully there */
  function pop(c, x, y, k, fn) {
    if (k <= 0) return;
    c.save();
    c.translate(x, y);
    const s = backOut(k);
    c.scale(s, s);
    c.globalAlpha *= clamp(k * 2.5);
    fn();
    c.restore();
  }

  function fade(c, a, fn) {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= clamp(a); fn(); c.restore();
  }

  /* A rounded label card, centred on x,y */
  function card(c, x, y, str, k, o) {
    o = o || {};
    const size = o.size || 40;
    pop(c, x, y, k, () => {
      font(c, size, 800);
      const rows = wrap(c, str, o.maxW || 560);
      const w = o.w || Math.max.apply(null, rows.map(r => c.measureText(r).width)) + size * 1.3;
      const h = rows.length * size * 1.25 + size * .7;
      rr(c, -w / 2 + 6, -h / 2 + 8, w, h, 22, 'rgba(20,20,50,.22)');
      rr(c, -w / 2, -h / 2, w, h, 22, o.bg || '#fff', o.border || INK, 5);
      text(c, str, 0, 2, { size, weight: 800, color: o.color || INK, maxW: o.maxW || 560 });
    });
  }

  function speechMark(c, x, y, str, k, color) {
    pop(c, x, y, k, () => {
      circle(c, 0, 0, 44, color || '#ffd166', INK, 5);
      text(c, str, 0, 3, { size: 52, weight: 800 });
    });
  }

  /* ══════════════════════════════════════════════════
     CARTOON PEOPLE
  ══════════════════════════════════════════════════ */

  const LOOKS = {
    t: { name: 'Master Timothy', skin: '#8d5a3b', shirt: '#2a9d8f', trim: '#e9f5f3', legs: '#264653', shoes: '#1b1b2f', hair: '#1f1a17', style: 'teacher', adult: true },
    a: { name: 'Ada',            skin: '#a86b47', shirt: '#f4a261', trim: '#fff3e8', legs: '#6d597a', shoes: '#3d2b56', hair: '#1f1a17', style: 'puffs' },
    b: { name: 'Tobi',           skin: '#7a4a2e', shirt: '#4d96ff', trim: '#eaf2ff', legs: '#33415c', shoes: '#22223b', hair: '#191412', style: 'short' },
  };

  /* Arm angles in degrees: 0 = hanging down, 90 = straight out, 180 = straight up.
     Negative values reach across the body. [upper, lower] for left then right. */
  const POSES = {
    idle:    { l: [14, 8],    r: [14, 8] },
    explain: { l: [20, 30],   r: [42, 112] },
    explain2:{ l: [45, 105],  r: [25, 60] },
    point:   { l: [14, 8],    r: [88, 96] },
    pointL:  { l: [88, 96],   r: [14, 8] },
    pointUp: { l: [14, 8],    r: [135, 168] },
    wave:    { l: [14, 8],    r: [125, 165] },
    think:   { l: [20, -60],  r: [38, 214] },
    cheer:   { l: [138, 165], r: [138, 165] },
    shrug:   { l: [42, 112],  r: [42, 112] },
    hips:    { l: [52, -42],  r: [52, -42] },
    push:    { l: [-52, -82], r: [82, 92] },
    open:    { l: [62, 82],   r: [62, 82] },
  };

  function mixPose(a, b, k) {
    const A = POSES[a] || POSES.idle, B = POSES[b] || POSES.idle;
    k = easeInOut(k);
    return {
      l: [lerp(A.l[0], B.l[0], k), lerp(A.l[1], B.l[1], k)],
      r: [lerp(A.r[0], B.r[0], k), lerp(A.r[1], B.r[1], k)],
    };
  }

  function limb(c, pts, width, color) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.strokeStyle = INK; c.lineWidth = width + 9; c.stroke();
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }

  /*  o = { who, x, y (feet), s (size), pose, mouth 0..1, face, t (seconds),
            walk (true while walking), look (-1 left .. 1 right), bob }  */
  function person(c, o) {
    const L = LOOKS[o.who] || LOOKS.t;
    const t = o.t || 0;
    const seed = o.who === 't' ? 0 : o.who === 'a' ? 1.7 : 3.1;
    const s = (o.s || 1) * (L.adult ? 1.12 : .94);
    const face = o.face || 'happy';
    const look = clamp(o.look || 0, -1, 1);
    const breathe = Math.sin(t * 2.2 + seed) * 2;
    const walk = o.walk ? Math.sin(t * 9) : 0;
    const jump = o.pose && o.pose.jump ? Math.abs(Math.sin(t * 6 + seed)) * 26 : 0;
    const pose = o.pose || POSES.idle;

    c.save();
    c.translate(o.x, o.y);
    c.scale(s, s);

    ellipse(c, 0, 2, 62 - jump * .5, 11, 'rgba(20,20,40,.18)');
    c.translate(0, -jump - (o.walk ? Math.abs(walk) * 6 : 0));

    /* legs and shoes */
    [-1, 1].forEach(side => {
      const sw = walk * side * 16;
      limb(c, [[side * 17, -74], [side * 18 + sw, -16 - Math.max(0, walk * side) * 10]], 21, L.legs);
      ellipse(c, side * 22 + sw, -9 - Math.max(0, walk * side) * 10, 21, 11, L.shoes, INK, 4);
    });

    /* body */
    const top = -152 + breathe;
    c.beginPath();
    c.moveTo(-34, top + 6);
    c.quadraticCurveTo(0, top - 10, 34, top + 6);
    c.lineTo(41, -68);
    c.quadraticCurveTo(0, -56, -41, -68);
    c.closePath();
    paint(c, L.shirt, INK, 5);
    if (L.style === 'teacher') {
      poly(c, [[-14, top], [0, top + 22], [14, top]], L.trim, INK, 3);
      poly(c, [[-5, top + 22], [5, top + 22], [9, top + 58], [0, top + 70], [-9, top + 58]], '#e76f51', INK, 3);
    } else {
      poly(c, [[-13, top], [0, top + 17], [13, top]], L.trim, INK, 3);
      circle(c, 17, top + 34, 7, L.trim, INK, 3);
    }

    /* arms */
    [['l', -1], ['r', 1]].forEach(([k, side]) => {
      let up = pose[k][0], fo = pose[k][1];
      if (o.wave && k === 'r') fo += Math.sin(t * 11) * 24;
      up += Math.sin(t * 1.7 + seed + side) * 2.5;
      const sx = side * 32, sy = top + 16;
      const a1 = up * Math.PI / 180, a2 = fo * Math.PI / 180;
      const ex = sx + side * Math.sin(a1) * 39, ey = sy + Math.cos(a1) * 39;
      const hx = ex + side * Math.sin(a2) * 37, hy = ey + Math.cos(a2) * 37;
      limb(c, [[sx, sy], [ex, ey]], 19, L.shirt);
      limb(c, [[ex, ey], [hx, hy]], 15, L.skin);
      circle(c, hx, hy, 11.5, L.skin, INK, 4);
    });

    /* head */
    c.translate(look * 3, top - 48);
    c.rotate(Math.sin(t * 1.3 + seed) * .025 + (face === 'think' ? -.09 : 0));

    if (L.style === 'puffs') {
      [-1, 1].forEach(side => {
        circle(c, side * 50, -34, 27, L.hair, INK, 4);
        circle(c, side * 36, -28, 8, '#ef476f', INK, 3);
      });
    }
    circle(c, -52, 6, 12, L.skin, INK, 4);
    circle(c, 52, 6, 12, L.skin, INK, 4);
    ellipse(c, 0, 0, 52, 55, L.skin, INK, 5);

    /* hair */
    c.beginPath();
    if (L.style === 'puffs') {
      c.moveTo(-52, -4);
      c.bezierCurveTo(-62, -74, 62, -74, 52, -4);
      c.bezierCurveTo(36, -40, 10, -34, 0, -44);
      c.bezierCurveTo(-10, -34, -36, -40, -52, -4);
    } else if (L.style === 'short') {
      c.moveTo(-52, -8);
      c.bezierCurveTo(-60, -76, 60, -76, 52, -8);
      c.bezierCurveTo(40, -36, -40, -36, -52, -8);
    } else {
      c.moveTo(-52, -6);
      c.bezierCurveTo(-58, -70, 58, -70, 52, -6);
      c.bezierCurveTo(44, -30, 34, -38, 22, -38);
      c.lineTo(-22, -38);
      c.bezierCurveTo(-34, -38, -44, -30, -52, -6);
    }
    c.closePath();
    paint(c, L.hair, INK, 4);

    /* eyes */
    const blink = ((t + seed * 1.9) % 3.7) < .13;
    const wide = face === 'wow' ? 1.2 : 1;
    [-1, 1].forEach(side => {
      const ex = side * 19 + look * 3, ey = -4;
      if (blink || face === 'joy') {
        c.beginPath();
        c.arc(ex, ey + (face === 'joy' ? 4 : 0), 9, face === 'joy' ? Math.PI : 0, face === 'joy' ? Math.PI * 2 : Math.PI);
        c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.stroke();
      } else {
        ellipse(c, ex, ey, 11 * wide, 13 * wide, '#fff', INK, 3);
        const up = face === 'think' ? -5 : 1;
        circle(c, ex + look * 4, ey + up, 6, INK);
        circle(c, ex + look * 4 + 2, ey + up - 2, 2.2, '#fff');
      }
      /* eyebrows */
      const lift = face === 'wow' ? -9 : face === 'think' ? (side > 0 ? -8 : 0) : face === 'sad' ? (side * 0) : 0;
      const tilt = face === 'sad' ? -side * 5 : face === 'think' ? side * -2 : 0;
      line(c, ex - 10, -26 + lift - tilt, ex + 10, -26 + lift + tilt, L.hair, 5);
    });

    if (L.style === 'teacher') {
      [-1, 1].forEach(side => circle(c, side * 19 + look * 3, -4, 17, null, '#3a3a55', 3.5));
      line(c, -3 + look * 3, -6, 3 + look * 3, -6, '#3a3a55', 3.5);
    }

    /* nose, cheeks */
    c.beginPath(); c.arc(look * 6, 12, 6, .15 * Math.PI, .85 * Math.PI);
    c.strokeStyle = 'rgba(40,20,10,.55)'; c.lineWidth = 3.5; c.stroke();
    ellipse(c, -33, 17, 9, 6, 'rgba(239,71,111,.28)');
    ellipse(c, 33, 17, 9, 6, 'rgba(239,71,111,.28)');

    if (L.style === 'teacher') {                 /* neat short beard line */
      c.beginPath(); c.arc(0, 6, 46, .2 * Math.PI, .8 * Math.PI);
      c.strokeStyle = 'rgba(31,26,23,.6)'; c.lineWidth = 7; c.stroke();
    }

    /* mouth: opens and closes while the character is talking */
    const m = clamp(o.mouth || 0);
    const mx = look * 4, my = 29;
    if (m > .08) {
      ellipse(c, mx, my + m * 3, 11 + m * 4, 3 + m * 13, '#5a1e2b', INK, 3.5);
      if (m > .45) ellipse(c, mx, my + m * 11, 7, 4.5, '#ef6f7c');
    } else if (face === 'wow') {
      ellipse(c, mx, my + 2, 9, 11, '#5a1e2b', INK, 3.5);
    } else if (face === 'think') {
      line(c, mx - 10, my + 2, mx + 9, my - 2, INK, 4);
    } else if (face === 'sad') {
      c.beginPath(); c.arc(mx, my + 14, 14, 1.2 * Math.PI, 1.8 * Math.PI);
      c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    } else if (face === 'joy') {
      c.beginPath(); c.moveTo(mx - 18, my - 5); c.quadraticCurveTo(mx, my + 26, mx + 18, my - 5); c.closePath();
      paint(c, '#5a1e2b', INK, 3.5);
    } else {
      c.beginPath(); c.arc(mx, my - 9, 17, .22 * Math.PI, .78 * Math.PI);
      c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
    }

    c.restore();
  }

  /* ══════════════════════════════════════════════════
     BACKGROUNDS
  ══════════════════════════════════════════════════ */

  function fill(c, top, bottom) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  function cloud(c, x, y, s, color) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = color || '#fff';
    c.beginPath();
    c.arc(-45, 10, 30, 0, 7); c.arc(-10, -8, 42, 0, 7); c.arc(34, 2, 34, 0, 7); c.arc(60, 16, 22, 0, 7);
    c.rect(-45, 10, 105, 30);
    c.fill();
    c.restore();
  }

  function sun(c, x, y, r, t, faceOn) {
    c.save(); c.translate(x, y);
    c.save(); c.rotate(t * .25);
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      const len = r * (1.5 + .12 * Math.sin(t * 3 + i * 2));
      line(c, 0, r * 1.18, 0, len, '#ffb703', r * .13);
    }
    c.restore();
    circle(c, 0, 0, r, '#ffd60a', '#fb8500', r * .09);
    if (faceOn) {
      circle(c, -r * .3, -r * .12, r * .09, INK); circle(c, r * .3, -r * .12, r * .09, INK);
      c.beginPath(); c.arc(0, r * .08, r * .42, .15 * Math.PI, .85 * Math.PI);
      c.strokeStyle = INK; c.lineWidth = r * .09; c.lineCap = 'round'; c.stroke();
    }
    c.restore();
  }

  function hills(c, t) {
    c.fillStyle = '#a7d98b';
    c.beginPath(); c.moveTo(0, 520);
    c.quadraticCurveTo(220, 400, 470, 505); c.quadraticCurveTo(700, 590, 900, 470); c.quadraticCurveTo(1100, 390, 1280, 480);
    c.lineTo(1280, 720); c.lineTo(0, 720); c.fill();
  }

  function garden(c, t) {
    fill(c, '#8ecdf7', '#e3f6ff');
    cloud(c, (t * 12 + 180) % 1500 - 100, 110, 1);
    cloud(c, (t * 8 + 800) % 1500 - 100, 200, .7);
    hills(c, t);
    c.fillStyle = '#74c365'; c.fillRect(0, 590, W, 130);
    for (let i = 0; i < 34; i++) {
      const x = i * 39 + 10, y = 600 + rnd(i) * 100, sw = Math.sin(t * 2 + i) * 4;
      line(c, x, y, x + sw - 6, y - 16, '#4f9a47', 4);
      line(c, x, y, x + sw + 6, y - 19, '#4f9a47', 4);
      if (i % 6 === 2) circle(c, x + sw, y - 22, 8, i % 12 === 2 ? '#ff8fab' : '#fff', INK, 2);
    }
  }

  function classroom(c, t) {
    fill(c, '#ffe8c2', '#ffd9a8');
    /* window */
    rr(c, 40, 80, 230, 220, 14, '#9ad5ff', '#8b5e34', 14);
    cloud(c, 90 + Math.sin(t * .2) * 30, 150, .55);
    line(c, 155, 80, 155, 300, '#8b5e34', 10); line(c, 40, 190, 270, 190, '#8b5e34', 10);
    /* board */
    rr(c, 330, 60, 660, 380, 18, '#1f6f5c', '#8b5e34', 18);
    rr(c, 330, 442, 660, 16, 6, '#8b5e34');
    rr(c, 390, 438, 44, 9, 3, '#fff'); rr(c, 450, 438, 32, 9, 3, '#ffd166');
    /* clock */
    circle(c, 1110, 120, 52, '#fff', INK, 6);
    line(c, 1110, 120, 1110, 88, INK, 6);
    const a = t * .5;
    line(c, 1110, 120, 1110 + Math.sin(a) * 40, 120 - Math.cos(a) * 40, '#e63946', 4);
    /* floor */
    c.fillStyle = '#c98b5a'; c.fillRect(0, 580, W, 140);
    for (let i = 0; i < 12; i++) line(c, i * 120, 580, i * 120 - 70, 720, 'rgba(90,50,20,.25)', 4);
    line(c, 0, 580, W, 580, '#8b5e34', 8);
  }

  function room(c, t, wall, floor) {
    fill(c, wall || '#fdf0d5', wall || '#fdf0d5');
    for (let x = 0; x < W; x += 80) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, 0, 36, 580); }
    c.fillStyle = floor || '#d8a47f'; c.fillRect(0, 580, W, 140);
    line(c, 0, 580, W, 580, '#9c6644', 8);
  }

  function pitch(c, t) {
    fill(c, '#90d5ff', '#e9f8ff');
    cloud(c, (t * 10 + 300) % 1500 - 100, 100, .9);
    rr(c, 0, 330, W, 150, 0, '#e8c39e');
    for (let i = 0; i < 80; i++) {
      circle(c, i * 17 + 4, 372 + (i % 3) * 28 + Math.sin(t * 3 + i) * 2, 9, ['#e63946', '#457b9d', '#ffb703', '#8338ec'][i % 4]);
    }
    rr(c, 0, 450, W, 34, 0, '#1d3557');
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? '#62b357' : '#6cc160';
      c.fillRect(i * 143, 484, 143, 236);
    }
    line(c, 0, 640, W, 640, 'rgba(255,255,255,.8)', 6);
  }

  function road(c, t, speed) {
    fill(c, '#9bd8ff', '#eefaff');
    const off = (t * (speed || 0)) % 260;
    for (let i = -1; i < 7; i++) {
      const x = i * 260 - off, h = 150 + rnd(i + 50) * 0;
      rr(c, x + 30, 470 - h - (i % 2 ? 40 : 0), 160, h + (i % 2 ? 40 : 0), 8, i % 2 ? '#f4a261' : '#e9c46a', INK, 4);
      for (let k = 0; k < 2; k++) {
        rr(c, x + 52 + k * 66, 350, 40, 40, 4, '#bde0fe', INK, 3);
      }
    }
    c.fillStyle = '#59606d'; c.fillRect(0, 470, W, 250);
    const off2 = (t * (speed || 0) * 1.6) % 160;
    for (let i = -1; i < 10; i++) rr(c, i * 160 - off2, 640, 80, 12, 4, '#ffd60a');
  }

  function space(c, t) {
    fill(c, '#0b1026', '#27204d');
    for (let i = 0; i < 110; i++) {
      c.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * 1.4 + i));
      circle(c, rnd(i) * W, rnd(i + 200) * H, rnd(i + 400) * 2.4 + .6, '#fff');
    }
    c.globalAlpha = 1;
  }

  /* A plain deep colour with soft bubbles, for diagrams */
  function studio(c, t, top, bottom) {
    fill(c, top || '#283a6b', bottom || '#16213e');
    for (let i = 0; i < 14; i++) {
      const y = ((rnd(i) * 900 - t * (8 + rnd(i + 9) * 14)) % 900 + 900) % 900 - 90;
      circle(c, rnd(i + 3) * W, y, 14 + rnd(i + 7) * 50, 'rgba(255,255,255,.045)');
    }
  }

  /* ══════════════════════════════════════════════════
     SHARED PROPS
  ══════════════════════════════════════════════════ */

  function leafShape(c, x, y, len, wid, rot, color) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(len * .3, -wid, len * .75, -wid * .8, len, 0);
    c.bezierCurveTo(len * .75, wid * .8, len * .3, wid, 0, 0);
    paint(c, color || '#52b788', '#1b4332', 5);
    line(c, 6, 0, len * .85, 0, '#1b4332', 4);
    for (let i = 1; i <= 3; i++) {
      line(c, len * i * .2, 0, len * i * .2 + len * .14, -wid * .38, 'rgba(27,67,50,.7)', 3);
      line(c, len * i * .2, 0, len * i * .2 + len * .14, wid * .38, 'rgba(27,67,50,.7)', 3);
    }
    c.restore();
  }

  function drop(c, x, y, r, color) {
    c.beginPath();
    c.moveTo(x, y - r * 1.6);
    c.bezierCurveTo(x + r * .5, y - r * .7, x + r, y - r * .3, x + r, y + r * .1);
    c.arc(x, y + r * .1, r, 0, Math.PI);
    c.bezierCurveTo(x - r, y - r * .3, x - r * .5, y - r * .7, x, y - r * 1.6);
    paint(c, color || '#48cae4', '#0277a8', 3);
  }

  function ball(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    circle(c, 0, 0, r, '#fff', INK, 5);
    const pent = (cx, cy, pr) => {
      const p = [];
      for (let i = 0; i < 5; i++) p.push([cx + Math.cos(i * 1.2566 - 1.57) * pr, cy + Math.sin(i * 1.2566 - 1.57) * pr]);
      poly(c, p, INK);
    };
    pent(0, 0, r * .34);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 1.57;
      pent(Math.cos(a) * r * .73, Math.sin(a) * r * .73, r * .17);
    }
    c.restore();
  }

  /* Fraction written properly: top number, bar, bottom number */
  function frac(c, n, d, x, y, size, color) {
    text(c, String(n), x, y - size * .62, { size, weight: 800, color });
    line(c, x - size * .55, y, x + size * .55, y, color || INK, Math.max(4, size * .1));
    text(c, String(d), x, y + size * .66, { size, weight: 800, color });
  }

  /* A round cake cut into "parts" equal slices; "taken" slices are pulled out */
  function pie(c, x, y, r, parts, taken, o) {
    o = o || {};
    if (parts === 1) { circle(c, x, y, r, o.off || '#ffe8b6', '#7f4f24', 6); return; }
    for (let i = 0; i < parts; i++) {
      const a0 = -Math.PI / 2 + i * Math.PI * 2 / parts, a1 = a0 + Math.PI * 2 / parts, mid = (a0 + a1) / 2;
      const on = i < taken;
      const out = on ? (o.lift || 0) : 0;
      const ox = Math.cos(mid) * out, oy = Math.sin(mid) * out;
      c.beginPath(); c.moveTo(x + ox, y + oy);
      c.arc(x + ox, y + oy, r, a0, a1); c.closePath();
      paint(c, on ? (o.on || '#ff9f1c') : (o.off || '#ffe8b6'), '#7f4f24', 6);
      if (parts <= 12) {
        circle(c, x + ox + Math.cos(mid) * r * .62, y + oy + Math.sin(mid) * r * .62, r * .055, on ? '#d62828' : '#e9c46a');
      }
    }
  }

  window.LiveClassArt = {
    W, H, INK, LOOKS, POSES,
    clamp, lerp, easeOut, easeInOut, backOut, rnd,
    rr, circle, ellipse, poly, line, arrow, paint,
    font, text, wrap, pop, fade, card, speechMark, frac, pie,
    person, mixPose,
    fill, cloud, sun, garden, classroom, room, pitch, road, space, studio,
    leafShape, drop, ball,
  };
}());
