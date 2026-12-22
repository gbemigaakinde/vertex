/* ============================================================
   Live Class lesson: Photosynthesis
   ============================================================
   HOW A LESSON IS WRITTEN
     scenes  -> the "shots" of the video
     beats   -> one spoken line (or quiz) inside a scene
     k       -> the beat's name. The drawing code uses it to decide
                when something should appear:  S.k('water') goes
                from 0 to 1 just after the "water" line starts.
     who     -> 't' Master Timothy, 'a' Ada, 'b' Tobi
   To change what is said, edit the "say" text only.
   ============================================================ */

(function () {
  'use strict';
  const A = window.LiveClassArt;
  const { rr, circle, ellipse, line, arrow, text, pop, fade, card, poly, lerp, clamp, easeInOut, rnd, INK } = A;

  const CAST = {
    t: { x: 140, y: 700 }, a: { x: 1040, y: 705 }, b: { x: 1185, y: 705 },
  };

  /* A potted plant with roots that can be seen through the soil */
  function plant(c, x, y, t, o) {
    o = o || {};
    /* pot (cut open so we can see the roots) */
    poly(c, [[x - 120, y - 130], [x + 120, y - 130], [x + 90, y + 20], [x - 90, y + 20]], '#8d5b3a', INK, 6);
    rr(c, x - 135, y - 150, 270, 30, 8, '#e07a5f', INK, 5);
    [[-55, 70], [-25, 110], [15, 95], [50, 65]].forEach(([dx, len], i) => {
      c.beginPath(); c.moveTo(x, y - 122);
      c.quadraticCurveTo(x + dx * .5, y - 80, x + dx, y - 122 + len);
      c.strokeStyle = '#f2dcb3'; c.lineWidth = 7 - i % 2 * 2; c.lineCap = 'round'; c.stroke();
    });
    const sway = Math.sin(t * 1.6) * 5;
    c.beginPath(); c.moveTo(x, y - 135);
    c.quadraticCurveTo(x - 12, y - 250, x + sway, y - 390);
    c.strokeStyle = '#2d6a4f'; c.lineWidth = 18; c.lineCap = 'round'; c.stroke();
    const glow = o.glow || 0;
    [[-6, -205, 170, 3.55], [-4, -250, 185, -.42], [0, -310, 150, 3.7], [sway, -385, 140, -.95]].forEach((L, i) => {
      A.leafShape(c, x + L[0], y + L[1], L[2], L[2] * .36, L[3] + Math.sin(t * 1.6 + i) * .04, glow > .5 ? '#80ed99' : '#52b788');
    });
  }

  function molecule(c, x, y, label, color, r) {
    r = r || 34;
    circle(c, x, y, r, color, INK, 4);
    text(c, label, x, y + 2, { size: r * .68, weight: 800 });
  }

  function chloroplast(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 0, 90, 52, '#40916c', '#1b4332', 6);
    for (let i = -1; i <= 1; i++) {
      for (let j = 0; j < 4; j++) rr(c, i * 46 - 17, 16 - j * 13, 34, 10, 5, '#95d5b2', '#1b4332', 2.5);
    }
    c.restore();
  }

  window.LiveClassLessons = window.LiveClassLessons || [];
  window.LiveClassLessons.push({
    id: 'photosynthesis',
    order: 1,
    title: 'Photosynthesis',
    subject: 'Biology',
    level: 'JSS and SS',
    blurb: 'How a green plant makes its own food, and why we depend on it.',
    posterBeat: 'light',
    scenes: [
      /* ─────────────── 1. The question ─────────────── */
      {
        chapter: 'What do plants eat?',
        cast: CAST,
        draw(c, S) {
          A.garden(c, S.t);
          plant(c, 620, 660, S.t, { glow: S.k('think', 2.2) });
          fade(c, 1 - S.k('name'), () => {
            A.speechMark(c, 820, 300, '?', S.k('hello', 3), '#ffd166');
          });
          if (S.on('tobi') && !S.on('name')) {
            card(c, 930, 190, 'Plants eat soil?', S.k('tobi', .6));
            const x = S.k('think', .8);
            if (x > 0) {
              line(c, 790, 140, lerp(790, 1070, x), lerp(140, 240, x), '#e63946', 14);
              line(c, 1070, 140, lerp(1070, 790, x), lerp(140, 240, x), '#e63946', 14);
            }
          }
          if (S.on('name')) {
            card(c, 390, 130, 'PHOTO', S.k('name', 1.4), { size: 52, bg: '#ffd60a' });
            text(c, '+', 620, 130, { size: 64, weight: 800, color: INK });
            card(c, 860, 130, 'SYNTHESIS', S.k('name', 3), { size: 52, bg: '#95d5b2' });
            card(c, 390, 230, 'light', S.k('name', 2.2), { size: 32 });
            card(c, 860, 230, 'putting together', S.k('name', 3.8), { size: 32 });
          }
        },
        beats: [
          { k: 'hello', who: 't', say: 'Hello, everyone! Welcome to class. Today we will find out how a green plant gets its food.', act: { t: 'wave' }, face: { a: 'joy', b: 'joy' } },
          { k: 'tobi', who: 'b', say: 'That is easy, sir. Plants eat soil!', act: { b: 'cheer' }, sfx: 'pop' },
          { k: 'ada', who: 'a', say: 'But Tobi, if a plant ate the soil, every flowerpot would soon be empty.', face: { b: 'wow' } },
          { k: 'think', who: 't', say: 'Good thinking, Ada. A plant does not eat soil. It makes its own food, mostly inside its leaves.', act: { t: 'point' }, sfx: 'buzz' },
          { k: 'name', who: 't', say: 'We call this process photosynthesis. Photo means light, and synthesis means putting things together.', sfx: 'chime' },
        ],
      },

      /* ─────────────── 2. Ingredients ─────────────── */
      {
        chapter: 'What the plant needs',
        cast: CAST,
        draw(c, S) {
          A.garden(c, S.t);
          pop(c, 370, 140, S.k('light'), () => A.sun(c, 0, 0, 62, S.t, true));
          plant(c, 620, 660, S.t, { glow: S.k('chl', .5) });

          /* light rays */
          const lk = S.k('light', .8, 1);
          if (lk > 0) {
            for (let i = 0; i < 3; i++) {
              const sx = 430 + i * 14, sy = 185 + i * 30, ex = 545 + i * 26, ey = 280 + i * 55;
              c.setLineDash([18, 14]); c.lineDashOffset = -S.t * 60;
              line(c, sx, sy, lerp(sx, ex, lk), lerp(sy, ey, lk), '#ffb703', 8);
              c.setLineDash([]);
            }
            card(c, 190, 250, 'Light energy', S.k('light', 1.2), { size: 34, bg: '#ffe566' });
          }
          /* water rising from the roots */
          if (S.on('water')) {
            for (let i = 0; i < 7; i++) {
              const p = (S.since('water') * .28 + i / 7) % 1;
              const y = lerp(625, 300, p), x = 620 - Math.sin(p * 2.6) * 7;
              fade(c, clamp(S.since('water') - i * .15) , () => A.drop(c, x, y, 9));
            }
            card(c, 375, 560, 'Water goes up the xylem', S.k('water', 1.5), { size: 30, bg: '#ade8f4', maxW: 210 });
          }
          /* carbon dioxide drifting into a leaf */
          if (S.on('co2')) {
            for (let i = 0; i < 4; i++) {
              const p = (S.since('co2') * .22 + i / 4) % 1;
              fade(c, clamp(S.since('co2') - i * .3) * clamp((1 - p) * 4), () =>
                molecule(c, lerp(990, 730, p), lerp(270, 392, p) + Math.sin(p * 9 + i) * 18, 'CO₂', '#dee2e6', 32));
            }
            card(c, 950, 130, 'Carbon dioxide', S.k('co2', 1), { size: 34 });
            card(c, 1000, 200, 'enters by the stomata', S.k('co2', 3.2), { size: 28 });
          }
          if (S.on('chl')) card(c, 340, 400, 'Chlorophyll traps light', S.k('chl', 1), { size: 30, bg: '#b7e4c7', maxW: 260 });
        },
        beats: [
          { k: 'need', who: 't', say: 'To make food, a plant needs three things from around it, and one special helper inside it.', act: { t: 'explain' } },
          { k: 'light', who: 't', say: 'First, light energy. In nature, it comes from the sun.', act: { t: 'pointUp' }, sfx: 'pop' },
          { k: 'water', who: 't', say: 'Second, water. The roots absorb it from the soil, and tubes called xylem carry it up the stem.', act: { t: 'point' }, sfx: 'drop' },
          { k: 'co2', who: 't', say: 'Third, carbon dioxide gas from the air. It enters through tiny holes, mostly under the leaf, called stomata.', act: { t: 'explain' }, sfx: 'pop' },
          { k: 'helper', who: 'a', say: 'And what is the helper inside the plant, sir?', face: { a: 'think' }, act: { a: 'think' } },
          { k: 'chl', who: 't', say: 'It is a green pigment called chlorophyll. Its job is to trap the light energy.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'q1', who: 't', say: 'Quick check. Through which tiny openings does carbon dioxide enter a leaf?',
            quiz: { options: ['Xylem vessels', 'Stomata', 'Root hairs'], answer: 1,
              why: 'Carbon dioxide enters through the stomata, the tiny pores on the leaf.' } },
        ],
      },

      /* ─────────────── 3. Inside a leaf ─────────────── */
      {
        chapter: 'Inside a leaf',
        cast: { t: { x: 130, y: 705, s: .95 }, a: { x: 1060, y: 710, s: .95 }, b: { x: 1195, y: 710, s: .95 } },
        draw(c, S) {
          A.studio(c, S.t, '#1b4332', '#081c15');
          const zoom = S.k('cells', 0, 1.6);
          /* the leaf grows until we are "inside" it */
          fade(c, 1 - zoom, () => {
            c.save(); c.translate(610, 340);
            const s = 1 + easeInOut(S.k('zoom', .3, 3)) * .8 + zoom * 3;
            c.scale(s, s);
            A.leafShape(c, -200, 40, 400, 150, -.18);
            c.restore();
          });
          fade(c, zoom * (1 - S.k('reflect', 0, .8) * .0), () => {
            rr(c, 300, 90, 600, 470, 70, '#d8f3dc', '#52b788', 18);
            circle(c, 730, 240, 62, '#c8b6ff', INK, 5);
            text(c, 'nucleus', 730, 240, { size: 25, weight: 800 });
            const big = easeInOut(S.k('chloro', .2, 1.2));
            [[420, 190], [560, 150], [400, 340], [800, 390], [640, 470], [470, 470], [810, 480]].forEach((p, i) => {
              chloroplast(c, p[0] + Math.sin(S.t * .8 + i) * 12, p[1] + Math.cos(S.t * .7 + i * 2) * 9, .55, S.t);
            });
            chloroplast(c, lerp(580, 600, big), lerp(300, 325, big), lerp(.55, 2, big), S.t);
          });
          card(c, 600, 52, 'A leaf cell', S.k('cells', 1), { size: 34 });
          if (S.on('chloro')) card(c, 600, 500, 'Chloroplast (holds chlorophyll)', S.k('chloro', 1.2), { size: 32, bg: '#b7e4c7' });
          if (S.on('reflect')) {
            const k1 = S.k('reflect', .6, 1), k2 = S.k('reflect', 2, 1), k3 = S.k('reflect', 3.6, 1);
            arrow(c, 250, 110, 470, 270, '#ff4d6d', 16, k1);
            arrow(c, 250, 210, 450, 310, '#4895ef', 16, k2);
            arrow(c, 720, 260, 970, 110, '#38b000', 16, k3);
            card(c, 150, 90, 'red light', k1, { size: 28, bg: '#ffccd5' });
            card(c, 150, 200, 'blue light', k2, { size: 28, bg: '#cfe1ff' });
            card(c, 1080, 100, 'green bounces off', k3, { size: 28, bg: '#ccff99' });
          }
        },
        beats: [
          { k: 'zoom', who: 't', say: 'Now let us shrink down and travel inside a leaf.', act: { t: 'open' }, face: { a: 'wow', b: 'wow' }, sfx: 'whoosh' },
          { k: 'cells', who: 't', say: 'A leaf is made of many small cells. Look at the green discs moving inside this one.', act: { t: 'point' } },
          { k: 'chloro', who: 't', say: 'These are chloroplasts. They contain chlorophyll, and this is where photosynthesis happens.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'green', who: 'b', say: 'Is that why leaves look green?', face: { b: 'think' } },
          { k: 'reflect', who: 't', say: 'Yes! Chlorophyll absorbs mostly red and blue light. It reflects much of the green, so green is what reaches your eyes.', act: { t: 'explain' }, sfx: 'chime' },
        ],
      },

      /* ─────────────── 4. The equation ─────────────── */
      {
        chapter: 'The equation',
        cast: { t: { x: 200, y: 700 }, a: { x: 1030, y: 705 }, b: { x: 1180, y: 705 } },
        draw(c, S) {
          A.classroom(c, S.t);
          rr(c, 120, 40, 1040, 400, 22, '#1f6f5c', '#8b5e34', 18);
          const W_ = '#fdfcf7';
          text(c, 'Photosynthesis', 640, 95, { size: 40, weight: 800, color: '#ffe566' });
          const part = (str, x, y, k, color) => pop(c, x, y, k, () => text(c, str, 0, 0, { size: 54, weight: 800, color: color || W_ }));
          part('6CO₂', 270, 200, S.k('eq1', .2));
          part('+', 400, 200, S.k('eq1', 1.4));
          part('6H₂O', 530, 200, S.k('eq1', 1.8));
          arrow(c, 630, 205, 840, 205, W_, 9, S.k('eq2', .2, .9));
          part('light', 730, 165, S.k('eq2', .9), '#ffe566');
          part('chlorophyll', 730, 250, S.k('eq2', 1.8), '#95d5b2');
          part('C₆H₁₂O₆', 455, 350, S.k('eq3', .5));
          part('+', 660, 350, S.k('eq3', 2));
          part('6O₂', 790, 350, S.k('eq3', 2.4));
          fade(c, S.k('eq3', .5), () => arrow(c, 185, 350, 290, 350, W_, 9, 1));
          if (S.on('eq3') && !S.on('count')) {
            text(c, 'glucose', 455, 405, { size: 28, color: '#ffd6a5' });
            text(c, 'oxygen', 790, 405, { size: 28, color: '#ade8f4' });
          }
          if (S.on('count')) {
            ['C: 6 and 6', 'O: 18 and 18', 'H: 12 and 12'].forEach((s, i) =>
              card(c, 390 + i * 250, 410, s, S.k('count', 1 + i * 1.3), { size: 30, bg: '#ffe566' }));
          }
        },
        beats: [
          { k: 'eq0', who: 't', say: 'Scientists write the whole process as an equation. Let us build it on the board.', act: { t: 'pointUp' } },
          { k: 'eq1', who: 't', say: 'Six molecules of carbon dioxide, plus six molecules of water,', act: { t: 'pointUp' }, sfx: 'pop' },
          { k: 'eq2', who: 't', say: 'in the presence of light energy and chlorophyll,', act: { t: 'explain' } },
          { k: 'eq3', who: 't', say: 'produce one molecule of glucose and six molecules of oxygen.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'count', who: 't', say: 'Count the atoms. Six carbon, eighteen oxygen and twelve hydrogen on each side. Nothing is lost. The atoms are simply rearranged.', act: { t: 'open' }, face: { a: 'think', b: 'think' } },
        ],
      },

      /* ─────────────── 5. The products ─────────────── */
      {
        chapter: 'Food and oxygen',
        cast: CAST,
        draw(c, S) {
          A.garden(c, S.t);
          plant(c, 540, 660, S.t, {});
          if (S.on('glu') && !S.on('starch')) {
            card(c, 540, 130, 'Glucose = the plant\'s food', S.k('glu', .8), { size: 38, bg: '#ffd6a5' });
            card(c, 260, 260, 'energy', S.k('glu', 3), { size: 32 });
            card(c, 820, 260, 'growth', S.k('glu', 3.8), { size: 32 });
          }
          if (S.on('starch') && !S.on('oxy')) {
            /* yam and cassava */
            pop(c, 790, 560, S.k('starch', .8), () => {
              ellipse(c, 0, 0, 120, 55, '#7f5539', INK, 6, -.2);
              for (let i = 0; i < 9; i++) circle(c, -80 + i * 20, -10 + (i % 3) * 14, 3, '#3d2817');
            });
            pop(c, 805, 650, S.k('starch', 1.6), () => ellipse(c, 0, 0, 130, 34, '#9c6644', INK, 6, .08));
            card(c, 810, 440, 'stored as starch', S.k('starch', .5), { size: 32 });
          }
          if (S.on('iodine') && !S.on('oxy')) {
            const d = S.k('iodine', 2.6, 1.4);
            card(c, 930, 160, 'Iodine test', S.k('iodine', .3), { size: 34 });
            pop(c, 850, 270, S.k('iodine', .6), () => {
              A.leafShape(c, -20, 0, 190, 70, -.15, '#d9c27a');
              fade(c, d, () => A.leafShape(c, -20, 0, 190, 70, -.15, '#22285c'));
            });
            const fall = (S.since('iodine') * 1.3) % 1;
            if (S.k('iodine', 1.2) > 0 && d < 1) A.drop(c, 920, lerp(195, 255, fall), 10, '#b5651d');
          }
          if (S.on('oxy')) {
            for (let i = 0; i < 6; i++) {
              const p = (S.since('oxy') * .16 + i / 6) % 1;
              fade(c, clamp(S.since('oxy') - i * .3) * clamp((1 - p) * 3), () =>
                molecule(c, lerp(610, 1010 + (i % 2) * 90, p), lerp(330, 190 + (i % 3) * 90, p) + Math.sin(p * 8 + i) * 15, 'O₂', '#90e0ef', 30));
            }
            card(c, 880, 110, 'Oxygen for us to breathe', S.k('oxy', .6), { size: 34, bg: '#ade8f4' });
          }
        },
        beats: [
          { k: 'glu', who: 't', say: 'Glucose is food. The plant uses some of it straight away, for energy and for growth.', act: { t: 'explain' }, sfx: 'pop' },
          { k: 'starch', who: 't', say: 'Much of the extra is stored as starch. Yam, cassava and potatoes are full of stored starch.', act: { t: 'point' } },
          { k: 'iodine', who: 't', say: 'In the laboratory, we test a leaf for starch with iodine solution. If it turns blue black, starch is present.', act: { t: 'point' }, sfx: 'drop' },
          { k: 'oxy', who: 'a', say: 'And the oxygen goes out into the air!', act: { a: 'cheer' }, face: { a: 'joy' }, sfx: 'whoosh' },
          { k: 'breathe', who: 't', say: 'Exactly. You, Tobi and all the animals depend on it. So when we care for plants, we care for ourselves.', act: { t: 'open' } },
          { k: 'q2', who: 't', say: 'Your turn. Which gas does a plant give out during photosynthesis?',
            quiz: { options: ['Carbon dioxide', 'Nitrogen', 'Oxygen'], answer: 2,
              why: 'Plants take in carbon dioxide and give out oxygen during photosynthesis.' } },
          { k: 'q3', who: 't', say: 'A plant is kept in a dark cupboard for several days. What happens?',
            quiz: { options: ['It makes food faster', 'It cannot make food without light', 'It turns soil into food'], answer: 1,
              why: 'Without light energy, photosynthesis stops. The plant uses up its stored food and weakens.' } },
        ],
      },
    ],
    recap: [
      'Photosynthesis is how green plants make food.',
      'It needs light, water, carbon dioxide and chlorophyll.',
      'It happens in the chloroplasts.',
      'It produces glucose and oxygen.',
    ],
  });
}());
