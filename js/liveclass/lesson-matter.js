/* ============================================================
   Live Class lesson: States of Matter
   (See lesson-photosynthesis.js for how a lesson is written.)
   ============================================================ */

(function () {
  'use strict';
  const A = window.LiveClassArt;
  const { rr, circle, ellipse, line, arrow, text, pop, fade, card, poly, lerp, clamp, easeInOut, rnd, INK } = A;

  const CAST = { t: { x: 140, y: 700 }, a: { x: 1040, y: 705 }, b: { x: 1185, y: 705 } };

  /* Particles in a jar. state: 0 = solid, 1 = liquid, 2 = gas (in-between values blend) */
  const bounce = p => Math.abs((((p % 2) + 2) % 2) - 1);

  function place(i, state, t, w, h) {
    const col = i % 6, row = Math.floor(i / 6);
    const gap = Math.min(44, (w - 34) / 6);
    if (state === 0) {
      return [w / 2 + (col - 2.5) * gap + Math.sin(t * 17 + i * 3) * 2.5,
              h - 30 - row * gap + Math.cos(t * 19 + i * 5) * 2.5];
    }
    if (state === 1) {
      return [30 + (col + .5) * (w - 60) / 6 + Math.sin(t * 1.9 + i * 2.1) * 24 + (row % 2) * 14 - 7,
              h - 30 - row * 46 + Math.cos(t * 2.3 + i * 1.7) * 14];
    }
    return [24 + bounce(rnd(i) * 2 + t * (.35 + rnd(i + 9) * .45)) * (w - 48),
            24 + bounce(rnd(i + 5) * 2 + t * (.3 + rnd(i + 17) * .5)) * (h - 48)];
  }

  function jar(c, x, y, w, h, t, state, color) {
    rr(c, x, y, w, h, 26, 'rgba(255,255,255,.93)', '#ffffff', 8);
    const lo = Math.floor(clamp(state, 0, 2)), hi = Math.min(2, lo + 1), k = easeInOut(state - lo);
    for (let i = 0; i < 24; i++) {
      const p = place(i, lo, t, w, h), q = place(i, hi, t, w, h);
      const px = x + lerp(p[0], q[0], k), py = y + lerp(p[1], q[1], k);
      const r = Math.min(20, w / 17);
      circle(c, px, py, r, color || '#48bfe3', INK, 4);
      circle(c, px - r * .3, py - r * .3, r * .25, 'rgba(255,255,255,.75)');
    }
  }

  function thermometer(c, x, y, temp) {
    rr(c, x - 22, y - 250, 44, 270, 22, '#fff', INK, 5);
    const h = 30 + clamp((temp + 20) / 140) * 205;
    rr(c, x - 9, y - h, 18, h + 8, 9, '#e63946');
    circle(c, x, y + 26, 32, '#e63946', INK, 5);
    card(c, x, y - 295, Math.round(temp) + '°C', 1, { size: 34 });
  }

  function pot(c, x, y, t, level, steam) {
    /* flame */
    for (let i = -2; i <= 2; i++) {
      const fh = 34 + Math.sin(t * 14 + i * 2) * 9;
      A.drop(c, x + i * 38, y + 66 - fh * .2, 13, i % 2 ? '#ffb703' : '#fb8500');
    }
    rr(c, x - 140, y + 76, 280, 26, 8, '#495057', INK, 5);
    rr(c, x - 125, y - 110, 250, 150, 24, '#adb5bd', INK, 6);
    ellipse(c, x, y - 108, 124, 24, level > .1 ? '#90e0ef' : '#6c757d', INK, 5);
    rr(c, x - 172, y - 80, 50, 22, 10, '#495057', INK, 4);
    rr(c, x + 122, y - 80, 50, 22, 10, '#495057', INK, 4);
    for (let i = 0; i < 9; i++) {
      const p = (t * .35 + i / 9) % 1;
      fade(c, steam * (1 - p), () =>
        circle(c, x - 80 + (i % 5) * 40 + Math.sin(p * 7 + i) * 20, y - 130 - p * 210, 14 + p * 26, '#fff'));
    }
  }

  function coldBottle(c, x, y, k) {
    rr(c, x - 28, y - 300, 56, 60, 10, '#caf0f8', INK, 5);
    rr(c, x - 34, y - 322, 68, 30, 8, '#e63946', INK, 5);
    rr(c, x - 75, y - 250, 150, 250, 34, '#90e0ef', INK, 6);
    rr(c, x - 75, y - 170, 150, 70, 4, '#fff', INK, 4);
    text(c, 'COLD', x, y - 133, { size: 36, weight: 800, color: '#0077b6' });
    for (let i = 0; i < 16; i++) {
      const dx = (i % 2 ? 1 : -1) * (20 + rnd(i) * 48), dy = i % 4 < 2 ? -232 + rnd(i + 30) * 50 : -80 + rnd(i + 30) * 62;
      fade(c, clamp(k * 16 - i), () => A.drop(c, x + dx, y + dy, 8, '#e0fbfc'));
    }
  }

  function camphor(c, x, y, t, k) {
    rr(c, x - 135, y - 10, 270, 24, 8, '#495057', INK, 5);
    const r = 46 * (1 - k * .45);
    [-70, 10, 75].forEach((dx, i) => circle(c, x + dx, y - 10 - r + (i === 1 ? -8 : 0), r, '#fdfcf7', INK, 5));
    for (let i = 0; i < 16; i++) {
      const p = (t * .22 + i / 16) % 1;
      fade(c, (1 - p) * .9, () => circle(c, x - 80 + (i % 5) * 40 + Math.sin(p * 8 + i) * 26, y - 90 - p * 250, 7, '#b5179e'));
    }
  }

  function iceCube(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    rr(c, -80, -130, 160, 130, 18, '#caf0f8', '#0096c7', 7);
    line(c, -55, -108, -55, -60, '#fff', 9);
    line(c, -35, -110, -35, -96, '#fff', 9);
    c.restore();
  }

  window.LiveClassLessons = window.LiveClassLessons || [];
  window.LiveClassLessons.push({
    id: 'matter',
    order: 2,
    title: 'States of Matter',
    subject: 'Chemistry / Basic Science',
    level: 'JSS and SS',
    blurb: 'Solids, liquids, gases, and what really happens when ice turns to steam.',
    posterBeat: 'gas',
    scenes: [
      {
        chapter: 'A block of ice',
        cast: CAST,
        draw(c, S) {
          A.room(c, S.t, '#cdeffd', '#c58b63');
          rr(c, 340, 520, 560, 40, 10, '#8d5524', INK, 6);
          rr(c, 390, 560, 34, 140, 6, '#6f4518', INK, 5); rr(c, 816, 560, 34, 140, 6, '#6f4518', INK, 5);
          ellipse(c, 620, 520, 180, 22, '#fff', INK, 5);
          iceCube(c, 620, 516, 1.35);
          if (S.on('ice') && !S.on('particles')) A.speechMark(c, 800, 260, '?', S.k('ice', 3));
          if (S.on('particles')) {
            const k = S.k('particles', 1.6);
            pop(c, 620, 230, k, () => {
              circle(c, 0, 0, 160, '#fff', INK, 9);
              for (let i = 0; i < 19; i++) {
                const col = i % 5, row = Math.floor(i / 5);
                circle(c, (col - 2) * 52 + (row % 2) * 14 - 7 + Math.sin(S.t * 14 + i) * 4,
                  (row - 1.5) * 52 + Math.cos(S.t * 17 + i * 2) * 4, 22, '#48bfe3', INK, 4);
              }
            });
            line(c, 505, 345, 575, 420, INK, 7); line(c, 735, 345, 665, 420, INK, 7);
            card(c, 950, 140, 'tiny particles, always moving', k, { size: 32, maxW: 300 });
          }
        },
        beats: [
          { k: 'ice', who: 't', say: 'Look at this block of ice. Later it can become water, and after that, steam. Is it still the same substance?', act: { t: 'point' } },
          { k: 'no', who: 'b', say: 'No, sir. Ice, water and steam look completely different!', act: { b: 'shrug' } },
          { k: 'particles', who: 't', say: 'They look different, but let us look very closely. All matter is made of tiny particles that never stop moving.', act: { t: 'explain' }, sfx: 'whoosh' },
          { k: 'water', who: 't', say: 'Ice, water and steam are all made of water particles. What changes is how those particles are arranged and how they move.', act: { t: 'open' }, face: { a: 'think', b: 'think' } },
        ],
      },
      {
        chapter: 'Solid, liquid, gas',
        cast: { t: { x: 130, y: 705, s: .95 }, a: { x: 1055, y: 710, s: .95 }, b: { x: 1195, y: 710, s: .95 } },
        draw(c, S) {
          A.studio(c, S.t);
          const state = S.k('liquid', 0, 1.6) + S.k('gas', 0, 1.6);
          jar(c, 340, 150, 440, 400, S.t, state);
          const name = S.on('gas') ? 'GAS' : S.on('liquid') ? 'LIQUID' : 'SOLID';
          card(c, 560, 90, name, 1, { size: 50, bg: S.on('gas') ? '#ffc8dd' : S.on('liquid') ? '#ade8f4' : '#ffe566' });
          const facts = S.on('gas')
            ? [['far apart', 'gas', 1], ['move freely and fast', 'gas', 2.4], ['no fixed shape or volume', 'gas2', .6]]
            : S.on('liquid')
              ? [['close together', 'liquid', 1], ['slide past one another', 'liquid', 2.6], ['fixed volume, no fixed shape', 'liquid2', .6]]
              : [['tightly packed', 'solid', 1], ['vibrate in place', 'solid', 3], ['fixed shape and volume', 'solid2', .4]];
          facts.forEach((f, i) => card(c, 960, 180 + i * 108, f[0], S.k(f[1], f[2]), { size: 30, maxW: 330 }));
          if (S.on('smell') && !S.on('q1')) {
            card(c, 560, 610, 'spreading out = diffusion', S.k('diffuse', 1), { size: 34, bg: '#ffd6a5' });
          }
        },
        beats: [
          { k: 'solid', who: 't', say: 'In a solid, the particles are packed closely in fixed positions. They cannot move about. They only vibrate.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'solid2', who: 't', say: 'That is why a stone or a block of ice keeps its own shape and volume.', act: { t: 'explain' } },
          { k: 'liquid', who: 't', say: 'In a liquid, the particles are still close together, but now they can slide past one another.', act: { t: 'point' }, sfx: 'drop' },
          { k: 'liquid2', who: 't', say: 'So a liquid keeps the same volume, but it takes the shape of its container.', act: { t: 'explain2' } },
          { k: 'gas', who: 't', say: 'In a gas, the particles are far apart and move freely in all directions at high speed.', act: { t: 'open' }, sfx: 'whoosh' },
          { k: 'gas2', who: 't', say: 'A gas has no fixed shape or volume. It spreads out to fill whatever space it has.', act: { t: 'explain' } },
          { k: 'smell', who: 'a', say: 'Is that why I can smell jollof rice from outside the kitchen?', face: { a: 'joy', b: 'joy' }, act: { a: 'explain' } },
          { k: 'diffuse', who: 't', say: 'Yes! Particles from the food spread through the air. We call that diffusion.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'q1', who: 't', say: 'Which state has a fixed volume but no fixed shape?',
            quiz: { options: ['Solid', 'Liquid', 'Gas'], answer: 1,
              why: 'A liquid keeps its volume but takes the shape of the container.' } },
        ],
      },
      {
        chapter: 'Heating and cooling',
        cast: { t: { x: 130, y: 700 }, a: { x: 1070, y: 705, s: .9 }, b: { x: 1200, y: 705, s: .9 } },
        draw(c, S) {
          A.room(c, S.t, '#ffe5d4', '#a9764f');
          const temp = S.on('sublim') ? lerp(0, 30, S.k('sublim', 0, 1.5))
            : S.on('freeze') ? lerp(30, 0, S.k('freeze', .5, 2.5))
            : S.on('cond') ? 30
            : S.on('shirt') ? lerp(100, 30, S.k('shirt', 0, 1.5))
            : S.on('boil') ? lerp(30, 100, S.k('boil', .3, 3.5))
            : S.on('melt2') ? lerp(0, 30, S.k('melt2', 3, 2))
            : lerp(-10, 0, S.k('melt', .5, 3));
          const solidNow = !S.on('melt2') || S.k('melt2', 1.5) < .5 || S.k('freeze', 1.5) > .5;
          const state = S.on('sublim') ? 2 * S.k('sublim', 1.5, 2.5)
            : S.on('freeze') ? 1 - S.k('freeze', 2.6, 1.2)
            : S.on('cond') ? 2 - S.k('cond', 1, 2)
            : S.on('boil') ? 1 + S.k('boil', 3, 1.5)
            : S.k('melt2', .8, 1.8);

          thermometer(c, 330, 520, temp);
          if (S.on('shirt') && !S.on('cond')) {
            /* a shirt drying on a line */
            line(c, 400, 170, 760, 170, '#495057', 5);
            poly(c, [[500, 172], [540, 162], [575, 178], [610, 162], [650, 172], [700, 240], [660, 262], [645, 235], [645, 380], [505, 380], [505, 235], [490, 262], [450, 240]], '#4d96ff', INK, 6);
            for (let i = 0; i < 8; i++) {
              const p = (S.t * .3 + i / 8) % 1;
              fade(c, 1 - p, () => A.drop(c, 480 + i * 27, 380 - p * 250, 7, '#ade8f4'));
            }
          } else if (S.on('sublim')) {
            camphor(c, 540, 500, S.t, S.k('sublim', 1, 5));
          } else if (S.on('cond') && !S.on('freeze')) {
            coldBottle(c, 540, 540, S.k('cond', .6, 3.5));
          } else {
            if (solidNow) {
              rr(c, 440, 480, 280, 22, 8, '#495057', INK, 5);
              iceCube(c, 580, 480, lerp(1.1, .25, S.on('freeze') ? 0 : S.k('melt2', .3, 1.6)));
            } else pot(c, 580, 470, S.t, 1, S.k('boil', 2.8));
          }
          jar(c, 710, 90, 290, 290, S.t, S.on('shirt') && !S.on('cond') ? 1.5 : state);

          const label = S.on('sublim') ? 'SUBLIMATION' : S.on('freeze') ? 'FREEZING' : S.on('cond') ? 'CONDENSATION'
            : S.on('shirt') ? 'EVAPORATION' : S.on('boil') ? 'BOILING' : S.on('melt2') ? 'MELTING' : 'HEATING';
          card(c, 470, 60, label, 1, { size: 42, bg: '#ffe566' });
          if (S.on('sublim')) card(c, 560, 650, 'camphor: solid straight to gas', S.k('sublim', 1), { size: 32, bg: '#e0c3fc' });
        },
        beats: [
          { k: 'melt', who: 't', say: 'Now let us heat the ice. The particles gain energy and vibrate more and more strongly.', act: { t: 'point' } },
          { k: 'melt2', who: 't', say: 'At zero degrees Celsius, pure ice turns into water. This change is called melting.', act: { t: 'explain' }, sfx: 'drop' },
          { k: 'boil', who: 't', say: 'Keep heating. At one hundred degrees Celsius, at normal atmospheric pressure, pure water boils and becomes steam.', act: { t: 'point' }, sfx: 'whoosh' },
          { k: 'shirt', who: 'b', say: 'But sir, my wet shirt dries without boiling!', act: { b: 'shrug' }, face: { b: 'think' } },
          { k: 'evap', who: 't', say: 'Sharp observation. That is evaporation. It happens slowly, from the surface of a liquid, even below its boiling point.', act: { t: 'explain' }, sfx: 'chime' },
          { k: 'cond', who: 't', say: 'Cool a gas and it can turn back into a liquid. That is condensation, like the droplets on a cold bottle of water.', act: { t: 'open' } },
          { k: 'freeze', who: 't', say: 'Cool water to zero degrees Celsius and it turns into ice. That is freezing.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'sublim', who: 't', say: 'And some solids, such as camphor, change straight into a gas. That is called sublimation.', act: { t: 'explain' } },
        ],
      },
      {
        chapter: 'Same particles',
        cast: CAST,
        draw(c, S) {
          A.studio(c, S.t, '#3a2d6b', '#1c1640');
          [0, 1, 2].forEach(i => {
            jar(c, 270 + i * 255, 120, 220, 260, S.t + i, i);
            card(c, 380 + i * 255, 430, ['solid', 'liquid', 'gas'][i], 1, { size: 32 });
          });
          arrow(c, 430, 500, 570, 500, '#ffb703', 12, S.k('same', 1));
          arrow(c, 690, 500, 830, 500, '#ffb703', 12, S.k('same', 1.8));
          if (S.on('same')) text(c, 'add heat', 630, 545, { size: 30, color: '#ffd166' });
          card(c, 640, 620, 'physical changes: no new substance', S.k('physical', 1), { size: 34, bg: '#b7e4c7' });
        },
        beats: [
          { k: 'same', who: 't', say: 'Notice something important. The particles did not turn into new particles, and they did not grow bigger. Only their arrangement, spacing and movement changed.', act: { t: 'open' } },
          { k: 'physical', who: 't', say: 'That is why melting, boiling, condensing and freezing are called physical changes.', act: { t: 'explain' }, sfx: 'chime' },
          { k: 'q2', who: 't', say: 'Water droplets appear on the outside of a cold bottle. Which process is this?',
            quiz: { options: ['Evaporation', 'Condensation', 'Sublimation'], answer: 1,
              why: 'Water vapour in the air cools on the bottle and condenses into droplets.' } },
          { k: 'q3', who: 't', say: 'What happens to the particles when a solid melts?',
            quiz: { options: ['They grow bigger', 'They gain energy and move more freely', 'They become a new substance'], answer: 1,
              why: 'Heating gives the particles energy, so they can break out of their fixed positions.' } },
        ],
      },
    ],
    recap: [
      'Matter is made of particles that are always moving.',
      'Solids vibrate, liquids slide, gases fly about freely.',
      'Heating: melting, evaporation and boiling.',
      'Cooling: condensation and freezing.',
    ],
  });
}());
