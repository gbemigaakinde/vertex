/* ============================================================
   Live Class lesson: Newton's Laws of Motion
   (See lesson-photosynthesis.js for how a lesson is written.)
   ============================================================ */

(function () {
  'use strict';
  const A = window.LiveClassArt;
  const { rr, circle, ellipse, line, arrow, text, pop, fade, card, poly, lerp, clamp, easeInOut, easeOut, rnd, INK } = A;

  const CAST = { t: { x: 140, y: 700 }, a: { x: 1040, y: 705 }, b: { x: 1185, y: 705 } };

  function wheel(c, x, y, r, rot) {
    circle(c, x, y, r, '#343a40', INK, 5);
    circle(c, x, y, r * .45, '#ced4da', INK, 3);
    for (let i = 0; i < 3; i++) {
      const a = rot + i * Math.PI / 3;
      line(c, x - Math.cos(a) * r * .42, y - Math.sin(a) * r * .42, x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42, INK, 3);
    }
  }

  function danfo(c, x, y, rot, lean) {
    rr(c, x - 260, y - 230, 520, 190, 34, '#ffc300', INK, 7);
    rr(c, x - 260, y - 118, 520, 16, 2, INK);
    rr(c, x - 260, y - 88, 520, 16, 2, INK);
    for (let i = 0; i < 4; i++) {
      const wx = x - 232 + i * 118;
      rr(c, wx, y - 212, 100, 82, 12, '#bde0fe', INK, 5);
      /* a passenger whose head and body lean when the bus brakes */
      c.save(); c.translate(wx + 48, y - 132); c.rotate(lean * .55);
      rr(c, -18, -32, 36, 34, 12, ['#e63946', '#2a9d8f', '#8338ec', '#fb8500'][i], INK, 3);
      circle(c, 0, -47, 19, i % 2 ? '#8d5a3b' : '#6f4518', INK, 3);
      c.restore();
    }
    wheel(c, x - 160, y - 38, 46, rot); wheel(c, x + 165, y - 38, 46, rot);
  }

  function barrow(c, x, y, load, rot) {
    for (let i = 0; i < load; i++) {
      rr(c, x - 75 + (i % 3) * 52 + (Math.floor(i / 3) % 2) * 14, y - 135 - Math.floor(i / 3) * 34, 50, 32, 4, '#c8553d', INK, 4);
    }
    line(c, x - 150, y - 112, x - 60, y - 68, INK, 11);
    poly(c, [[x - 105, y - 105], [x + 105, y - 105], [x + 62, y - 45], [x - 62, y - 45]], '#2a9d8f', INK, 6);
    line(c, x - 45, y - 45, x - 70, y - 4, INK, 9);
    wheel(c, x + 68, y - 30, 30, rot);
  }

  function rocket(c, x, y, t, thrust) {
    for (let i = 0; i < 14; i++) {
      const p = (t * 1.3 + i / 14) % 1;
      fade(c, thrust * (1 - p), () =>
        circle(c, x + Math.sin(i * 9) * 46 * p, y + 90 + p * 190, 16 + p * 26, p < .3 ? '#ffd60a' : p < .6 ? '#fb8500' : '#adb5bd'));
    }
    poly(c, [[x - 46, y + 20], [x - 95, y + 95], [x - 40, y + 70]], '#e63946', INK, 5);
    poly(c, [[x + 46, y + 20], [x + 95, y + 95], [x + 40, y + 70]], '#e63946', INK, 5);
    c.beginPath(); c.moveTo(x, y - 140);
    c.bezierCurveTo(x + 75, y - 80, x + 55, y + 60, x + 40, y + 85);
    c.lineTo(x - 40, y + 85);
    c.bezierCurveTo(x - 55, y + 60, x - 75, y - 80, x, y - 140);
    A.paint(c, '#f8f9fa', INK, 6);
    circle(c, x, y - 40, 26, '#4cc9f0', INK, 6);
  }

  window.LiveClassLessons = window.LiveClassLessons || [];
  window.LiveClassLessons.push({
    id: 'forces',
    order: 3,
    title: 'Newton\'s Laws of Motion',
    subject: 'Physics',
    level: 'SS',
    blurb: 'Footballs, danfo buses, wheelbarrows and rockets explain the three laws.',
    posterBeat: 'kick',
    scenes: [
      {
        chapter: 'Push and pull',
        cast: CAST,
        draw(c, S) {
          A.pitch(c, S.t);
          A.ball(c, 620, 630, 60, 0);
          card(c, 640, 120, 'Force = a push or a pull', S.k('force', .8), { size: 44, bg: '#ffe566' });
          arrow(c, 400, 630, 545, 630, '#e63946', 22, S.k('force', 2));
          card(c, 450, 550, 'push', S.k('force', 2.3), { size: 32 });
          card(c, 640, 240, 'measured in newtons (N)', S.k('unit', .8), { size: 36 });
        },
        beats: [
          { k: 'hi', who: 't', say: 'Good day, class! Why do things start moving, stop, or change direction? Sir Isaac Newton explained it with three laws.', act: { t: 'wave' }, face: { a: 'joy', b: 'joy' } },
          { k: 'force', who: 't', say: 'First, one key word. A force is a push or a pull.', act: { t: 'point' }, sfx: 'pop' },
          { k: 'unit', who: 't', say: 'We measure force in newtons, written with a capital N.', act: { t: 'explain' } },
        ],
      },
      {
        chapter: 'First law: inertia',
        cast: { t: { x: 140, y: 700 }, a: { x: 1060, y: 705, s: .9 }, b: { x: 300, y: 705, s: .9, from: 1190, at: 'kick', dur: 1.1 } },
        draw(c, S) {
          if (S.on('bus')) {
            /* the bus cruises, then slows to a stop over 0.8 seconds */
            const s = S.since('bus');
            const brakeAt = S.on('brake') ? s - S.since('brake') + .9 : Infinity;
            const u = clamp((s - brakeAt) / .8);
            const dist = 420 * Math.min(s, brakeAt) + 420 * .8 * (u - u * u / 2);
            A.road(c, dist / 420, 420);
            const lean = S.on('brake') ? Math.sin(clamp((S.since('brake') - .9) * 1.1) * Math.PI) * .9 : 0;
            danfo(c, 640, 640, dist * .02, lean);
            card(c, 640, 160, 'brakes!', S.k('brake', .9), { size: 46, bg: '#ff8fab' });
            card(c, 640, 270, 'your body keeps going forward', S.k('brake', 2.2), { size: 34 });
            return;
          }
          A.pitch(c, S.t);
          const t = S.on('kick') ? Math.max(0, S.since('kick') - 1.1) : 0;
          const d = 470 * (1 - Math.pow(1 - clamp(t / 4), 2));      /* slows down like friction */
          A.ball(c, 410 + d, 642, 48, d / 48);
          card(c, 640, 100, 'Law 1', S.k('law1', .3), { size: 42, bg: '#ffe566' });
          card(c, 640, 210, 'No unbalanced force, no change in motion', S.k('law1', 1.4), { size: 34, maxW: 700 });
          if (S.on('stop')) {
            arrow(c, 950, 555, 790, 555, '#e63946', 18, S.k('friction', 1));
            card(c, 790, 475, 'friction + air resistance', S.k('friction', 1.4), { size: 30, maxW: 360 });
          }
          card(c, 640, 330, 'INERTIA: resisting a change in motion', S.k('inertia', 1), { size: 32, bg: '#b7e4c7', maxW: 720 });
        },
        beats: [
          { k: 'law1', who: 't', say: 'Law one. A body stays at rest, or keeps moving at a steady speed in a straight line, unless an unbalanced force acts on it.', act: { t: 'point' }, sfx: 'chime' },
          { k: 'kick', who: 'b', say: 'So the ball will wait there until I kick it. Watch me!', act: { b: 'cheer' }, sfx: 'kick' },
          { k: 'stop', who: 'a', say: 'But the ball slowed down and stopped by itself!', face: { a: 'think' }, act: { a: 'think' } },
          { k: 'friction', who: 't', say: 'Not by itself. Friction from the grass, and a little air resistance, pushed against its motion.', act: { t: 'explain' }, sfx: 'pop' },
          { k: 'inertia', who: 't', say: 'This tendency of a body to resist any change in its motion is called inertia.', act: { t: 'open' } },
          { k: 'bus', who: 't', say: 'Now think about a danfo moving along the road.', act: { t: 'point' }, sfx: 'whoosh' },
          { k: 'brake', who: 't', say: 'When the driver brakes suddenly, the bus stops, but your body tends to keep moving. That is why seat belts matter.', act: { t: 'explain' }, sfx: 'screech' },
          { k: 'q1', who: 't', say: 'Why do passengers lurch forward when a bus stops suddenly?',
            quiz: { options: ['Because of inertia', 'Because gravity increases', 'Because the bus pushes them forward'], answer: 0,
              why: 'Their bodies tend to continue in motion. That is inertia.' } },
        ],
      },
      {
        chapter: 'Second law: F = ma',
        cast: { t: { x: 130, y: 700 }, a: { x: 1070, y: 705, s: .9 }, b: { x: 1200, y: 705, s: .9 } },
        draw(c, S) {
          A.pitch(c, S.t);
          if (!S.on('sum')) {
            const roll = S.on('same') ? Math.max(0, S.since('same') - 1.5) : 0;
            const fastX = 390 + Math.min(360, 75 * roll * roll), slowX = 390 + Math.min(360, 22 * roll * roll);
            const two = S.on('same');
            barrow(c, two ? fastX : 420, two ? 525 : 660, 1, (two ? fastX : 420) / 30);
            if (two) {
              barrow(c, slowX, 705, 6, slowX / 30);
              card(c, fastX, 355, 'small mass: speeds up fast', S.k('same', 1), { size: 28 });
              arrow(c, fastX - 240, 465, fastX - 140, 465, '#e63946', 16, S.k('same', .8));
              arrow(c, slowX - 240, 655, slowX - 140, 655, '#e63946', 16, S.k('same', .8));
            }
          }
          card(c, 640, 80, 'Law 2', S.k('law2', .2), { size: 42, bg: '#ffe566' });
          card(c, 640, 190, 'F = m × a', S.k('fma', .6), { size: 72, bg: '#fff' });
          if (S.on('fma') && !S.on('sum')) card(c, 640, 290, 'force (N) = mass (kg) × acceleration (m/s²)', S.k('fma', 2), { size: 28, maxW: 800 });
          if (S.on('sum')) {
            rr(c, 440, 520, 190, 150, 14, '#bc6c25', INK, 7);
            text(c, '4 kg', 535, 595, { size: 46, weight: 800, color: '#fff' });
            arrow(c, 260, 595, 430, 595, '#e63946', 24, S.k('sum', 1));
            card(c, 300, 520, '20 N', S.k('sum', 1.2), { size: 36 });
            card(c, 850, 480, 'a = F ÷ m', S.k('work', .5), { size: 40 });
            card(c, 850, 575, 'a = 20 ÷ 4', S.k('work', 2.2), { size: 40 });
            card(c, 850, 670, 'a = 5 m/s²', S.k('work', 3.8), { size: 40, bg: '#b7e4c7' });
          }
        },
        beats: [
          { k: 'law2', who: 't', say: 'Law two. The more force you apply to a body, the more it accelerates. The more mass it has, the less it accelerates.', act: { t: 'explain' }, sfx: 'chime' },
          { k: 'same', who: 't', say: 'Push an empty wheelbarrow and a loaded one with the same force. The empty one speeds up much faster.', act: { t: 'push' }, face: { a: 'wow', b: 'wow' }, sfx: 'whoosh' },
          { k: 'fma', who: 't', say: 'In short, force equals mass times acceleration.', act: { t: 'pointUp' }, sfx: 'pop' },
          { k: 'sum', who: 't', say: 'A force of twenty newtons acts on a four kilogram box on a smooth floor.', act: { t: 'point' } },
          { k: 'q2', who: 't', say: 'What is the acceleration of the box?',
            quiz: { options: ['80 m/s²', '5 m/s²', '24 m/s²'], answer: 1,
              why: 'Acceleration is force divided by mass. Twenty divided by four is five metres per second squared.' } },
          { k: 'work', who: 't', say: 'Here is the working. Acceleration equals force divided by mass. Twenty divided by four gives five metres per second squared.', act: { t: 'explain' } },
        ],
      },
      {
        chapter: 'Third law: action and reaction',
        cast: {
          t: { x: 130, y: 700 },
          a: { x: 1040, y: 705, s: .9, hide: S => S.on('skate') && !S.on('rocket') },
          b: { x: 1190, y: 705, s: .9, hide: S => S.on('walk') },
        },
        draw(c, S) {
          if (S.on('rocket') && !S.on('walk')) {
            A.space(c, S.t);
            const lift = easeInOut(S.k('rocket', 1, 6)) * 190;
            rocket(c, 620, 470 - lift, S.t, S.k('rocket', .6));
            arrow(c, 800, 500, 800, 660, '#ff8fab', 20, S.k('rocket', 2));
            arrow(c, 440, 420, 440, 240, '#80ed99', 20, S.k('rocket', 3.4));
            card(c, 960, 420, 'rocket pushes gas down', S.k('rocket', 2.2), { size: 28 });
            card(c, 300, 300, 'gas pushes rocket up', S.k('rocket', 3.6), { size: 28 });
            card(c, 640, 70, 'two different objects, so they do not cancel', S.k('cancel', 1), { size: 32, bg: '#ffe566', maxW: 700 });
            return;
          }
          A.pitch(c, S.t);
          card(c, 640, 80, 'Law 3', S.k('law3', .2), { size: 42, bg: '#ffe566' });
          card(c, 640, 190, 'Action and reaction are equal and opposite', S.k('law3', 1.2), { size: 36, maxW: 760 });
          if (S.on('skate') && !S.on('walk')) {
            rr(c, 310, 320, 70, 390, 6, '#c8553d', INK, 7);
            for (let i = 0; i < 9; i++) line(c, 310, 360 + i * 42, 380, 360 + i * 42, '#7f2f1d', 4);
            const roll = easeOut(S.k('skate', 2.2, 2.4)) * 230;
            const px = 480 + roll;
            A.person(c, { who: 'a', x: px, y: 670, t: S.t, pose: roll > 30 ? A.mixPose('idle', 'open', 1) : A.mixPose('idle', 'pointL', S.k('skate', 1)), face: roll > 20 ? 'wow' : 'happy', look: -1 });
            rr(c, px - 75, 672, 150, 16, 8, '#4d96ff', INK, 4);
            circle(c, px - 48, 696, 12, INK); circle(c, px + 48, 696, 12, INK);
            arrow(c, 540 + roll, 385, 420 + roll, 385, '#e63946', 16, S.k('skate', 1.6));
            arrow(c, 550 + roll, 600, 710 + roll, 600, '#38b000', 16, S.k('skate', 2.4));
          }
          if (S.on('walk')) {
            const w = S.since('walk');
            A.person(c, { who: 'b', x: 420 + ((w * 70) % 420), y: 660, t: S.t, walk: true, pose: A.mixPose('idle', 'idle', 0), look: 1 });
            arrow(c, 640, 695, 520, 695, '#e63946', 14, S.k('walk', 1.5));
            arrow(c, 660, 695, 780, 695, '#38b000', 14, S.k('walk', 3));
            card(c, 380, 340, 'foot pushes ground backwards', S.k('walk', 1.7), { size: 28, maxW: 300 });
            card(c, 800, 340, 'ground pushes you forwards', S.k('walk', 3.2), { size: 28, maxW: 300 });
          }
        },
        beats: [
          { k: 'law3', who: 't', say: 'Law three. For every action, there is an equal and opposite reaction.', act: { t: 'open' }, sfx: 'chime' },
          { k: 'skate', who: 'a', say: 'Watch. I push the wall from my skateboard, and the wall pushes me back!', face: { b: 'wow' }, sfx: 'whoosh' },
          { k: 'rocket', who: 't', say: 'A rocket works the same way. It pushes hot gas downwards, and the gas pushes the rocket upwards.', act: { t: 'pointUp' }, sfx: 'rumble' },
          { k: 'why', who: 'b', say: 'If the two forces are equal, why do they not cancel out?', face: { b: 'think' }, act: { b: 'think' } },
          { k: 'cancel', who: 't', say: 'Excellent question. They act on two different objects. Only forces on the same object can cancel each other.', act: { t: 'explain' }, sfx: 'pop' },
          { k: 'walk', who: 't', say: 'You even use this law to walk. Your foot pushes the ground backwards, and the ground pushes you forwards.', act: { t: 'point' } },
          { k: 'q3', who: 't', say: 'A swimmer pushes water backwards. What is the reaction?',
            quiz: { options: ['The water pushes the swimmer forwards', 'The swimmer pushes the water again', 'Gravity pulls the swimmer down'], answer: 0,
              why: 'The water pushes back on the swimmer with an equal force in the opposite direction.' } },
        ],
      },
    ],
    recap: [
      'Law 1: motion does not change without an unbalanced force.',
      'Inertia is resistance to a change in motion.',
      'Law 2: F = m × a.',
      'Law 3: forces come in equal and opposite pairs.',
    ],
  });
}());
