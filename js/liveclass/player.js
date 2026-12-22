/* ============================================================
   js/liveclass/player.js  -  Live Class video player
   ============================================================
   Plays the pre-built cartoon lessons like a video:
     - a timeline of "beats" (one spoken line each)
     - pictures drawn from code on a canvas for any moment in time,
       so pause, rewind and chapter jumps are exact
     - voices from the Vertex Worker's /tts route (Nigerian English),
       falling back to the phone's own voice, then to captions only
     - quizzes that pause the video, progress saving, offline voices

   Public API:  LiveClass.open(onBackCallback)
   Needs:       art.js and the lesson-*.js files loaded first
   ============================================================ */

(function () {
  'use strict';

  const A = window.LiveClassArt;
  const TTS_URL = 'https://vertex-worker.gbemigaakinde.workers.dev/tts';
  const VOICE_CACHE = 'liveclass-voice-v1';
  const RATE = '-4%';

  /* Each character's voice. "pitch" raises the two pupils so they sound younger. */
  const VOICES = {
    t: { id: 'en-NG-AbeoNeural',   pitch: 1,    dPitch: .9 },
    a: { id: 'en-NG-EzinneNeural', pitch: 1.1,  dPitch: 1.35 },
    b: { id: 'en-NG-AbeoNeural',   pitch: 1.2,  dPitch: 1.6 },
  };
  const SPEEDS = [1, 1.25, 1.5, .75];
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=';

  const ICON = {
    back:  '<path d="M15 5l-7 7 7 7"/>',
    play:  '<path d="M8 5l12 7-12 7z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
    rew:   '<path d="M4 12a8 8 0 1 0 3-6.2M7 2v4h4"/><text x="12.5" y="15.5" font-size="8" font-weight="800" fill="currentColor" stroke="none" text-anchor="middle">10</text>',
    fwd:   '<path d="M20 12a8 8 0 1 1-3-6.2M17 2v4h-4"/><text x="11.5" y="15.5" font-size="8" font-weight="800" fill="currentColor" stroke="none" text-anchor="middle">10</text>',
    cc:    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M11 10a2.5 2.5 0 1 0 0 4M17 10a2.5 2.5 0 1 0 0 4"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    mute:  '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
    full:  '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    small: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  };
  const icon = n => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = id => document.getElementById(id);
  const lessons = () => (window.LiveClassLessons || []).slice().sort((a, b) => a.order - b.order);
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clamp = A.clamp;

  /* ══════════════════════════════════════════════════
     SAVED SETTINGS AND PROGRESS  (this device only)
  ══════════════════════════════════════════════════ */

  function read(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  const uid = () => (window.AppState && (AppState.userId || (AppState.studentData && AppState.studentData.id))) || 'guest';
  const progKey = id => 'vtx_lc_' + uid() + '_' + id;
  const prefs = Object.assign({ cc: true, voice: true, speed: 1 }, read('vtx_lc_prefs', {}));
  const savePrefs = () => write('vtx_lc_prefs', prefs);

  /* ══════════════════════════════════════════════════
     TIMELINE
  ══════════════════════════════════════════════════ */

  const estimate = text => Math.max(2.4, String(text).split(/\s+/).length / 2.5 + .9);

  /* The closing "what we learnt" scene is built from lesson.recap */
  function recapScene(lesson) {
    return {
      chapter: 'What we learnt',
      cast: { t: { x: 130, y: 700 }, a: { x: 1070, y: 705, s: .9 }, b: { x: 1200, y: 705, s: .9 } },
      draw(c, S) {
        A.classroom(c, S.t);
        A.rr(c, 250, 40, 800, 520, 22, '#fdfcf7', '#8b5e34', 18);
        A.text(c, 'What we learnt', 650, 105, { size: 48, weight: 800 });
        lesson.recap.forEach((line, i) => {
          const k = S.k('r' + i, .2);
          A.pop(c, 320, 205 + i * 98, k, () => {
            A.circle(c, 0, 0, 28, '#38b000', A.INK, 4);
            A.line(c, -12, 1, -3, 11, '#fff', 8); A.line(c, -3, 11, 13, -9, '#fff', 8);
          });
          A.fade(c, k, () => A.text(c, line, 370, 205 + i * 98, { size: 31, align: 'left', maxW: 640, weight: 700 }));
        });
      },
      beats: lesson.recap.map((line, i) => ({ k: 'r' + i, who: 't', say: line, act: { t: 'pointUp' }, sfx: 'pop' }))
        .concat([{ k: 'bye', who: 't', say: 'Well done, everyone. Class dismissed. See you in the next lesson!', act: { t: 'wave', a: 'cheer', b: 'cheer' }, face: { a: 'joy', b: 'joy' }, sfx: 'cheer' }]),
    };
  }

  function buildTimeline(lesson) {
    const scenes = lesson.scenes.concat([recapScene(lesson)]);
    const beats = [];
    scenes.forEach((scene, si) => scene.beats.forEach((b, bi) => {
      beats.push({ b, scene, si, bi, dur: estimate(b.say) });
    }));
    const tl = { lesson, scenes, beats, total: 0, quizzes: beats.filter(x => x.b.quiz).length };
    retime(tl);
    return tl;
  }

  /* Recalculate start times (called again when a voice clip's real length is known) */
  function retime(tl) {
    let t = 0, st = 0, last = -1;
    tl.beats.forEach(x => {
      if (x.si !== last) { last = x.si; st = 0; }
      x.start = t; x.inScene = st;
      t += x.dur; st += x.dur;
    });
    tl.total = t;
    tl.offsets = tl.scenes.map(() => ({}));
    tl.beats.forEach(x => { tl.offsets[x.si][x.b.k] = x.inScene; });
  }

  /* ══════════════════════════════════════════════════
     DRAWING ONE FRAME
  ══════════════════════════════════════════════════ */

  /* f = { i, local, clock, mouth, react } */
  function renderFrame(c, tl, f) {
    const x = tl.beats[f.i], scene = x.scene, off = tl.offsets[x.si];
    const t = x.inScene + f.local;
    const since = k => (k in off) ? t - off[k] : -1;
    const S = {
      t, since,
      on: k => since(k) >= 0,
      k: (k, delay, dur) => clamp((since(k) - (delay || 0)) / (dur || .55)),
    };

    c.save();
    c.clearRect(0, 0, A.W, A.H);
    scene.draw(c, S);
    drawCast(c, tl, f, S);

    /* lesson title banner during the first few seconds */
    if (f.i === 0 && t < 4.2) {
      const k = clamp(t / .6) * clamp((4.2 - t) / .5);
      A.fade(c, k, () => {
        c.translate(0, (1 - A.easeOut(k)) * -60);
        A.rr(c, 190, 40, 900, 170, 36, 'rgba(34,34,59,.94)', '#ffd60a', 8);
        A.text(c, tl.lesson.title, 640, 105, { size: 62, weight: 800, color: '#fff', maxW: 860 });
        A.text(c, tl.lesson.subject + '  •  ' + tl.lesson.level, 640, 170, { size: 30, weight: 700, color: '#ffd60a' });
      });
    }

    /* a circle opens up at the start of every new scene */
    if (x.bi === 0 && f.local < .7 && f.i > 0) {
      const r = A.easeInOut(f.local / .7) * 760;
      c.beginPath();
      c.rect(0, 0, A.W, A.H);
      c.arc(A.W / 2, A.H / 2, r, 0, Math.PI * 2, true);
      c.fillStyle = '#16162e';
      c.fill('evenodd');
    }
    c.restore();
  }

  function drawCast(c, tl, f, S) {
    const x = tl.beats[f.i], b = x.b, scene = x.scene;
    const cast = scene.cast || {};
    const prev = x.bi > 0 ? tl.beats[f.i - 1].b : null;
    const gesture = (beat, who) => {
      if (!beat) return 'idle';
      if (beat.act && beat.act[who]) return beat.act[who];
      return beat.who === who ? 'explain' : 'idle';
    };
    const speaker = cast[b.who];

    Object.keys(cast).forEach(who => {
      const p = cast[who];
      if (p.hide && p.hide(S)) return;     // the scene is drawing this person itself
      let px = p.x, walking = false;
      if (p.at && p.from != null) {
        const k = S.k(p.at, 0, p.dur || 1);
        px = S.on(p.at) ? A.lerp(p.from, p.x, k) : p.from;
        walking = k > 0 && k < 1;
      }
      let g = gesture(b, who);
      let face = (b.face && b.face[who]) || 'happy';
      if (f.react) {
        if (who === 't') g = f.react === 'good' ? 'cheer' : 'explain';
        else { g = f.react === 'good' ? 'cheer' : 'think'; face = f.react === 'good' ? 'joy' : 'think'; }
      }
      const pose = A.mixPose(gesture(prev, who), g, f.local / .4);
      pose.jump = g === 'cheer';
      let look = 0;
      if (who !== b.who && speaker) look = Math.sign(speaker.x - px) * .9;
      else if (who === 't') look = .35;
      else look = -.6;

      A.person(c, {
        who, x: px, y: p.y, s: p.s, t: f.clock + (who === 'a' ? .6 : 0),
        pose, face, look, walk: walking, wave: g === 'wave',
        mouth: who === (f.react ? 't' : b.who) ? f.mouth : 0,
      });
    });
  }

  /* ══════════════════════════════════════════════════
     SOUND EFFECTS  (made in code, no sound files)
  ══════════════════════════════════════════════════ */

  let _ac = null;
  function audioContext() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!_ac) _ac = new C();
    if (_ac.state === 'suspended') _ac.resume().catch(() => {});
    return _ac;
  }

  function tone(f1, f2, dur, delay, type, vol) {
    const ac = audioContext();
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol || .08, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dur + .02);
  }

  function sfx(name) {
    if (!prefs.voice) return;
    try {
      if (name === 'pop')     tone(320, 900, .12);
      if (name === 'chime')   [660, 880, 1320].forEach((f, i) => tone(f, f, .35, i * .09, 'sine', .05));
      if (name === 'drop')    tone(1100, 350, .18);
      if (name === 'whoosh')  tone(140, 700, .4, 0, 'triangle', .06);
      if (name === 'buzz')    tone(190, 120, .3, 0, 'sawtooth', .04);
      if (name === 'kick')    tone(180, 45, .2, .9, 'sine', .25);
      if (name === 'chop')    tone(900, 200, .08, .6, 'square', .05);
      if (name === 'screech') tone(1500, 900, .5, .8, 'sawtooth', .025);
      if (name === 'rumble')  tone(70, 140, 1.6, .5, 'sawtooth', .06);
      if (name === 'cheer')   [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .3, i * .12, 'triangle', .07));
      if (name === 'right')   [660, 990].forEach((f, i) => tone(f, f, .25, i * .12, 'sine', .08));
      if (name === 'wrong')   [330, 247].forEach((f, i) => tone(f, f, .25, i * .15, 'triangle', .08));
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════
     VOICES
  ══════════════════════════════════════════════════ */

  const clips = {};            // key -> Promise<blob URL>
  let serverDownUntil = 0;
  let audioEl = null;

  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) + '-' + s.length; };
  const clipUrl = (who, text) => '/__liveclass_voice/' + hash(VOICES[who].id + '|' + RATE + '|' + text);

  function fetchClip(who, text) {
    const key = clipUrl(who, text);
    if (clips[key]) return clips[key];
    clips[key] = (async () => {
      let store = null, res = null;
      try { store = await caches.open(VOICE_CACHE); res = await store.match(key); } catch (e) {}
      if (!res) {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 10000);
        try {
          res = await fetch(TTS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ text, voice: VOICES[who].id, rate: RATE }),
            signal: ctl.signal,
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          if (store) { try { await store.put(key, res.clone()); } catch (e) {} }
        } finally { clearTimeout(timer); }
      }
      const blob = await res.blob();
      if (blob.size < 200) throw new Error('empty audio');
      return URL.createObjectURL(blob);
    })();
    clips[key].catch(() => { delete clips[key]; });
    return clips[key];
  }

  /* Is a clip already saved, so it can play with no internet? */
  async function isSaved(who, text) {
    try { const s = await caches.open(VOICE_CACHE); return !!(await s.match(clipUrl(who, text))); } catch (e) { return false; }
  }

  function getAudio() {
    if (!audioEl) { audioEl = new Audio(); audioEl.preload = 'auto'; }
    return audioEl;
  }

  /* Phones only allow sound after a tap, so this runs inside the first tap */
  function unlock() {
    audioContext();
    const a = getAudio();
    if (!a.dataset.unlocked) {
      a.dataset.unlocked = '1';
      a.src = SILENT;
      const p = a.play();
      if (p && p.catch) p.catch(() => { delete a.dataset.unlocked; });
    }
    if (window.speechSynthesis) {
      try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
    }
  }

  function deviceVoice(who) {
    const all = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const en = all.filter(v => /^en/i.test(v.lang));
    const female = /female|ezinne|zira|samantha|libby|sonia|aria|jenny/i;
    const male = /(^|[^e])male|abeo|david|daniel|ryan|guy|george/i;
    const want = who === 'a' ? female : male;
    const ng = en.filter(v => /NG/i.test(v.lang));
    return ng.find(v => want.test(v.name)) || ng[0] || en.find(v => want.test(v.name) && /GB/i.test(v.lang)) || en.find(v => want.test(v.name)) || en[0] || null;
  }

  /* ══════════════════════════════════════════════════
     PLAYER STATE
  ══════════════════════════════════════════════════ */

  let _onBack = null;
  let P = null;                // the open player, or null
  let _pushed = false;         // true while a history entry belongs to the player

  function stopVoice() {
    if (!P) return;
    P.gen++;
    if (audioEl) { audioEl.onended = audioEl.onerror = null; try { audioEl.pause(); } catch (e) {} }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
    P.voice = 'none';
    P.utter = null;
    P.tail = 0;
  }

  /* Say one line. P.voice moves: loading -> audio | device | silent, then done */
  function say(who, text, from, onClipLength) {
    stopVoice();
    if (!prefs.voice) { P.voice = 'silent'; return; }
    const gen = P.gen;
    const current = () => P && gen === P.gen;

    const useDevice = () => {
      if (!current()) return;
      if (!window.speechSynthesis) { P.voice = 'silent'; return; }
      const u = new SpeechSynthesisUtterance(text);
      const v = deviceVoice(who);
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = .95 * prefs.speed;
      u.pitch = VOICES[who].dPitch;
      u.onend = () => { if (current()) P.voice = 'done'; };
      u.onerror = () => { if (current()) P.voice = 'silent'; };
      P.utter = u;                       // keep a reference or some browsers drop onend
      P.voice = 'device';
      P.voiceAge = 0;
      if (P.playing) speechSynthesis.speak(u);
    };

    if (Date.now() < serverDownUntil) { useDevice(); return; }

    P.voice = 'loading';
    P.voiceAge = 0;

    fetchClip(who, text).then(url => {
      if (!current() || P.voice !== 'loading') return;
      const a = getAudio();
      a.onended = () => { if (current()) P.voice = 'done'; };
      a.onerror = () => { if (current()) { serverDownUntil = Date.now() + 60000; useDevice(); } };
      a.onloadedmetadata = () => {
        if (!current() || !isFinite(a.duration)) return;
        if (onClipLength) onClipLength(a.duration);
        if (from > 0 && from < a.duration) a.currentTime = from;
      };
      a.src = url;
      setRate(who);
      P.voice = 'audio';
      if (P.playing) a.play().catch(() => { if (current()) useDevice(); });
    }).catch(() => {
      if (!current()) return;
      serverDownUntil = Date.now() + 60000;
      useDevice();
    });
  }

  function setRate(who) {
    const a = getAudio();
    const natural = prefs.speed === 1;
    const rate = prefs.speed * (natural ? VOICES[who].pitch : 1);
    a.preservesPitch = a.webkitPreservesPitch = !(natural && VOICES[who].pitch !== 1);
    a.defaultPlaybackRate = rate;
    a.playbackRate = rate;
  }

  function prefetch(from) {
    if (!prefs.voice || Date.now() < serverDownUntil) return;
    P.tl.beats.slice(from + 1, from + 4).forEach(x => fetchClip(x.b.who, x.b.say).catch(() => {}));
  }

  /* ══════════════════════════════════════════════════
     PLAYBACK
  ══════════════════════════════════════════════════ */

  function goTo(i, local) {
    if (!P) return;
    hideOverlay();
    P.i = clamp(i, 0, P.tl.beats.length - 1);
    P.local = local || 0;
    P.mode = 'line';
    P.react = null;
    const x = P.tl.beats[P.i];
    if (P.playing) {
      if (!P.local && x.b.sfx) sfx(x.b.sfx);
      speakBeat();
    } else stopVoice();
    onBeat();
  }

  function speakBeat() {
    const x = P.tl.beats[P.i];
    say(x.b.who, x.b.say, P.local, len => {
      const d = len + .45;
      if (Math.abs(d - x.dur) > .1) { x.dur = d; retime(P.tl); drawMarks(); }
    });
    prefetch(P.i);
  }

  function play() {
    if (!P) return;
    unlock();
    if (P.mode === 'end') { P.answers = {}; P.playing = true; goTo(0); setPlayingUI(); return; }
    P.playing = true;
    P.started = true;
    $('lc-big').hidden = true;
    if (P.mode === 'feedback') {
      if (P.voice === 'audio') getAudio().play().catch(() => say('t', P.fbText, 0));
      else say('t', P.fbText, 0);
    }
    if (P.mode === 'line') {
      if (P.voice === 'audio') getAudio().play().catch(() => speakBeat());
      else {
        if (!P.local && P.tl.beats[P.i].b.sfx) sfx(P.tl.beats[P.i].b.sfx);
        speakBeat();             // device voices cannot resume reliably, so the line starts again
      }
    }
    wake(true);
    setPlayingUI();
  }

  function pause() {
    if (!P || !P.playing) return;
    P.playing = false;
    if (audioEl) audioEl.pause();
    if (window.speechSynthesis) { speechSynthesis.cancel(); if (P.voice === 'device') P.voice = 'none'; }
    wake(false);
    setPlayingUI();
  }

  const toggle = () => { if (P && P.mode !== 'quiz') (P.playing ? pause() : play()); };

  function position() {
    const x = P.tl.beats[P.i];
    return x.start + Math.min(P.local, x.dur);
  }

  function seek(time) {
    time = clamp(time, 0, P.tl.total - .05);
    let i = P.tl.beats.findIndex(x => time < x.start + x.dur);
    if (i < 0) i = P.tl.beats.length - 1;
    goTo(i, Math.max(0, time - P.tl.beats[i].start));
  }

  function advance() {
    if (P.i >= P.tl.beats.length - 1) return finish();
    goTo(P.i + 1);
  }

  function tick(now) {
    if (!P) return;
    if (!P.root.isConnected) { destroy(); return; }          // another screen replaced us
    P.raf = requestAnimationFrame(tick);
    const dt = Math.min(.1, (now - (P.last || now)) / 1000);
    P.last = now;
    const x = P.tl.beats[P.i];
    let mouth = 0;

    if (P.playing) {
      P.clock += dt;
      P.voiceAge += dt;
      let waiting = false;
      if (P.voice === 'loading') {
        waiting = true;                                   // hold the picture until the voice arrives
        if (P.voiceAge > 6) { serverDownUntil = Date.now() + 60000; say(P.mode === 'feedback' ? 't' : x.b.who, P.mode === 'feedback' ? P.fbText : x.b.say, P.local); }
      }
      if (P.voice === 'audio') {
        const a = getAudio();
        if (a.readyState >= 2 && !a.paused) {
          if (P.mode === 'line') P.local = Math.max(P.local, a.currentTime);
          P.voiceAge = 0;
        } else if (P.voiceAge > 8) P.voice = 'silent';    // the clip is stuck: carry on with captions
      }
      /* "tail" is the short breath after a voice finishes */
      P.tail = P.voice === 'done' ? P.tail + dt : 0;

      if (P.mode === 'line') {
        if (!waiting && P.voice !== 'audio') P.local += dt * (P.voice === 'done' ? 1 : prefs.speed);
        const spoken = P.voice === 'done' && P.tail > .45;
        const unspoken = P.voice === 'silent' && P.local >= x.dur;
        const stuck = P.voice === 'device' && P.voiceAge > x.dur * 1.8 + 3;   // some phones never say "ended"
        if (spoken || unspoken || stuck) endOfBeat(x);
      } else if (P.mode === 'feedback') {
        P.fbAge += dt;
        const need = estimate(P.fbText);
        if ((P.voice === 'done' && P.tail > 1.4) || (P.voice === 'silent' && P.fbAge > need + 1) || P.fbAge > need + 9) advance();
      }
      const talking = (P.voice === 'audio' && !getAudio().paused) || P.voice === 'device' ||
        (P.voice === 'silent' && (P.mode === 'feedback' ? P.fbAge : P.local) < estimate(P.mode === 'feedback' ? P.fbText : x.b.say) - 1);
      if (talking && (P.mode === 'line' || P.mode === 'feedback')) {
        mouth = Math.max(0, Math.sin(P.clock * 17) * .6 + Math.sin(P.clock * 7.3) * .4);
      }
    }
    if (!P) return;
    paintStage(mouth);
    updateBar();
  }

  function paintStage(mouth) {
    const cv = P.canvas;
    const w = Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1));
    if (!w) return;
    const h = Math.round(w * A.H / A.W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = P.ctx;
    c.setTransform(cv.width / A.W, 0, 0, cv.height / A.H, 0, 0);
    renderFrame(c, P.tl, { i: P.i, local: P.local, clock: P.clock, mouth: mouth || 0, react: P.react });
  }

  function endOfBeat(x) {
    if (x.b.quiz) showQuiz(x);
    else advance();
  }

  /* ── Quiz ── */
  function showQuiz(x) {
    P.mode = 'quiz';
    P.local = x.dur;
    const q = x.b.quiz;
    const box = $('lc-overlay');
    box.innerHTML = `
      <div class="lc-sheet" role="dialog" aria-label="Quiz question">
        <div class="lc-kicker">Quick quiz</div>
        <h3>${esc(x.b.say.replace(/^(Quick check\.|Your turn\.)\s*/, ''))}</h3>
        ${q.options.map((o, n) => `<button class="lc-opt" data-n="${n}">${esc(o)}</button>`).join('')}
        <div id="lc-why" aria-live="polite"></div>
        <button class="lc-skip" id="lc-next">Skip this question</button>
      </div>`;
    box.hidden = false;
    box.querySelectorAll('.lc-opt').forEach(btn => btn.addEventListener('click', () => answer(x, +btn.dataset.n)));
    $('lc-next').addEventListener('click', () => { P.playing = true; advance(); setPlayingUI(); });
  }

  function answer(x, n) {
    if (P.mode !== 'quiz') return;
    unlock();
    const q = x.b.quiz, good = n === q.answer;
    P.answers[x.b.say] = good;
    P.mode = 'feedback';
    P.react = good ? 'good' : 'bad';
    P.playing = true;
    P.fbAge = 0;
    P.fbText = (good ? 'Correct! ' : 'Not quite. ') + q.why;
    sfx(good ? 'right' : 'wrong');
    document.querySelectorAll('#lc-overlay .lc-opt').forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answer) btn.classList.add('good');
      else if (i === n) btn.classList.add('bad');
    });
    $('lc-why').textContent = P.fbText;
    $('lc-next').textContent = 'Continue';
    $('lc-next').classList.add('go');
    say('t', P.fbText, 0);
    caption('t', P.fbText);
    setPlayingUI();
  }

  function hideOverlay() {
    const box = $('lc-overlay');
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }

  /* ── End of lesson ── */
  function finish() {
    stopVoice();
    P.playing = false;
    P.mode = 'end';
    P.react = null;
    const tl = P.tl, id = tl.lesson.id;
    const got = Object.values(P.answers).filter(Boolean).length;
    const saved = read(progKey(id), {});
    write(progKey(id), { i: 0, done: true, best: Math.max(got, saved.best || 0), quizzes: tl.quizzes, pct: 1 });
    if (window.ActivityLog && ActivityLog.track) {
      const name = (window.AppState && AppState.studentData && AppState.studentData.name) || 'A student';
      ActivityLog.track('liveclass_done', name + ' finished the Live Class "' + tl.lesson.title + '" (quiz ' + got + '/' + tl.quizzes + ')');
    }
    const next = lessons().find(l => l.order > tl.lesson.order);
    const box = $('lc-overlay');
    box.innerHTML = `
      <div class="lc-sheet lc-center" role="dialog" aria-label="Lesson complete">
        <div class="lc-kicker">Lesson complete</div>
        <h3>${esc(tl.lesson.title)}</h3>
        <div class="lc-score">${got} / ${tl.quizzes}</div>
        <p>quiz questions answered correctly</p>
        ${next ? `<button class="lc-opt go" id="lc-nextlesson">Next: ${esc(next.title)}</button>` : ''}
        <button class="lc-opt" id="lc-replay">Watch again</button>
        <button class="lc-skip" id="lc-tolib">All lessons</button>
      </div>`;
    box.hidden = false;
    if (next) $('lc-nextlesson').addEventListener('click', () => openPlayer(next.id));
    $('lc-replay').addEventListener('click', play);
    $('lc-tolib').addEventListener('click', leavePlayer);
    wake(false);
    setPlayingUI();
  }

  /* ══════════════════════════════════════════════════
     SCREEN UPDATES
  ══════════════════════════════════════════════════ */

  function caption(who, text) {
    const el = $('lc-caption');
    if (!el) return;
    el.innerHTML = `<b class="lc-${who}">${esc(A.LOOKS[who].name)}</b> ${esc(text)}`;
    el.classList.toggle('off', !prefs.cc);
  }

  function onBeat() {
    const x = P.tl.beats[P.i];
    caption(x.b.who, x.b.say);
    document.querySelectorAll('.lc-line').forEach(el => el.classList.toggle('now', +el.dataset.i === P.i));
    const now = document.querySelector('.lc-line.now');
    const panel = $('lc-panel');
    if (now && panel) {
      const top = now.offsetTop - panel.offsetTop;
      if (top < panel.scrollTop || top > panel.scrollTop + panel.clientHeight - 60) panel.scrollTop = top - 60;
    }
    const ch = $('lc-chapter');
    if (ch) ch.textContent = x.scene.chapter;
    document.querySelectorAll('.lc-chap').forEach(el => el.classList.toggle('now', +el.dataset.s === x.si));
    const saved = read(progKey(P.tl.lesson.id), {});
    if (P.started) write(progKey(P.tl.lesson.id), Object.assign(saved, { i: P.i, pct: x.start / P.tl.total }));
  }

  function updateBar() {
    const pos = position(), r = $('lc-range');
    if (!r) return;
    if (!P.dragging) r.value = String(Math.round(pos / P.tl.total * 1000));
    r.style.setProperty('--p', (+r.value / 10) + '%');
    $('lc-time').textContent = mmss(pos) + ' / ' + mmss(P.tl.total);
  }

  function drawMarks() {
    const m = $('lc-marks');
    if (!m) return;
    m.innerHTML = P.tl.beats.filter(x => x.bi === 0 && x.si > 0)
      .map(x => `<i style="left:${(x.start / P.tl.total * 100).toFixed(2)}%"></i>`).join('');
  }

  function setPlayingUI() {
    if (!P) return;
    const b = $('lc-play');
    if (!b) return;
    b.innerHTML = icon(P.playing ? 'pause' : 'play');
    b.setAttribute('aria-label', P.playing ? 'Pause' : 'Play');
    $('lc-big').hidden = P.playing || P.mode !== 'line';
    stir();
  }

  function setButtons() {
    $('lc-cc').classList.toggle('on', prefs.cc);
    $('lc-cc').setAttribute('aria-pressed', prefs.cc);
    $('lc-sound').innerHTML = icon(prefs.voice ? 'sound' : 'mute');
    $('lc-sound').setAttribute('aria-pressed', prefs.voice);
    $('lc-speed').textContent = prefs.speed + '×';
    $('lc-caption').classList.toggle('off', !prefs.cc);
  }

  let _lock = null;
  function wake(on) {
    try {
      if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { _lock = l; }).catch(() => {});
      else if (_lock) { _lock.release().catch(() => {}); _lock = null; }
    } catch (e) {}
  }

  /* In full screen the buttons fade after 3 seconds so the video gets the whole screen */
  function stir() {
    if (!P) return;
    clearTimeout(P.idle);
    P.root.classList.remove('lc-idle');
    P.idle = setTimeout(() => { if (P && P.playing && P.mode === 'line') P.root.classList.add('lc-idle'); }, 3000);
  }

  /* ── Full screen ── */
  const isFull = () => !!P && (document.fullscreenElement === P.root || P.root.classList.contains('lc-theatre'));

  function toggleFull() {
    const root = P.root;
    if (isFull()) {
      root.classList.remove('lc-theatre');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      try { screen.orientation.unlock(); } catch (e) {}
    } else if (root.requestFullscreen) {
      root.requestFullscreen().then(() => {
        try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
      }).catch(() => root.classList.add('lc-theatre'));
    } else {
      root.classList.add('lc-theatre');         // iPhones have no full screen for pages
    }
    setTimeout(syncFull, 60);
  }

  function syncFull() {
    const b = $('lc-full');
    if (b) b.innerHTML = icon(isFull() ? 'small' : 'full');
  }

  /* ══════════════════════════════════════════════════
     SAVE VOICES FOR OFFLINE
  ══════════════════════════════════════════════════ */

  async function saveOffline() {
    const btn = $('lc-offline'), tl = P.tl;
    const lines = [];
    tl.beats.forEach(x => {
      lines.push([x.b.who, x.b.say]);
      if (x.b.quiz) lines.push(['t', 'Correct! ' + x.b.quiz.why], ['t', 'Not quite. ' + x.b.quiz.why]);
    });
    btn.disabled = true;
    let done = 0;
    try {
      for (const [who, text] of lines) {
        await fetchClip(who, text);
        if (!(await isSaved(who, text))) throw new Error('not stored');
        done++;
        if (!btn.isConnected) return;
        btn.textContent = 'Saving voices… ' + Math.round(done / lines.length * 100) + '%';
      }
      btn.textContent = 'Voices saved. This lesson now plays offline.';
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Could not save. Check your internet and tap to retry.';
    }
  }

  /* ══════════════════════════════════════════════════
     PLAYER SCREEN
  ══════════════════════════════════════════════════ */

  function openPlayer(id) {
    const lesson = lessons().find(l => l.id === id);
    if (!lesson) return;
    destroy();
    unlock();
    if (!_pushed) { try { history.pushState({ vtxLc: 1 }, ''); _pushed = true; } catch (e) {} }
    const tl = buildTimeline(lesson);
    const saved = read(progKey(id), {});
    const resume = saved.i > 0 && saved.i < tl.beats.length ? saved.i : 0;

    mountShell(`
      <div id="lc-player" tabindex="-1">
        <header class="lc-head">
          <button class="lc-ib" id="lc-back" aria-label="Back to lessons">${icon('back')}</button>
          <div class="lc-titles">
            <h1>${esc(lesson.title)}</h1>
            <div id="lc-chapter"></div>
          </div>
        </header>
        <div class="lc-body">
          <div class="lc-main">
            <div class="lc-stage">
              <canvas id="lc-canvas" role="img" aria-label="Animated lesson: ${esc(lesson.title)}"></canvas>
              <button id="lc-big" aria-label="Play">${icon('play')}</button>
            </div>
            <div id="lc-caption" aria-live="off"></div>
            <div class="lc-controls">
              <div class="lc-scrub">
                <input type="range" id="lc-range" min="0" max="1000" value="0" aria-label="Position in the lesson">
                <div id="lc-marks"></div>
              </div>
              <div class="lc-row">
                <button class="lc-ib main" id="lc-play" aria-label="Play">${icon('play')}</button>
                <button class="lc-ib" id="lc-rew" aria-label="Back 10 seconds">${icon('rew')}</button>
                <button class="lc-ib" id="lc-fwd" aria-label="Forward 10 seconds">${icon('fwd')}</button>
                <span id="lc-time"></span>
                <span class="lc-gap"></span>
                <button class="lc-ib" id="lc-cc" aria-label="Captions">${icon('cc')}</button>
                <button class="lc-ib" id="lc-sound" aria-label="Sound">${icon('sound')}</button>
                <button class="lc-ib lc-speed" id="lc-speed" aria-label="Playback speed"></button>
                <button class="lc-ib" id="lc-full" aria-label="Full screen">${icon('full')}</button>
              </div>
            </div>
          </div>
          <aside class="lc-side">
            <div class="lc-tabs">
              <button class="on" data-tab="chapters">Chapters</button>
              <button data-tab="script">Lesson notes</button>
            </div>
            <div id="lc-panel">
              <div data-panel="chapters">
                ${tl.scenes.map((s, si) => `<button class="lc-chap" data-s="${si}"><span>${si + 1}</span>${esc(s.chapter)}</button>`).join('')}
                <button class="lc-offline" id="lc-offline">Save voices for offline use</button>
              </div>
              <div data-panel="script" hidden>
                ${tl.beats.map((x, i) => (x.bi === 0 ? `<h4>${esc(x.scene.chapter)}</h4>` : '') +
                  `<button class="lc-line" data-i="${i}"><b class="lc-${x.b.who}">${esc(A.LOOKS[x.b.who].name)}</b> ${esc(x.b.say)}</button>`).join('')}
              </div>
            </div>
          </aside>
        </div>
        <div id="lc-overlay" hidden></div>
      </div>`);

    P = {
      tl, root: $('lc-player'), canvas: $('lc-canvas'), ctx: $('lc-canvas').getContext('2d'),
      i: resume, local: 0, clock: 0, last: 0, gen: 0, voice: 'none', voiceAge: 0, tail: 0,
      playing: false, started: false, mode: 'line', react: null, answers: {}, raf: 0,
    };

    $('lc-back').addEventListener('click', leavePlayer);
    $('lc-play').addEventListener('click', toggle);
    $('lc-big').addEventListener('click', play);
    /* full screen: if the controls have faded, the first tap only brings them back */
    P.canvas.addEventListener('click', () => {
      const hidden = P.root.classList.contains('lc-idle') && isFull();
      stir();
      if (!hidden) toggle();
    });
    ['pointermove', 'pointerdown', 'keydown'].forEach(type => P.root.addEventListener(type, e => {
      if (e.target !== P.canvas) stir();
    }));
    $('lc-rew').addEventListener('click', () => seek(position() - 10));
    $('lc-fwd').addEventListener('click', () => seek(position() + 10));
    $('lc-cc').addEventListener('click', () => { prefs.cc = !prefs.cc; savePrefs(); setButtons(); });
    $('lc-sound').addEventListener('click', () => {
      prefs.voice = !prefs.voice; savePrefs(); setButtons();
      if (P.playing && P.mode === 'line') speakBeat(); else if (!prefs.voice) stopVoice();
    });
    $('lc-speed').addEventListener('click', () => {
      prefs.speed = SPEEDS[(SPEEDS.indexOf(prefs.speed) + 1) % SPEEDS.length]; savePrefs(); setButtons();
      if (P.voice === 'audio') setRate(P.mode === 'feedback' ? 't' : P.tl.beats[P.i].b.who);
      else if (P.playing && P.voice === 'device' && P.mode === 'line') speakBeat();
    });
    $('lc-full').addEventListener('click', toggleFull);
    $('lc-offline').addEventListener('click', () => { unlock(); saveOffline(); });

    const range = $('lc-range');
    range.addEventListener('input', () => { P.dragging = true; });
    range.addEventListener('change', () => { P.dragging = false; seek(+range.value / 1000 * P.tl.total); setPlayingUI(); });

    P.root.querySelectorAll('.lc-chap').forEach(b => b.addEventListener('click', () => {
      goTo(tl.beats.findIndex(x => x.si === +b.dataset.s)); setPlayingUI();
    }));
    P.root.querySelectorAll('.lc-line').forEach(b => b.addEventListener('click', () => { goTo(+b.dataset.i); setPlayingUI(); }));
    P.root.querySelectorAll('.lc-tabs button').forEach(b => b.addEventListener('click', () => {
      P.root.querySelectorAll('.lc-tabs button').forEach(o => o.classList.toggle('on', o === b));
      P.root.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    }));

    setButtons();
    drawMarks();
    onBeat();
    setPlayingUI();
    P.raf = requestAnimationFrame(tick);
  }

  function leavePlayer() {
    if (_pushed) { try { history.back(); return; } catch (e) {} }
    showLibrary();
  }

  /* ══════════════════════════════════════════════════
     LESSON LIBRARY
  ══════════════════════════════════════════════════ */

  function showLibrary() {
    destroy();
    const cards = lessons().map(l => {
      const tl = buildTimeline(l);
      const p = read(progKey(l.id), {});
      const status = p.done ? `Completed, best quiz ${p.best || 0}/${tl.quizzes}` : p.i > 0 ? 'Continue watching' : 'Not started';
      return `
        <button class="lc-card" data-id="${esc(l.id)}">
          <span class="lc-thumb"><canvas width="640" height="360" data-poster="${esc(l.id)}"></canvas>
            <span class="lc-dur">${mmss(tl.total)}</span>
            <span class="lc-bar" style="width:${p.done && !(p.i > 0) ? 100 : Math.round((p.pct || 0) * 100)}%"></span></span>
          <span class="lc-meta">${esc(l.subject)} • ${esc(l.level)}</span>
          <span class="lc-name">${esc(l.title)}</span>
          <span class="lc-blurb">${esc(l.blurb)}</span>
          <span class="lc-status${p.done ? ' done' : ''}">${status}</span>
        </button>`;
    }).join('');

    mountShell(`
      <div id="lc-library">
        <header class="lc-head">
          <button class="lc-ib" id="lc-back" aria-label="Back to 3D Class">${icon('back')}</button>
          <div class="lc-titles"><h1>Live Class</h1><div>Animated video lessons with Master Timothy, Ada and Tobi</div></div>
        </header>
        <div class="lc-grid">${cards}</div>
      </div>`);

    $('lc-back').addEventListener('click', close);
    document.querySelectorAll('.lc-card').forEach(b => b.addEventListener('click', () => openPlayer(b.dataset.id)));
    drawPosters();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawPosters);
  }

  function drawPosters() {
    lessons().forEach(l => {
      const cv = document.querySelector(`canvas[data-poster="${l.id}"]`);
      if (!cv) return;
      const tl = buildTimeline(l);
      const i = Math.max(0, tl.beats.findIndex(x => x.b.k === l.posterBeat));
      const c = cv.getContext('2d');
      c.setTransform(cv.width / A.W, 0, 0, cv.height / A.H, 0, 0);
      renderFrame(c, tl, { i, local: Math.min(tl.beats[i].dur, 4), clock: 1, mouth: 0 });
    });
  }

  function mountShell(html) {
    const app = $('app');
    if (app) { app.classList.add('exam-active'); app.style.padding = '0'; }
    document.body.classList.add('lc-open');
    UI.mount(html);
    window.scrollTo(0, 0);
  }

  /* ══════════════════════════════════════════════════
     OPEN, CLOSE, CLEAN UP
  ══════════════════════════════════════════════════ */

  function destroy() {
    if (!P) return;
    cancelAnimationFrame(P.raf);
    clearTimeout(P.idle);
    stopVoice();
    wake(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    P = null;
  }

  function onPop() {
    _pushed = false;
    if (P && P.root.isConnected) showLibrary();
  }

  function onKey(e) {
    if (!P || !P.root.isConnected) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === ' ' || e.key === 'k') { if (tag === 'BUTTON' && e.key === ' ') return; e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowLeft') seek(position() - 10);
    else if (e.key === 'ArrowRight') seek(position() + 10);
    else if (e.key === 'f') toggleFull();
    else if (e.key === 'c') $('lc-cc').click();
    else if (e.key === 'Escape') { P.root.classList.remove('lc-theatre'); syncFull(); }
  }

  let _listening = false;
  function listen() {
    if (_listening) return;
    _listening = true;
    window.addEventListener('popstate', onPop);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    document.addEventListener('fullscreenchange', syncFull);
  }

  function open(onBack) {
    _onBack = onBack || null;
    listen();
    if (window.SpeechEngine && SpeechEngine.cancel) { try { SpeechEngine.cancel(); } catch (e) {} }
    showLibrary();
  }

  function close() {
    destroy();
    document.body.classList.remove('lc-open');
    if (typeof _onBack === 'function') _onBack();
    else if (window.ThreeDClass) ThreeDClass._backToHub();
  }

  window.LiveClass = { open };
}());
