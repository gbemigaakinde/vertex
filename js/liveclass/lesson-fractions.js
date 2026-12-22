/* ============================================================
   Live Class lesson: Fractions
   (See lesson-photosynthesis.js for how a lesson is written.)
   ============================================================ */

(function () {
  'use strict';
  const A = window.LiveClassArt;
  const { rr, circle, ellipse, line, arrow, text, pop, fade, card, poly, frac, pie, lerp, clamp, easeInOut, INK } = A;

  const CAST = { t: { x: 140, y: 700 }, a: { x: 1040, y: 705 }, b: { x: 1185, y: 705 } };

  /* A long bar split into equal boxes; the first "n" are coloured */
  function bar(c, x, y, w, h, parts, n, color, k) {
    k = k == null ? 1 : k;
    for (let i = 0; i < parts; i++) {
      const on = i < n && k >= (i + 1) / Math.max(1, n) - .001;
      rr(c, x + i * w / parts, y, w / parts, h, 4, on ? color : '#fff', INK, 5);
    }
  }

  function table(c) {
    rr(c, 320, 600, 600, 30, 10, '#8d5524', INK, 6);
    rr(c, 370, 630, 34, 90, 6, '#6f4518', INK, 5); rr(c, 836, 630, 34, 90, 6, '#6f4518', INK, 5);
  }

  window.LiveClassLessons = window.LiveClassLessons || [];
  window.LiveClassLessons.push({
    id: 'fractions',
    order: 4,
    title: 'Fractions',
    subject: 'Mathematics',
    level: 'JSS',
    blurb: 'Share a cake, compare equal fractions and add them the right way.',
    posterBeat: 'cut',
    scenes: [
      {
        chapter: 'Sharing a cake',
        cast: CAST,
        draw(c, S) {
          A.room(c, S.t, '#ffe0e9', '#b5835a');
          table(c);
          ellipse(c, 620, 590, 230, 26, '#fff', INK, 5);
          const wrong = S.on('unequal') && !S.on('names');
          if (wrong) {
            pie(c, 620, 380, 185, 1, 0);
            [[-1.57, 0], [-1.1, 0], [.9, 0], [2.2, 0]].forEach(a => line(c, 620, 380, 620 + Math.cos(a[0]) * 185, 380 + Math.sin(a[0]) * 185, '#7f4f24', 7));
            card(c, 930, 190, 'not equal parts!', S.k('unequal', 1.2), { size: 34, bg: '#ff8fab' });
          } else if (S.on('cut')) {
            const taken = S.on('names') ? 1 : 0;
            pie(c, 620, 380, 185, 4, taken, { lift: 34 * S.k('names', .4) });
          } else pie(c, 620, 380, 185, 1, 0);
          card(c, 340, 130, '1 whole', S.on('cut') ? 0 : S.k('help', .5), { size: 36 });
          if (S.on('cut') && !S.on('unequal')) card(c, 900, 190, '4 equal parts', S.k('cut', 1), { size: 36, bg: '#b7e4c7' });
          if (S.on('names')) {
            pop(c, 930, 230, S.k('names', 1), () => {
              rr(c, -80, -120, 160, 250, 24, '#fff', INK, 6);
              frac(c, 1, 4, 0, 5, 80);
            });
            card(c, 940, 80, 'numerator', S.k('num', .5), { size: 30, bg: '#ffd6a5' });
            card(c, 940, 405, 'denominator', S.k('den', .5), { size: 30, bg: '#ade8f4' });
          }
        },
        beats: [
          { k: 'help', who: 'a', say: 'Sir, help! I have one cake and four hungry people.', act: { a: 'shrug' }, face: { a: 'sad', b: 'wow' } },
          { k: 'whole', who: 't', say: 'Then we need fractions. A fraction tells us about equal parts of a whole.', act: { t: 'wave' }, face: { a: 'joy' } },
          { k: 'cut', who: 't', say: 'Cut the cake into four equal parts. Each part is one quarter.', act: { t: 'point' }, sfx: 'chop' },
          { k: 'unequal', who: 'b', say: 'What if I cut it like this? I will take the biggest one!', act: { b: 'cheer' }, face: { b: 'joy', a: 'sad' }, sfx: 'buzz' },
          { k: 'equal', who: 't', say: 'Not so fast, Tobi. Those parts are not equal, so we cannot call them quarters.', act: { t: 'explain' }, face: { b: 'sad' } },
          { k: 'names', who: 't', say: 'Take one of the four equal parts. We write it as one over four.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'den', who: 't', say: 'The bottom number is the denominator. It tells us how many equal parts make the whole.', act: { t: 'explain' } },
          { k: 'num', who: 't', say: 'The top number is the numerator. It tells us how many of those parts we are talking about.', act: { t: 'pointUp' } },
          { k: 'q1', who: 't', say: 'A pizza is cut into eight equal slices and you eat three. What fraction did you eat?',
            quiz: { options: ['8/3', '3/5', '3/8'], answer: 2,
              why: 'Three slices out of eight equal slices is three eighths.' } },
        ],
      },
      {
        chapter: 'Equivalent fractions',
        cast: { t: { x: 130, y: 700 }, a: { x: 1060, y: 705, s: .9 }, b: { x: 1195, y: 705, s: .9 } },
        draw(c, S) {
          A.classroom(c, S.t);
          rr(c, 250, 40, 790, 450, 22, '#fdfcf7', '#8b5e34', 18);
          const rows = [[2, 1, '#ff9f1c', 'half', .4], [4, 2, '#4cc9f0', 'two', .4], [8, 4, '#80ed99', 'four', .4]];
          rows.forEach((r, i) => {
            if (!S.on(r[3])) return;
            const y = 80 + i * 125;
            pop(c, 340, y + 45, S.k(r[3], r[4]), () => frac(c, r[1], r[0], 0, 0, 46));
            fade(c, S.k(r[3], r[4]), () => bar(c, 420, y + 8, 580, 76, r[0], r[1], r[2], S.k(r[3], 1, 1)));
          });
          if (S.on('same')) {
            c.setLineDash([14, 10]); line(c, 710, 70, 710, 440, '#e63946', 7); c.setLineDash([]);
          }
          card(c, 640, 545, 'multiply top and bottom by the same number', S.k('rule', 1), { size: 30, bg: '#ffe566', maxW: 760 });
        },
        beats: [
          { k: 'half', who: 't', say: 'Look at this bar. It is cut into two equal parts, and one is shaded. That is one half.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'two', who: 't', say: 'Now cut it into four equal parts and shade two. That is two quarters.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'four', who: 't', say: 'Cut it into eight and shade four. That is four eighths.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'same', who: 'a', say: 'The shaded parts are all the same length!', face: { a: 'wow', b: 'wow' }, act: { a: 'cheer' }, sfx: 'chime' },
          { k: 'equiv', who: 't', say: 'Yes. One half, two quarters and four eighths are equal in value. We call them equivalent fractions.', act: { t: 'open' } },
          { k: 'rule', who: 't', say: 'To make one, multiply the top and the bottom by the same number, as long as that number is not zero.', act: { t: 'explain' } },
          { k: 'q2', who: 't', say: 'Which fraction is equivalent to two thirds?',
            quiz: { options: ['4/6', '3/4', '4/5'], answer: 0,
              why: 'Multiply the top and bottom of two thirds by two and you get four sixths.' } },
        ],
      },
      {
        chapter: 'Adding fractions',
        cast: { t: { x: 130, y: 700 }, a: { x: 1060, y: 705, s: .9 }, b: { x: 1195, y: 705, s: .9 } },
        draw(c, S) {
          A.studio(c, S.t, '#264653', '#132a33');
          const eq = (parts, y, k, color) => {
            /* parts: list of [n, d] fractions and '+' or '=' signs */
            let x = 640 - (parts.length - 1) * 62;
            parts.forEach((p, i) => {
              pop(c, x + i * 124, y, clamp(k * (parts.length) - i), () => {
                if (typeof p === 'string') text(c, p, 0, 0, { size: 62, weight: 800, color: '#fff' });
                else frac(c, p[0], p[1], 0, 0, 56, color || '#fff');
              });
            });
          };
          if (!S.on('diff')) {
            eq([[1, 5], '+', [2, 5], '=', [3, 5]], 160, S.k('same', 1, 3));
            fade(c, S.k('same', .5), () => {
              bar(c, 340, 320, 600, 100, 5, S.k('same', 3.5) > 0 ? 3 : 1, '#ff9f1c');
            });
            if (S.on('mistake') && !S.on('keep')) {
              card(c, 640, 530, '1/5 + 2/5 = 3/10 ?', S.k('mistake', .5), { size: 44, bg: '#ff8fab' });
            }
            card(c, 640, 530, 'add the tops, keep the bottom', S.k('keep', 1), { size: 36, bg: '#b7e4c7', maxW: 700 });
          } else if (!S.on('third')) {
            eq([[1, 2], '+', [1, 4]], 110, S.k('diff', .5, 2));
            fade(c, S.k('diff', 1), () => {
              const split = S.on('change');
              bar(c, 340, 230, 600, 80, split ? 4 : 2, split ? 2 : 1, '#ff9f1c');
              bar(c, 340, 330, 600, 80, 4, 1, '#4cc9f0');
            });
            if (S.on('change')) eq([[2, 4], '+', [1, 4], '=', [3, 4]], 530, S.k('change', 1.5, 3), '#ffe566');
          } else {
            eq([[1, 3], '+', [1, 4]], 110, S.k('third', .5, 2));
            card(c, 640, 245, 'common denominator: 12', S.k('third', 3), { size: 34, bg: '#ffe566', maxW: 600 });
            fade(c, S.k('twelve', .3), () => {
              bar(c, 340, 330, 600, 70, 12, 4, '#ff9f1c');
              bar(c, 340, 420, 600, 70, 12, 3, '#4cc9f0');
            });
            if (S.on('twelve')) eq([[4, 12], '+', [3, 12], '=', [7, 12]], 590, S.k('twelve', 2, 3), '#ffe566');
          }
        },
        beats: [
          { k: 'same', who: 't', say: 'Now we add. When the denominators are the same, one fifth plus two fifths gives three fifths.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'mistake', who: 'b', say: 'Sir, I added the bottoms too and got three tenths.', face: { b: 'think' }, act: { b: 'explain' } },
          { k: 'keep', who: 't', say: 'That is a very common mistake. The denominator only names the size of the pieces. Add the top numbers and keep the bottom.', act: { t: 'explain' }, sfx: 'buzz' },
          { k: 'diff', who: 't', say: 'What about one half plus one quarter? These pieces are different sizes.', act: { t: 'shrug' }, face: { a: 'think', b: 'think' } },
          { k: 'change', who: 't', say: 'So we change one half into two quarters. Now the pieces match, and the answer is three quarters.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'third', who: 't', say: 'One more. For one third plus one quarter, we need a number that both three and four divide into. That is twelve.', act: { t: 'explain' } },
          { k: 'twelve', who: 't', say: 'One third is four twelfths. One quarter is three twelfths. Together they make seven twelfths.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'q3', who: 't', say: 'Your turn. What is one half plus one third?',
            quiz: { options: ['2/5', '5/6', '1/6'], answer: 1,
              why: 'Change them to sixths. Three sixths plus two sixths is five sixths.' } },
        ],
      },
    ],
    recap: [
      'A fraction describes equal parts of a whole.',
      'Numerator on top, denominator below.',
      'Equivalent fractions have the same value.',
      'Make the denominators match before adding.',
    ],
  });
}());
