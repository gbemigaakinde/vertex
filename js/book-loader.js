/* js/book-loader.js — the opening textbook.
   A hard-backed book drawn with WebGL: the cover swings on its hinge and the leaves
   turn, curl, and can be dragged or tapped. The engine is the one from the Fahmid
   portal page (whose paper lighting follows that project's js/paper.js); the cover
   and pages are Vertex's own. index.html holds the screen; this file draws the book
   and exposes window.VtxBook.close(), which shuts it before the screen fades. */
(function () {
  'use strict';
  const root = document.getElementById('vtx-loader');
  const canvas = document.getElementById('vtxBook');
  const stage = document.getElementById('vtxStage');
  if (!root || !canvas || !stage) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const born = performance.now();
  const MIN_SHOW = still ? 600 : 2600;   // long enough to see the cover open

  /* ── type ── */
  const FACES = [['VtxSerif', 'serif-400', {}], ['VtxSerif', 'serif-700', { weight: '700' }], ['VtxSerif', 'serif-italic', { style: 'italic' }],
    ['VtxSans', 'sans-400', {}], ['VtxSans', 'sans-700', { weight: '700' }]];
  const fontsReady = window.FontFace && document.fonts
    ? Promise.all(FACES.map(([family, file, d]) => new FontFace(family, `url(/fonts/loader/${file}.woff)`, d).load()
      .then(f => { document.fonts.add(f); }).catch(() => {})))
    : Promise.resolve();

  const HH = 0.69;            // half the page height (page width is 1)
  const T = 0.1;              // thickness of the pages
  const TB = 0.026;           // thickness of a cover board
  const OV = 0.036;           // how far the boards overhang the pages
  const DIST = 6.5;           // camera distance

  /* ── printed artwork ── */
  const small = Math.min(screen.width, screen.height) < 700;
  const TW = small ? 512 : 1024, TH = small ? 1024 : 2048;
  const PW = 1000, PH = 1380; // drawing units for one page
  const SERIF = "VtxSerif, Georgia, serif", SANS = "VtxSans, system-ui, sans-serif";
  const INK = '#1c2230', NAVY = '#0f2a4d', BLUE = '#0a55b5', SKY = '#35b4ff', MUTED = '#5c6270';
  const LINE = 'rgba(28,34,48,.28)', TINT = '#eaeef3';

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function sheet(base, fibres) {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    g.scale(TW / PW, TH / PH);
    g.fillStyle = base; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < fibres; i++) {
      g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.14)' : 'rgba(70,60,40,.04)';
      g.fillRect(rnd() * PW, rnd() * PH, 1 + rnd() * 4, 1 + rnd() * 1.4);
    }
    g.textBaseline = 'alphabetic';
    return { c, g };
  }
  function type(g, text, x, y, size, o) {
    o = o || {};
    g.font = `${o.style || ''} ${o.weight || 400} ${size}px ${o.font || SERIF}`;
    g.fillStyle = o.colour || INK; g.textAlign = o.align || 'left';
    g.fillText(text, x, y, o.max || PW);
  }
  const sans = (g, text, x, y, size, o) => type(g, text, x, y, size, Object.assign({ font: SANS }, o));
  const rule = (g, x1, y, x2, colour, w) => { g.fillStyle = colour || LINE; g.fillRect(x1, y, x2 - x1, w || 2); };
  // word-wrapped paragraph; returns the baseline for whatever follows
  function para(g, text, x, y, width, o) {
    o = o || {};
    const size = o.size || 34, step = o.step || Math.round(size * 1.42);
    g.font = `${o.style || ''} ${o.weight || 400} ${size}px ${o.font || SERIF}`;
    g.fillStyle = o.colour || INK; g.textAlign = 'left';
    let line = '';
    text.split(' ').forEach(word => {
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width > width) { g.fillText(line, x, y); y += step; line = word; }
      else line = next;
    });
    g.fillText(line, x, y);
    return y + step;
  }
  const path = (g, pts, close) => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); if (close) g.closePath(); };
  const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
  // a shaded ball, as in a molecular model
  function ball(g, x, y, r, light, mid, dark) {
    const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
    s.addColorStop(0, light); s.addColorStop(.45, mid); s.addColorStop(1, dark);
    disc(g, x, y, r, s);
  }

  /* the Vertex mark, redrawn from vertex.jpeg so it prints sharply */
  function mark(g, x, y, h, a, b) {
    g.save(); g.translate(x, y); g.scale(h / 1440, h / 1440); g.translate(-133, -247);
    g.fillStyle = a;
    g.beginPath(); g.moveTo(133, 480); g.quadraticCurveTo(420, 550, 603, 716); g.quadraticCurveTo(750, 440, 1120, 247);
    g.quadraticCurveTo(830, 450, 611, 1150); g.quadraticCurveTo(520, 750, 133, 480); g.fill();
    path(g, [[345, 444], [507, 324], [765, 324], [603, 444]], true); g.fill();
    disc(g, 575, 485, 119, a);
    g.fillStyle = b;
    g.beginPath(); g.moveTo(639, 1237); g.quadraticCurveTo(820, 650, 1066, 393); g.quadraticCurveTo(1085, 560, 1150, 777);
    g.quadraticCurveTo(870, 1000, 764, 1672); g.quadraticCurveTo(750, 1695, 737, 1672); g.quadraticCurveTo(705, 1420, 639, 1237); g.fill();
    g.restore();
  }

  /* ── cover illustrations ── */
  // double helix running down the fore-edge side
  function helix(g, cx, top, bottom, amp) {
    const turn = 330, pts = phase => { const out = []; for (let y = top; y <= bottom; y += 6) out.push([cx + amp * Math.sin((y - top) / turn * 6.2832 + phase), y]); return out; };
    const bases = [['#ffcf4a', '#ff6f59'], ['#4fd1a5', '#8f7cf6']];
    for (let y = top + 18, i = 0; y < bottom; y += 36, i++) {
      const s = Math.sin((y - top) / turn * 6.2832), a = cx + amp * s, b = cx - amp * s, pair = bases[(i * 7 >> 1) % 2];
      if (Math.abs(a - b) < 20) continue;
      g.lineWidth = 11; g.lineCap = 'butt';
      g.strokeStyle = pair[0]; path(g, [[a, y], [cx, y]]); g.stroke();
      g.strokeStyle = pair[1]; path(g, [[cx, y], [b, y]]); g.stroke();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    [[pts(Math.PI), '#1478d4', '#6ccaff'], [pts(0), '#35b4ff', '#c4ebff']].forEach(([p, body, shine]) => {
      g.strokeStyle = body; g.lineWidth = 30; path(g, p); g.stroke();
      g.strokeStyle = shine; g.lineWidth = 7; path(g, p); g.stroke();
    });
  }
  // white light entering a glass prism and leaving as a spectrum
  function prism(g) {
    const A = [385, 560], B = [215, 855], C = [555, 855];
    const enter = [301, 706], leave = [468, 704];
    const beam = g.createLinearGradient(0, 0, enter[0], 0);
    beam.addColorStop(0, 'rgba(255,255,255,0)'); beam.addColorStop(1, 'rgba(255,255,255,.95)');
    g.strokeStyle = beam; g.lineWidth = 9; path(g, [[0, 790], enter]); g.stroke();
    const colours = ['#ff4d4d', '#ff932e', '#ffd93b', '#49d17d', '#2fb8ff', '#5868f0', '#a45be8'];
    colours.forEach((c, i) => {
      const y0 = 738 + i * 27, y1 = y0 + 27;
      g.fillStyle = c; path(g, [leave, [PW, y0], [PW, y1]], true); g.fill();
    });
    const glass = g.createLinearGradient(B[0], A[1], C[0], C[1]);
    glass.addColorStop(0, 'rgba(190,230,255,.50)'); glass.addColorStop(.55, 'rgba(120,180,235,.22)'); glass.addColorStop(1, 'rgba(210,240,255,.42)');
    g.fillStyle = glass; path(g, [A, B, C], true); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; path(g, [enter, leave]); g.stroke();
  }
  // ball-and-stick model of a ring molecule
  function molecule(g, cx, cy, r) {
    const ring = [0, 1, 2, 3, 4, 5].map(i => [cx + r * Math.sin(i * 1.0472), cy - r * Math.cos(i * 1.0472)]);
    const out = ring.map(([x, y]) => [cx + (x - cx) * 1.68, cy + (y - cy) * 1.68]);
    g.lineCap = 'round'; g.strokeStyle = '#a9bdd6'; g.lineWidth = 12;
    path(g, ring, true); g.stroke();
    ring.forEach((p, i) => { path(g, [p, out[i]]); g.stroke(); });
    // the hydroxyl hydrogen completes the molecule (phenol)
    const o = out[1], h = [o[0] + 54, o[1] + 6];
    path(g, [o, h]); g.stroke();
    ball(g, h[0], h[1], 19, '#ffffff', '#dfe7f2', '#8d9ab0');
    ring.forEach(([x, y]) => ball(g, x, y, 31, '#aab4c6', '#55617a', '#232b3d'));
    out.forEach(([x, y], i) => i === 1 ? ball(g, x, y, 28, '#ffc1b3', '#ee5a45', '#8f2416') : ball(g, x, y, 19, '#ffffff', '#dfe7f2', '#8d9ab0'));
  }

  function coverArt() {
    const { c, g } = sheet('#0c2344', 0);
    // faint squared-paper grid behind the figures
    g.fillStyle = 'rgba(255,255,255,.055)';
    for (let x = 100; x < PW; x += 56) g.fillRect(x, 480, 1.5, 700);
    for (let y = 480; y <= 1180; y += 56) g.fillRect(62, y, PW - 62, 1.5);

    helix(g, 840, 476, 1186, 70);
    g.save(); g.beginPath(); g.rect(0, 476, PW, 710); g.clip();
    prism(g);
    molecule(g, 300, 1035, 72);
    g.restore();

    const L = 112;
    type(g, 'Principles', L, 196, 138, { weight: 700, colour: '#ffffff' });
    type(g, 'and Practice', L, 318, 106, { colour: '#ffffff' });
    type(g, 'for Senior Secondary Schools', L, 408, 44, { style: 'italic', colour: '#9fd8ff' });

    // publisher's panel
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 1186, PW, PH - 1186);
    mark(g, L, 1224, 118, SKY, '#004aad');
    type(g, 'Vertex Tutorial Centre', 220, 1274, 46, { weight: 700, colour: NAVY });
    sans(g, 'WASSCE and UTME preparation', 220, 1326, 34, { colour: MUTED });

    // hinge groove
    g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(46, 0, 9, PH);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(55, 0, 3, PH);
    return c;
  }

  /* ── inside pages ──
     One grid for every page. Odd pages sit on the left; the wider margin is always
     at the binding. */
  const OUTER = 86, INNER = 118, WIDE = PW - OUTER - INNER;
  const edge = n => (n % 2 ? OUTER : INNER);

  function page(g, n, chapter) {
    const x = edge(n), left = n % 2;
    sans(g, String(n), left ? x : x + WIDE, 92, 30, { weight: 700, align: left ? 'left' : 'right' });
    type(g, chapter, left ? x + WIDE : x, 92, 28, { style: 'italic', colour: MUTED, align: left ? 'right' : 'left' });
    rule(g, x, 114, x + WIDE, LINE, 1.5);
    return x;
  }
  const title = (g, text, x, y) => type(g, text, x, y, 62, { weight: 700, colour: NAVY, max: WIDE });
  const head = (g, number, text, x, y) => type(g, `${number}   ${text}`, x, y, 38, { weight: 700, colour: BLUE, max: WIDE });
  const body = (g, text, x, y, o) => para(g, text, x, y, (o && o.width) || WIDE, o);
  // an equation set on its own line, with its number at the margin
  function equation(g, text, x, y, number) {
    type(g, text, x + WIDE / 2, y, 40, { style: 'italic', align: 'center' });
    if (number) sans(g, `(${number})`, x + WIDE, y, 28, { align: 'right', colour: MUTED });
  }
  // a worked example: a ruled panel with a tinted ground
  function panel(g, x, y, h, heading) {
    g.fillStyle = TINT; g.fillRect(x, y, WIDE, h);
    rule(g, x, y, x + WIDE, NAVY, 3); rule(g, x, y + h, x + WIDE, NAVY, 1.5);
    type(g, heading, x + 26, y + 54, 34, { weight: 700, colour: NAVY });
  }
  const caption = (g, text, x, y) => type(g, text, x, y, 28, { style: 'italic', colour: MUTED, max: WIDE });
  function axes(g, ox, oy, w, h) {
    g.strokeStyle = INK; g.lineWidth = 3; path(g, [[ox, oy - h], [ox, oy], [ox + w, oy]]); g.stroke();
    g.fillStyle = INK;
    path(g, [[ox - 9, oy - h + 4], [ox, oy - h - 16], [ox + 9, oy - h + 4]], true); g.fill();
    path(g, [[ox + w - 4, oy - 9], [ox + w + 16, oy], [ox + w - 4, oy + 9]], true); g.fill();
  }

  const PAGES = [
    g => { const x = INNER;
      type(g, 'Contents', x, 220, 80, { weight: 700, colour: NAVY });
      rule(g, x, 260, x + WIDE, NAVY, 3);
      let y = 346;
      [['1', 'Motion in a straight line', '1', ['Velocity and acceleration', 'The velocity–time graph']],
       ['2', 'Amount of substance', '3', ['The mole', 'Calculations from equations']],
       ['3', 'The cell', '5', ['Structure of a plant cell', 'Diffusion and osmosis']],
       ['4', 'Quadratic functions', '7', ['Roots and turning points', 'Objective practice']]].forEach(([n, name, p, subs]) => {
        type(g, n, x, y, 40, { weight: 700, colour: BLUE });
        type(g, name, x + 58, y, 40, { weight: 700, max: WIDE - 130 });
        sans(g, p, x + WIDE, y, 36, { weight: 700, align: 'right' });
        subs.forEach((s, i) => sans(g, s, x + 58, y + 58 + i * 48, 32, { colour: MUTED }));
        rule(g, x, y + 140, x + WIDE);
        y += 222;
      }); },

    g => { const x = page(g, 1, 'Motion in a straight line');
      title(g, 'Describing motion', x, 214);
      head(g, '1.1', 'Velocity and acceleration', x, 296);
      let y = body(g, 'Velocity tells us how fast a body moves and in which direction. Acceleration tells us how quickly that velocity changes.', x, 356);
      y = body(g, 'If a body starts with velocity u and speeds up steadily at a for a time t, then:', x, y + 16);
      equation(g, 'v = u + at', x, y + 32, '1.1');
      equation(g, 's = ut + ½at²', x, y + 100, '1.2');
      equation(g, 'v² = u² + 2as', x, y + 168, '1.3');
      y = body(g, 'Here v is the final velocity and s is the distance covered. Use these only when the acceleration is constant.', x, y + 252);
      panel(g, x, 1008, 286, 'Worked example');
      y = body(g, 'A car starts from rest and accelerates at 2.5 m/s² for 8 s. Find its final velocity.', x + 26, 1116, { width: WIDE - 52, size: 32 });
      type(g, 'v = u + at = 0 + (2.5 × 8) = 20 m/s', x + 26, y + 34, 34, { style: 'italic', max: WIDE - 52 }); },

    g => { const x = page(g, 2, 'Motion in a straight line');
      head(g, '1.2', 'The velocity–time graph', x, 196);
      body(g, 'The car then holds 20 m/s for 12 s and brakes to rest in 5 s. One graph shows the whole journey.', x, 256);
      const ox = x + 92, oy = 800, w = WIDE - 130, X = t => ox + t / 25 * w, Y = v => oy - v * 15.5;
      g.fillStyle = 'rgba(53,180,255,.22)'; path(g, [[X(0), Y(0)], [X(8), Y(20)], [X(20), Y(20)], [X(25), Y(0)]], true); g.fill();
      g.setLineDash([8, 8]); g.strokeStyle = LINE; g.lineWidth = 2;
      [[8, 20], [20, 20]].forEach(([t, v]) => { path(g, [[X(t), Y(0)], [X(t), Y(v)]]); g.stroke(); });
      path(g, [[X(0), Y(20)], [X(8), Y(20)]]); g.stroke(); g.setLineDash([]);
      axes(g, ox, oy, w + 18, 360);
      g.strokeStyle = BLUE; g.lineWidth = 6; g.lineJoin = 'round'; path(g, [[X(0), Y(0)], [X(8), Y(20)], [X(20), Y(20)], [X(25), Y(0)]]); g.stroke();
      [0, 8, 20, 25].forEach(t => sans(g, String(t), X(t), oy + 40, 28, { align: 'center' }));
      sans(g, '20', ox - 16, Y(20) + 10, 28, { align: 'right' });
      sans(g, 'time / s', ox + w + 30, oy + 80, 28, { align: 'right', colour: MUTED });
      sans(g, 'velocity / m/s', x, 392, 28, { colour: MUTED });
      caption(g, 'Fig. 1.1  A journey in three stages', x, 940);
      let y = body(g, 'The slope of the line gives the acceleration. The area under the line gives the distance travelled.', x, 1020);
      equation(g, 'distance = 80 + 240 + 50 = 370 m', x, y + 30); },

    g => { const x = page(g, 3, 'Amount of substance');
      title(g, 'The mole', x, 214);
      head(g, '2.1', 'Counting particles by weighing', x, 296);
      let y = body(g, 'Atoms are too small to count one by one, so chemists count them in very large groups. One group is called a mole.', x, 356);
      y = body(g, 'One mole of any substance contains 6.02 × 10²³ particles. This number is the Avogadro constant.', x, y + 16);
      y = body(g, 'The molar mass, M, is the mass of one mole in grams. For water it is 18 g/mol.', x, y + 16);
      equation(g, 'n = m / M', x, y + 40, '2.1');
      sans(g, 'n: amount in moles     m: mass in grams', x + WIDE / 2, y + 100, 29, { align: 'center', colour: MUTED });
      panel(g, x, 1000, 296, 'Worked example');
      y = body(g, 'How many molecules are there in 9 g of water?', x + 26, 1108, { width: WIDE - 52, size: 32 });
      type(g, 'n = 9 ÷ 18 = 0.5 mol', x + 26, y + 30, 34, { style: 'italic' });
      type(g, 'molecules = 0.5 × 6.02 × 10²³ = 3.01 × 10²³', x + 26, y + 90, 34, { style: 'italic', max: WIDE - 52 }); },

    g => { const x = page(g, 4, 'Amount of substance');
      head(g, '2.2', 'Calculations from equations', x, 196);
      let y = body(g, 'A balanced equation is a recipe written in moles. Heating limestone gives:', x, 258);
      equation(g, 'CaCO₃  →  CaO  +  CO₂', x, y + 36);
      y = body(g, 'One mole of calcium carbonate produces one mole of carbon dioxide.', x, y + 112);
      y = body(g, 'What volume of gas, at s.t.p., is given off by 25 g of calcium carbonate?', x, y + 24, { weight: 700 });
      [['Molar mass of CaCO₃', '100 g/mol'], ['Moles of CaCO₃ used', '25 ÷ 100 = 0.25'], ['Moles of CO₂ formed', '0.25'], ['Volume of CO₂', '0.25 × 22.4 = 5.6 dm³']]
        .forEach(([a, b], i) => { const at = y + 40 + i * 74; sans(g, a, x, at, 32); sans(g, b, x + WIDE, at, 32, { align: 'right', weight: 700 }); rule(g, x, at + 24, x + WIDE); });
      panel(g, x, 1090, 206, 'Remember');
      body(g, 'Change what you are given into moles first. Then use the equation.', x + 26, 1198, { width: WIDE - 52, size: 32 }); },

    g => { const x = page(g, 5, 'The cell');
      title(g, 'The living cell', x, 214);
      head(g, '3.1', 'Structure of a plant cell', x, 296);
      body(g, 'The cell is the smallest unit of life. Each part inside it has its own job.', x, 356);
      const cx = x, cy = 470;
      const box = (a, b, w, h, r, fill, stroke, lw) => { g.beginPath(); g.moveTo(a + r, b); g.arcTo(a + w, b, a + w, b + h, r); g.arcTo(a + w, b + h, a, b + h, r); g.arcTo(a, b + h, a, b, r); g.arcTo(a, b, a + w, b, r); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); };
      box(cx, cy, 500, 560, 70, '#cfe6b5', '#4f7f32', 16);
      box(cx + 24, cy + 24, 452, 512, 52, '#eef7dc', '#c9a13a', 5);
      box(cx + 150, cy + 190, 250, 280, 100, '#cbe8fb', '#4b93c4', 4);                  // vacuole
      ball(g, cx + 130, cy + 130, 66, '#d9c4f4', '#9a72cf', '#63409a'); disc(g, cx + 146, cy + 118, 18, '#4a2b7d');
      const oval = (a, b, rx, ry, t, fill, stroke) => { g.beginPath(); g.ellipse(a, b, rx, ry, t, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 4; g.stroke(); };
      [[350, 90, .3], [90, 320, 1.4], [240, 505, -.1], [430, 140, 1.2]].forEach(([a, b, t]) => {
        oval(cx + a, cy + b, 46, 24, t, '#63b344', '#2f6b1f');
        g.strokeStyle = '#2f6b1f'; g.lineWidth = 3; [-16, 0, 16].forEach(d => { const u = Math.cos(t), v = Math.sin(t); path(g, [[cx + a + d * u - 11 * v, cy + b + d * v + 11 * u], [cx + a + d * u + 11 * v, cy + b + d * v - 11 * u]]); g.stroke(); });
      });
      [[96, 450, -.6], [420, 500, .5]].forEach(([a, b, t]) => { oval(cx + a, cy + b, 40, 20, t, '#f6a35c', '#b35a17'); g.strokeStyle = '#b35a17'; path(g, [[cx + a - 24, cy + b], [cx + a - 10, cy + b - 9], [cx + a + 2, cy + b + 8], [cx + a + 16, cy + b - 7], [cx + a + 26, cy + b]]); g.stroke(); });
      const tx = x + 548;
      [['Cell wall', 496, 478, 496], ['Cell membrane', 476, 564, 564], ['Chloroplast', 430, 610, 632], ['Nucleus', 176, 584, 700],
       ['Vacuole', 330, 800, 800], ['Cytoplasm', 440, 900, 900], ['Mitochondrion', 430, 970, 990]].forEach(([t, a, b, ly]) => {
        g.strokeStyle = 'rgba(28,34,48,.6)'; g.lineWidth = 2; path(g, [[cx + a, b], [tx - 24, ly], [tx - 8, ly]]); g.stroke();
        disc(g, cx + a, b, 5, INK); sans(g, t, tx, ly + 10, 31, { max: x + WIDE - tx });
      });
      caption(g, 'Fig. 3.1  A plant cell, much magnified', x, 1086);
      body(g, 'Only plant cells have a cell wall and chloroplasts. Chloroplasts trap light for photosynthesis.', x, 1162); },

    g => { const x = page(g, 6, 'The cell');
      head(g, '3.2', 'Diffusion and osmosis', x, 196);
      let y = body(g, 'Diffusion is the movement of particles from where they are many to where they are few.', x, 258);
      y = body(g, 'Osmosis is a special case. Water passes through a selectively permeable membrane, from a dilute solution into a concentrated one.', x, y + 16);
      const top = y + 20, w = WIDE, h = 330, mid = x + w / 2;
      g.fillStyle = '#dff1fd'; g.fillRect(x, top + 50, w / 2, h - 50); g.fillStyle = '#c4e2f7'; g.fillRect(mid, top + 50, w / 2, h - 50);
      seed = 41;
      [[x, 9], [mid, 34]].forEach(([left, count]) => { for (let i = 0; i < count; i++) ball(g, left + 34 + rnd() * (w / 2 - 68), top + 84 + rnd() * (h - 118), 13, '#ffd9a0', '#ee9526', '#99540a'); });
      g.strokeStyle = INK; g.lineWidth = 4; path(g, [[x, top + 16], [x, top + h], [x + w, top + h], [x + w, top + 16]]); g.stroke();
      g.setLineDash([16, 12]); path(g, [[mid, top + 30], [mid, top + h]]); g.stroke(); g.setLineDash([]);
      g.strokeStyle = BLUE; g.lineWidth = 8; path(g, [[mid - 90, top + 30], [mid + 76, top + 30]]); g.stroke();
      g.fillStyle = BLUE; path(g, [[mid + 70, top + 14], [mid + 104, top + 30], [mid + 70, top + 46]], true); g.fill();
      sans(g, 'Dilute', x + w / 4, top + h + 44, 30, { align: 'center' });
      sans(g, 'Concentrated', mid + w / 4, top + h + 44, 30, { align: 'center' });
      sans(g, 'Water', mid, top + 2, 30, { align: 'center', weight: 700, colour: BLUE });
      caption(g, 'Fig. 3.2  Water moves; dissolved particles (orange) stay', x, top + h + 100);
      panel(g, x, 1104, 192, 'Think about it');
      body(g, 'Why does a slice of yam become soft when left in salt water?', x + 26, 1212, { width: WIDE - 52, size: 32 }); },

    g => { const x = page(g, 7, 'Quadratic functions');
      title(g, 'The parabola', x, 214);
      head(g, '4.1', 'Roots and turning points', x, 296);
      let y = body(g, 'The graph of a quadratic function is a smooth curve called a parabola. Take this one:', x, 356);
      equation(g, 'y = x² − 4x + 3 = (x − 1)(x − 3)', x, y + 26);
      const ox = x + 170, oy = 850, X = v => ox + v * 112, Y = v => oy - v * 72;
      g.strokeStyle = 'rgba(28,34,48,.10)'; g.lineWidth = 1.5;
      for (let i = -1; i <= 5; i++) { path(g, [[X(i), Y(4)], [X(i), Y(-1.5)]]); g.stroke(); }
      for (let j = -1; j <= 4; j++) { path(g, [[X(-1), Y(j)], [X(5), Y(j)]]); g.stroke(); }
      g.strokeStyle = INK; g.lineWidth = 3; path(g, [[X(-1), oy], [X(5.1), oy]]); g.stroke(); path(g, [[ox, Y(-1.5)], [ox, Y(4.3)]]); g.stroke();
      const pts = []; for (let v = -.2; v <= 4.201; v += .1) pts.push([X(v), Y(v * v - 4 * v + 3)]);
      g.strokeStyle = BLUE; g.lineWidth = 6; path(g, pts); g.stroke();
      [[1, 0], [3, 0], [2, -1], [0, 3]].forEach(([a, b]) => disc(g, X(a), Y(b), 10, '#e5533d'));
      sans(g, '1', X(1) - 22, oy + 36, 28, { align: 'center' }); sans(g, '3', X(3) + 22, oy + 36, 28, { align: 'center' });
      sans(g, '(2, −1)', X(2), Y(-1) + 44, 28, { align: 'center' }); sans(g, '3', ox - 22, Y(3) + 10, 28, { align: 'right' });
      sans(g, 'x', X(5.25), oy + 8, 32); sans(g, 'y', ox + 16, Y(4.25), 32);
      caption(g, 'Fig. 4.1  The curve cuts the x-axis at its roots', x, 1056);
      body(g, 'The roots are x = 1 and x = 3. The lowest point, (2,\u00a0−1), lies exactly halfway between them.', x, 1134); },

    g => { const x = page(g, 8, 'Quadratic functions');
      title(g, 'Objective practice', x, 214);
      body(g, 'Choose the correct option. Try each one before you look at the answers.', x, 280, { style: 'italic', colour: MUTED, size: 32 });
      let y = 404;
      [['A body starts from rest at 4 m/s² for 5 s. How far does it travel?', ['20 m', '40 m', '50 m', '100 m']],
       ['How many moles are in 8 g of NaOH? (Molar mass = 40 g/mol)', ['0.2', '0.5', '2.0', '5.0']],
       ['Where does aerobic respiration mainly take place?', ['Nucleus', 'Vacuole', 'Ribosome', 'Mitochondrion']],
       ['Solve x² − 5x + 6 = 0.', ['1, 6', '2, 3', '−2, −3', '−1, 6']]].forEach(([q, options], i) => {
        type(g, `${i + 1}.`, x, y, 32, { weight: 700 });
        const after = body(g, q, x + 46, y, { width: WIDE - 46, size: 32 });
        options.forEach((o, k) => sans(g, `${'ABCD'[k]}.  ${o}`, x + 46 + (k % 2) * 370, after + 6 + Math.floor(k / 2) * 46, 30));
        y = after + 144;
      });
      rule(g, x, 1246, x + WIDE);
      sans(g, 'Answers:  1 C     2 A     3 D     4 B', x, 1296, 30, { colour: MUTED }); }
  ];
  const LEAVES = (PAGES.length - 1) / 2;   // the book has a last page; it does not go round again

  // inside the front cover: constants every candidate should know
  function endpaper() {
    const { c, g } = sheet('#e9eef2', 1800);
    type(g, 'Constants to know', 130, 220, 62, { weight: 700, colour: NAVY });
    rule(g, 130, 260, 884, NAVY, 3);
    [['Acceleration due to gravity, g', '9.8 m/s²'], ['Speed of light in a vacuum, c', '3.0 × 10⁸ m/s'], ['Avogadro constant', '6.02 × 10²³ /mol'],
     ['Molar volume of a gas at s.t.p.', '22.4 dm³'], ['Density of water', '1000 kg/m³'], ['Standard temperature', '273 K']].forEach(([a, b], i) => {
      const y = 346 + i * 124;
      sans(g, a, 130, y, 32, { colour: MUTED }); type(g, b, 130, y + 52, 42); rule(g, 130, y + 76, 884);
    });
    mark(g, 130, 1170, 120, SKY, '#004aad');
    type(g, 'Vertex Tutorial Centre', 244, 1240, 36, { weight: 700, colour: NAVY });
    return c;
  }

  /* Without WebGL the closed cover is shown flat. */
  function fallback() {
    root.classList.add('no-book');
    const flat = document.getElementById('vtxBookFlat');
    const art = coverArt();
    flat.width = art.width / 2; flat.height = flat.width * PH / PW;
    flat.getContext('2d').drawImage(art, 0, 0, flat.width, flat.height);
  }

  // Waits for the book to have been seen, shuts it, then resolves.
  let shutBook = () => Promise.resolve();
  window.VtxBook = {
    close: () => new Promise(done => setTimeout(done, Math.max(0, MIN_SHOW - (performance.now() - born))))
      .then(() => shutBook())
  };

  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) { fontsReady.then(fallback); return; }

      /* ── GL ── */
      const compile = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, `
        attribute vec3 p, q; attribute vec2 uv;
        uniform vec2 view, centre, rot; uniform float focal, panX;
        varying vec2 v; varying vec3 n, at;
        void main() {
          vec3 a = vec3(p.x - panX, p.y, p.z * .72);   // lifting leaves stay clear of the heading
          float cy = cos(rot.y), sy = sin(rot.y), cp = cos(rot.x), sp = sin(rot.x);
          a = vec3(a.x * cy + a.z * sy, a.y, a.z * cy - a.x * sy);
          a = vec3(a.x, a.y * cp + a.z * sp, a.z * cp - a.y * sp);
          float w = ${DIST.toFixed(1)} - a.z;
          v = uv; at = p;
          n = vec3(q.x * cy + q.z * sy, q.y, q.z * cy - q.x * sy);
          gl_Position = vec4((a.x * focal + (centre.x - view.x * .5) * w) * 2.0 / view.x,
                             (a.y * focal + (view.y * .5 - centre.y) * w) * 2.0 / view.y,
                             -a.z / 9.0 * w, w);
        }`));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform sampler2D front, back; uniform int mode;
        uniform vec3 colour; uniform vec2 shade; uniform vec4 box; 
        varying vec2 v; varying vec3 n, at;
        void main() {
          if (mode == 4) {                       /* soft shadow on the desk */
            vec2 d = abs(at.xy - box.xy) - box.zw;
            float far = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
            float a = .30 * (1.0 - smoothstep(-.05, .17, far)) + .22 * (1.0 - smoothstep(-.02, .025, far));
            gl_FragColor = vec4(vec3(.11, .08, .05) * a, a); return;
          }
          vec3 N = normalize(n);
          bool face = gl_FrontFacing;
          if (!face) N = -N;
          vec3 L = normalize(vec3(-.42, .5, .76));
          float light = clamp(1.0 + (dot(N, L) - L.z) * .55, .55, 1.12);
          vec3 c = colour;
          if (mode == 0 || mode == 1) {
            c = face ? texture2D(front, v).rgb : texture2D(back, vec2(1.0 - v.x, v.y)).rgb;
          }
          if (mode == 0) {                       /* paper: gutter and the shadow of a turning leaf */
            float u = face ? v.x : 1.0 - v.x;
            if (shade.x > -5.0) u = abs(at.x);
            c *= mix(.70, 1.0, smoothstep(0.0, .17, u));
            if (shade.x > -5.0) c *= 1.0 - shade.y * (1.0 - smoothstep(shade.x - .06, shade.x + .2, u));
          }
          if (mode == 2) {                       /* the edges of many sheets */
            float line = fract(sin(floor(at.z * 620.0) * 91.7) * 437.5);
            c *= .84 + .2 * line;
          }
          c *= light;
          if (mode == 1) {                       /* laminated board: a soft gloss */
            vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
            c += pow(max(dot(N, H), 0.0), 36.0) * .07;
          }
          gl_FragColor = vec4(c, 1.0);
        }`));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return fallback(); }
      gl.useProgram(prog);
      const loc = {};
      ['p', 'q', 'uv'].forEach(a => { loc[a] = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(loc[a]); });
      ['view', 'centre', 'rot', 'focal', 'panX', 'front', 'back', 'mode', 'colour', 'shade', 'box'].forEach(u => loc[u] = gl.getUniformLocation(prog, u));
      gl.uniform1i(loc.front, 0); gl.uniform1i(loc.back, 1);
      const vbo = gl.createBuffer(), ibo = gl.createBuffer();
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

      function texture(art, tex) {
        tex = tex || gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        return tex;
      }
      let pageTex = [], coverTex, backTex, endTex;
      // The bookmark lies beside the spine of page 2 (the right-hand side of pages 1 and 2).
      function ribbon(g) {
        g.fillStyle = 'rgba(40,20,20,.14)'; g.fillRect(14, 0, 30, 1352);
        g.fillStyle = '#c8372f';
        g.beginPath(); g.moveTo(10, 0); g.lineTo(38, 0); g.lineTo(38, 1372); g.lineTo(24, 1346); g.lineTo(10, 1372); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(16, 0, 5, 1346);
      }
      function print() {
        seed = 7;
        pageTex = PAGES.map((paint, i) => { const s = sheet('#fbfaf6', 1600); paint(s.g); if (i === 2) ribbon(s.g); return texture(s.c, pageTex[i]); });
        coverTex = texture(coverArt(), coverTex);
        backTex = texture(sheet('#0c2344', 0).c, backTex);
        endTex = texture(endpaper(), endTex);
      }

      /* ── drawing primitives ── */
      // A grid of cols × rows points; point(u, v) returns [x, y, z]. v runs down the page.
      function grid(cols, rows, point) {
        const P = [], data = new Float32Array((cols + 1) * (rows + 1) * 8), idx = [];
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) P.push(point(i / cols, j / rows));
        const W = cols + 1;
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
          const k = j * W + i;
          const l = P[i ? k - 1 : k], r = P[i < cols ? k + 1 : k], t = P[j ? k - W : k], b = P[j < rows ? k + W : k];
          const ax = b[0] - t[0], ay = b[1] - t[1], az = b[2] - t[2], bx = r[0] - l[0], by = r[1] - l[1], bz = r[2] - l[2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const d = Math.hypot(nx, ny, nz) || 1;
          data.set([P[k][0], P[k][1], P[k][2], nx / d, ny / d, nz / d, i / cols, j / rows], k * 8);
          if (i < cols && j < rows) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(loc.q, 3, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 32, 24);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
      const quad = (a, b, c, d) => grid(1, 1, (u, v) => (v ? (u ? d : c) : (u ? b : a)));
      const rgb = (r, g, b) => gl.uniform3f(loc.colour, r / 255, g / 255, b / 255);
      function bind(front, back) {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, back);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, front);
      }
      const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
      const dip = u => .3 + .7 * Math.sin(Math.min(1, u / .22) * Math.PI / 2);   // pages sink into the spine

      /* ── state ── */
      const book = { open: still ? 1 : 0, L: still ? 1 : 0, R: still ? 1 : 0, leaves: [] };
      let start = 0, nextTurn = 0, held = null, lean = { x: 0, y: 0, tx: 0, ty: 0 };
      let view = { w: 0, h: 0, cx: 0, cy: 0, unit: 1, pan: .5, pitch: .46 };
      const pageAt = i => pageTex[Math.max(0, Math.min(pageTex.length - 1, i))];
      const leftHeight = () => Math.min(.034, .006 + book.L * .006);
      const rightHeight = () => T;

      /* ── one board of the cover: hinge on x = 0, swung by angle a ── */
      function board(a, zHinge, outer, inner) {
        const c = Math.cos(a), s = Math.sin(a), w = 1 + OV, h = HH + OV;
        const at = (r, y, th) => [r * c - th * s, y, zHinge + r * s + th * c];
        gl.uniform2f(loc.shade, -9, 0);
        gl.uniform1i(loc.mode, 1); bind(outer, outer);
        // outer face points away from the pages; drawn first as seen from that side
        grid(1, 1, (u, v) => at(u * w, h - v * 2 * h, TB));
        gl.uniform1i(loc.mode, 3); rgb(9, 27, 54);
        quad(at(w, h, TB), at(w, h, 0), at(w, -h, TB), at(w, -h, 0));
        quad(at(0, -h, TB), at(w, -h, TB), at(0, -h, 0), at(w, -h, 0));
        quad(at(0, h, 0), at(w, h, 0), at(0, h, TB), at(w, h, TB));
        quad(at(0, h, 0), at(w, h, 0), at(0, -h, 0), at(w, -h, 0));       // cloth turned over the edge
        if (inner) {
          gl.uniform1i(loc.mode, 0); bind(inner, inner);
          const m = OV * .75;
          grid(1, 1, (u, v) => at(u * (w - m), (h - m) - v * 2 * (h - m), -.0015));
        }
      }

      /* ── a resting stack of pages on one side (dir = 1 right, -1 left) ── */
      function stack(dir, height, tex, shade, shadeStrength) {
        const x = u => dir * u, top = u => TB + height * dip(u);
        gl.uniform1i(loc.mode, 0); bind(tex, tex);
        gl.uniform2f(loc.shade, shade, shadeStrength);
        if (dir > 0) grid(28, 2, (u, v) => [u, HH - v * 2 * HH, top(u)]);
        else grid(28, 2, (u, v) => [u - 1, HH - v * 2 * HH, top(1 - u)]);
        gl.uniform1i(loc.mode, 2); rgb(232, 230, 222);
        grid(28, 1, (u, v) => [x(u), -HH, v ? TB : top(u)]);
        grid(28, 1, (u, v) => [x(u), HH, v ? top(u) : TB]);
        quad([x(1), HH, top(1)], [x(1), HH, TB], [x(1), -HH, top(1)], [x(1), -HH, TB]);
      }

      /* ── a leaf in the air ── */
      function leafPoints(leaf, lift) {
        const COLS = 34, ROWS = 8, theta = leaf.p * Math.PI, rows = [];
        for (let j = 0; j <= ROWS; j++) {
          const v = j / ROWS, row = [];
          // the lower corner leads, as when a finger catches it
          const lag = leaf.lag * (1 - .5 * (v - .5));
          let x = 0, z = 0;
          for (let i = 0; i <= COLS; i++) {
            const u = i / COLS;
            const base = TB + (rightHeight() * (1 - leaf.p) + leftHeight() * leaf.p) * dip(u) + lift;
            row.push([x, HH - v * 2 * HH, base + z]);
            const um = (i + .5) / COLS;
            const a = Math.max(0, Math.min(Math.PI, theta - lag * um * um * 1.5 + lag * .28));
            const eased = theta + (a - theta) * ease(Math.min(leaf.p, 1 - leaf.p) * 9);
            x += Math.cos(eased) / COLS; z += Math.sin(eased) / COLS;
          }
          rows.push(row);
        }
        return { COLS, ROWS, rows };
      }

      function draw() {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const o = ease(book.open), a = o * Math.PI;
        gl.uniform2f(loc.view, view.w, view.h); gl.uniform2f(loc.centre, view.cx, view.cy);
        gl.uniform2f(loc.rot, view.pitch + lean.y, lean.x);
        gl.uniform1f(loc.focal, view.unit * DIST); gl.uniform1f(loc.panX, view.pan);

        // shadow on the desk grows to the left as the cover lands
        const reach = (1 + OV) * ease(o * 1.4 - .4);
        gl.depthMask(false); gl.uniform1i(loc.mode, 4);
        gl.uniform4f(loc.box, (1 + OV - reach) / 2 + .025, -.035, (1 + OV + reach) / 2, HH + OV);
        quad([-1.5, 1.2, 0], [1.5, 1.2, 0], [-1.5, -1.2, 0], [1.5, -1.2, 0]);
        gl.depthMask(true);

        board(0, 0, backTex, null);                                        // back board (hidden under the pages)
        gl.uniform1i(loc.mode, 3); rgb(12, 35, 68);                          // back board's top face round the pages
        quad([0, HH + OV, TB - .001], [1 + OV, HH + OV, TB - .001], [0, -HH - OV, TB - .001], [1 + OV, -HH - OV, TB - .001]);

        const zh = TB + T * (1 + Math.cos(a)) / 2;
        rgb(9, 27, 54);                                                    // spine cloth
        grid(8, 1, (u, v) => [-.045 * Math.sin(u * Math.PI) * (1 - o * .7), (HH + OV) * (v ? -1 : 1), u * zh]);

        // shadows thrown by leaves onto the two stacks
        let sr = -9, sl = -9, kr = 0, kl = 0;
        const flying = book.leaves.map((leaf, i) => {
          const m = leafPoints(leaf, .002 + (leaf.p < .5 ? book.leaves.length - i : i) * .0012);
          const tip = m.rows[m.ROWS >> 1][m.COLS][0], s = .34 * Math.sin(leaf.p * Math.PI);
          if (tip > -.25 && s > kr) { kr = s; sr = Math.max(0, tip); }
          if (tip < .25 && s > kl) { kl = s; sl = Math.max(0, -tip); }
          return { leaf, m };
        });
        if (o < .999) { kr = .42 * Math.sin(a); sr = Math.max(0, Math.cos(a)); }

        stack(1, rightHeight(), pageAt(book.R * 2), sr, kr);
        if (book.L > 0) stack(-1, leftHeight(), pageAt(book.L * 2 - 1), sl, kl);

        flying.forEach(({ leaf, m }) => {
          gl.uniform1i(loc.mode, 0); gl.uniform2f(loc.shade, -9, 0);
          bind(pageAt(leaf.i * 2), pageAt(leaf.i * 2 + 1));
          grid(m.COLS, m.ROWS, (u, v) => m.rows[Math.round(v * m.ROWS)][Math.round(u * m.COLS)]);
        });

        board(a, zh, coverTex, endTex);                                      // the front cover
      }

      /* ── motion ──
         Leaves in the air are kept in page order. Only the newest one may be on
         its way back, so two leaves can never have to pass through each other. */
      const newest = () => book.leaves[book.leaves.length - 1];
      function addLeaf() {
        if (book.R >= LEAVES || book.leaves.length >= 3) return null;
        const leaf = { i: book.R, p: 0, v: 0, lag: 0, to: 1, k: 13, d: 6.6 };
        book.R++; book.leaves.push(leaf); return leaf;
      }
      function takeBack() {
        if (book.L < 1 || book.leaves.length) return null;
        book.L--;
        const leaf = { i: book.L, p: 1, v: 0, lag: 0, to: 0, k: 22, d: 9 };
        book.leaves.push(leaf); return leaf;
      }
      // The leaf a touch or key acts on: forward (+1) or back (-1).
      function leafFor(dir) {
        const last = newest();
        if (dir > 0) {
          if (last && last.to === 0) { last.to = 1; return last; }   // it was falling back: send it on
          return addLeaf();
        }
        if (last) { last.to = 0; return last; }                      // still in the air: turn it round
        return takeBack();
      }
      function land() {
        while (book.leaves.length && book.leaves[0].to === 1 && book.leaves[0].p > .992 && (!held || held.leaf !== book.leaves[0])) { book.leaves.shift(); book.L++; }
        let last = newest();
        while (last && last.to === 0 && last.p < .008 && (!held || held.leaf !== last)) { book.leaves.pop(); book.R--; last = newest(); }
      }

      // Shuts the book: the left-hand page rides over with the cover.
      let closing = null;
      function shut(dt) {
        closing.t = Math.min(1, closing.t + dt / .95);
        book.open = 1 - closing.t;
        const limit = Math.max(0, ease(book.open) - .035);
        book.leaves.forEach(leaf => {
          leaf.p = Math.min(leaf.p, limit);
          leaf.lag = Math.sin(leaf.p * Math.PI) * -.35;
        });
        if (closing.t === 1) { book.leaves = []; closing.done(); closing.done = () => {}; }
      }
      const closeBook = () => new Promise(done => {
        if (still || lost) return done();
        held = null; lean.tx = lean.ty = 0;
        if (book.L > 0) { book.leaves.unshift({ i: book.L - 1, p: 1, v: 0, lag: 0, to: 0, k: 0, d: 0 }); book.L = 0; }
        closing = { t: 0, done };
        setTimeout(done, 1600);                       // a hidden tab draws no frames
      });

      function step(dt, now) {
        if (closing) { shut(dt); lean.x *= .9; lean.y *= .9; frame(); return; }
        const t = (now - start) / 1000;
        if (!still && book.open < 1) book.open = Math.max(book.open, Math.min(1, (t - .45) / 1.35));
        const last = newest();
        if (!still && !held && book.open >= 1 && now > nextTurn && book.leaves.length < 2 && (!last || last.to === 1)) {
          if (addLeaf()) nextTurn = now + 1150;
        }
        for (let n = 0; n < book.leaves.length; n++) {
          const leaf = book.leaves[n], before = leaf.p;
          if (!held || held.leaf !== leaf) {
            leaf.v += ((leaf.to - leaf.p) * leaf.k - leaf.v * leaf.d) * dt;
            leaf.p += leaf.v * dt;
          } else {
            leaf.p += (held.p - leaf.p) * Math.min(1, dt * 22);
            leaf.v = (leaf.p - before) / dt;
          }
          if (n) leaf.p = Math.min(leaf.p, book.leaves[n - 1].p);              // leaves cannot pass each other
          leaf.p = Math.max(0, Math.min(1, leaf.p));
          const want = Math.sin(leaf.p * Math.PI) * Math.max(-1.25, Math.min(1.25, .5 + leaf.v * .5));
          leaf.lag += (want - leaf.lag) * Math.min(1, dt * 9);
        }
        land();
        lean.x += (lean.tx - lean.x) * Math.min(1, dt * 4);
        lean.y += (lean.ty - lean.y) * Math.min(1, dt * 4);
        frame();
      }

      /* ── fitting ──
         Work out how far the book can reach on screen (cover swinging, leaves
         standing up, tilted either way) and scale it so all of that stays inside
         its own area. Units are page widths. */
      function extents(pitch, pan, points) {
        const out = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
        [-.1, 0, .1].forEach(yaw => [-.08, 0, .08].forEach(tilt => {
          const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch + tilt), sp = Math.sin(pitch + tilt);
          points.forEach(([px, py, pz]) => {
            let x = px - pan, y = py, z = pz * .72;
            [x, z] = [x * cy + z * sy, z * cy - x * sy];
            [y, z] = [y * cp + z * sp, z * cp - y * sp];
            const k = DIST / (DIST - z);
            out.x0 = Math.min(out.x0, x * k); out.x1 = Math.max(out.x1, x * k);
            out.y0 = Math.min(out.y0, y * k); out.y1 = Math.max(out.y1, y * k);
          });
        }));
        return out;
      }
      const W1 = 1 + OV, H1 = HH + OV, TOP = TB + T + .006;
      const box3 = (x0, x1, z) => [[x0, H1, z], [x1, H1, z], [x0, -H1, z], [x1, -H1, z]];
      const swing = [];                                   // cover and leaves at every angle
      for (let i = 0; i <= 12; i++) {
        const a = i / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a), zh = TB + T * (1 + c) / 2;
        swing.push(...box3(W1 * c, W1 * c, zh + W1 * s), ...box3(c, c, TOP + s));
      }
      const CLOSED = [...box3(0, W1, 0), ...box3(0, W1, TB + T + TB), [0, -H1 - .2, 0], [0, H1 + .17, 0]];
      const OPEN = [...box3(-W1, W1, 0), ...box3(-W1, W1, TOP), [0, -H1 - .2, 0], [0, H1 + .17, 0]];
      let fitted = null;
      function measure() {
        const pitch = view.w < 600 ? .36 : .48;
        const gap = view.w < 600 ? 4 : 32;
        const closed = extents(pitch, .52, CLOSED), open = extents(pitch, 0, OPEN);
        const all = [closed, open, extents(pitch, .52, [...CLOSED, ...swing]), extents(pitch, 0, [...OPEN, ...swing])];
        const y0 = Math.min(...all.map(e => e.y0)), y1 = Math.max(...all.map(e => e.y1));
        const half = e => Math.max(-e.x0, e.x1);
        const byHeight = Math.max(1, view.h - 16) / (y1 - y0);
        const byWidth = e => Math.max(1, view.w / 2 - gap) / half(e);
        fitted = { pitch, y: (y0 + y1) / 2, closed: Math.min(460, byHeight, byWidth(closed)), open: Math.min(460, byHeight, byWidth(open)) };
      }
      function frame() {
        const o = ease(book.open);
        view.unit = fitted.closed + (fitted.open - fitted.closed) * o;
        view.pitch = fitted.pitch;
        view.pan = .52 * (1 - o);
        view.cx = view.w / 2;
        view.cy = view.h / 2 + view.unit * fitted.y;
      }

      function resize() {
        view.w = Math.max(1, stage.clientWidth); view.h = Math.max(1, stage.clientHeight);
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(view.w * dpr); canvas.height = Math.round(view.h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        measure(); frame(); draw();
      }

      /* ── touch, mouse, keys and tilt ── */
      const worldX = e => (e.clientX - canvas.getBoundingClientRect().left - view.cx) / view.unit + view.pan;
      // With reduced motion the page changes at once, with no swinging leaf.
      function flip(dir) {
        const next = Math.max(0, Math.min(LEAVES, book.L + dir));
        book.L = book.R = next; draw();
      }
      function turn(dir) {
        if (closing || book.open < 1 || held) return;
        if (still) { flip(dir); return; }
        const leaf = leafFor(dir);
        if (leaf) { leaf.k = 16; leaf.d = 7; nextTurn = performance.now() + 2500; }
      }
      canvas.addEventListener('pointerdown', e => {
        if (closing || book.open < 1 || held || e.button > 0 || e.isPrimary === false) return;
        const x = worldX(e), dir = x >= 0 ? 1 : -1;
        if (still) { flip(dir); return; }
        const leaf = leafFor(dir);
        if (!leaf) return;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
        held = { id: e.pointerId, leaf, was: dir > 0 ? 0 : 1, to: leaf.to, grip: Math.max(.35, Math.min(1, Math.abs(x))), p: leaf.p, x: e.clientX, moved: false };
      });
      canvas.addEventListener('pointermove', e => {
        if (!held || held.id !== e.pointerId) return;
        if (e.pointerType === 'mouse' && e.buttons === 0) { release(e); return; }   // button let go outside the window
        if (Math.abs(e.clientX - held.x) > 8) held.moved = true;
        if (held.moved) held.p = Math.acos(Math.max(-1, Math.min(1, worldX(e) / held.grip))) / Math.PI;
      });
      // cancelled: the browser took the gesture away, so the leaf goes back where it was
      function letGo(cancelled) {
        const l = held.leaf;
        let to = cancelled ? held.was : !held.moved ? held.to : l.v > .5 ? 1 : l.v < -.5 ? 0 : l.p > .5 ? 1 : 0;
        if (l !== newest()) to = 1;
        l.to = to; l.k = 16; l.d = 7;
        held = null; nextTurn = performance.now() + 2000;
      }
      function release(e) { if (held && held.id === e.pointerId) letGo(e.type === 'pointercancel' || e.type === 'lostpointercapture'); }
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', release);
      canvas.addEventListener('lostpointercapture', release);
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      addEventListener('blur', () => { if (held) letGo(true); });
      document.addEventListener('visibilitychange', () => { if (document.hidden && held) letGo(true); });
      addEventListener('keydown', e => {
        if (!root.isConnected || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1);
      });
      addEventListener('pointermove', e => {
        if (!still && e.pointerType === 'mouse') { lean.tx = (e.clientX / innerWidth - .5) * .12; lean.ty = (e.clientY / innerHeight - .5) * .09; }
      });
      addEventListener('deviceorientation', e => {
        if (still || e.gamma === null || e.beta === null) return;
        lean.tx = Math.max(-.1, Math.min(.1, e.gamma / 300));
        lean.ty = Math.max(-.08, Math.min(.08, (e.beta - 45) / 500));
      });
      let lost = false;
      canvas.addEventListener('webglcontextlost', () => { if (lost) return; lost = true; held = null; if (root.isConnected) fallback(); });

      let last = 0;
      function tick(now) {
        if (lost) return;
        if (!root.isConnected) return dispose();      // loading screen gone: free the GPU
        if (!start) { start = last = now; nextTurn = now + 2000; }
        const dt = Math.min(.034, Math.max(.001, (now - last) / 1000)); last = now;
        step(dt, now); draw();
        requestAnimationFrame(tick);
      }
      // follows window resizes, rotation and the text below changing height
      if (window.ResizeObserver) new ResizeObserver(() => { if (!lost && (stage.clientWidth !== view.w || stage.clientHeight !== view.h)) resize(); }).observe(stage);
      else addEventListener('resize', resize);

      function dispose() {
        lost = true;
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      }
      shutBook = () => closeBook();

      let started = false;
      function begin() {
        if (started || !root.isConnected) return;
        started = true;
        print(); resize();
        if (!still) requestAnimationFrame(tick);
      }
      // print once the bundled fonts arrive; on a very slow line start without them
      fontsReady.then(() => { if (!started) begin(); else if (!lost) { print(); if (still) draw(); } });
      setTimeout(begin, 700);
})();
