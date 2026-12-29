/* ============================================================
   js/settings.js — Student Settings
   ============================================================
   One place where a student controls their own app experience.
   Every switch takes effect immediately.

   Saved on THIS device (localStorage):
     dark mode, text size, sounds, fewer animations, in-app pop-ups
   Saved on the student's ACCOUNT (Firestore students/{uid}.pushPrefs),
   because the server needs to read them when deciding who gets a
   phone alert:
     pushPrefs.dm        false = student paused teacher-message alerts
     pushPrefs.games     true  = alert me about game challenges
     pushPrefs.reminders false = no daily study reminders
     pushPrefs.groups    { [groupId]: true } = alert me for that group
     pushPrefs.hiddenSubjects { [classKey]: [subject, ...] } = subjects the
                         student does not take; hidden from their own practice
                         exam picker only (teacher tasks are never affected)

   Teacher-message alerts also need students/{uid}.dmPushEnabled === true,
   which only the teacher can set (Teacher → Push tab).
   Public chat is never sent as a phone alert.
   ============================================================ */
(function () {
  'use strict';

  var LS = {
    text:   'vtx_set_text',     // 'normal' | 'large' | 'xlarge'
    motion: 'vtx_set_motion',   // 'full' | 'reduce'
    sound:  'vtx_set_sound',    // 'on' | 'off'
    popups: 'vtx_set_popups',   // 'on' | 'off'
  };
  var TEXT_SIZES = { normal: '100%', large: '112.5%', xlarge: '125%' };
  var MODAL_ID   = 'vtxSettingsModal';

  var _s = null;          // loaded state while the modal is open
  var _busy = false;

  /* ── tiny helpers ── */
  function _ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function _lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function _esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function _toast(msg, type) { if (window.UI && UI.toast) UI.toast(msg, type || 'info', 3500); }
  function _uid() { return window.AppState && AppState.userId; }
  function _db()  { return window.fbDb; }
  function _isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }

  /* ══════════════════════════════════════════════════════════
     DEVICE SETTINGS — applied instantly, on load and on change
  ══════════════════════════════════════════════════════════ */
  function applyLocal() {
    document.documentElement.style.fontSize = TEXT_SIZES[_ls(LS.text, 'normal')] || '100%';
    document.documentElement.setAttribute('data-reduce-motion', _ls(LS.motion, 'full') === 'reduce' ? 'true' : 'false');
    if (window.VtxSound) {
      if (_ls(LS.sound, 'on') === 'off') { VtxSound.disable(); } else { VtxSound.enable(); }
    }
    _injectGlobalStyles();
  }

  function get(key) {
    if (key === 'popups') return _ls(LS.popups, 'on') !== 'off';
    if (key === 'sound')  return _ls(LS.sound,  'on') !== 'off';
    if (key === 'reduceMotion') return _ls(LS.motion, 'full') === 'reduce';
    if (key === 'textSize') return _ls(LS.text, 'normal');
    return undefined;
  }

  /* ══════════════════════════════════════════════════════════
     HIDDEN SUBJECTS (student's own practice exams only)
  ══════════════════════════════════════════════════════════ */
  var MIN_VISIBLE = 2;   // the exam picker needs at least 2 subjects

  function _classKey() {
    var d = (window.AppState && AppState.studentData) || {};
    return String(d.class || '').replace(/\s+/g, '').toLowerCase();
  }
  function _savedHidden(classKey) {
    var d = (window.AppState && AppState.studentData) || {};
    var map = (d.pushPrefs && d.pushPrefs.hiddenSubjects) || {};
    var list = map[classKey];
    return Array.isArray(list) ? list.filter(function (x) { return typeof x === 'string'; }) : [];
  }
  function _classSubjects(classKey) {
    var bank = null;
    try { bank = window.questions; } catch (e) {}
    var cb = bank && bank[classKey];
    if (!cb || typeof cb !== 'object' || Array.isArray(cb)) return [];
    return Object.keys(cb).filter(function (k) { return Array.isArray(cb[k]) && cb[k].length > 0; });
  }

  // Used by the exam screen. Returns only subjects that still exist in the class bank.
  // If hiding them would leave fewer than 2 subjects (e.g. the teacher removed some),
  // nothing is hidden so the student is never locked out of practising.
  function getHiddenSubjects(classKey, bankSubjects) {
    var subjects = Array.isArray(bankSubjects) ? bankSubjects : _classSubjects(classKey);
    var hidden = _savedHidden(classKey).filter(function (x) { return subjects.indexOf(x) !== -1; });
    if (subjects.length - hidden.length < MIN_VISIBLE) return [];
    return hidden;
  }

  function _subjectsHtml() {
    var ck = _classKey();
    var all = _classSubjects(ck).sort(function (a, b) { return a.localeCompare(b); });
    var h = '<p class="vs-h">My subjects</p>';
    if (!ck || all.length === 0) {
      return h + '<div class="vs-card"><div class="vs-row"><div class="vs-txt"><p class="vs-d" style="margin:0;">' +
        'Your subjects will appear here once your class questions have loaded.</p></div></div></div>';
    }
    var hidden = _savedHidden(ck).filter(function (x) { return all.indexOf(x) !== -1; });
    var shown = all.length - hidden.length;
    var locked = all.length < MIN_VISIBLE + 1;   // nothing could ever be hidden
    h += '<div class="vs-card">';
    h += '<div class="vs-row vs-sub-head"><div class="vs-txt"><p class="vs-t">Subjects I take</p>' +
      '<p class="vs-d">Switch off any subject you do not offer. It will be removed from your practice exam list. ' +
      'Tasks set by your teacher are not affected.</p></div>' +
      '<span class="vs-count" aria-live="polite">' + shown + ' of ' + all.length + '</span></div>';
    all.forEach(function (subj) {
      var on = hidden.indexOf(subj) === -1;
      // the last two visible subjects stay on so the exam list never becomes unusable
      var dis = locked || _subBusy || (on && shown <= MIN_VISIBLE);
      h += '<div class="vs-row vs-sub">' +
        '<div class="vs-txt"><p class="vs-t' + (on ? '' : ' vs-off') + '">' + _esc(subj) + '</p></div>' +
        '<button class="vs-sw" role="switch" aria-label="' + _esc('Show ' + subj) + '" aria-checked="' + (on ? 'true' : 'false') + '"' +
        ' data-act="' + _esc('sub:' + subj) + '"' + (dis ? ' disabled' : '') + '><span></span></button></div>';
    });
    if (hidden.length) {
      h += '<button type="button" class="vs-act" data-act="subAll"' + (_subBusy ? ' disabled' : '') + '><span>Show all subjects</span><i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i></button>';
    }
    h += '</div>';
    if (!locked && shown <= MIN_VISIBLE) {
      h += '<p class="vs-info">At least ' + MIN_VISIBLE + ' subjects must stay on so you can start a practice exam.</p>';
    }
    return h;
  }

  var _subBusy = false;
  async function _setHidden(list) {
    var ck = _classKey();
    var d = window.AppState && AppState.studentData;
    if (!ck || !d) return;
    var prev = _savedHidden(ck).slice();
    var all = _classSubjects(ck);
    list = list.filter(function (x, i) { return list.indexOf(x) === i; });
    if (all.length - list.filter(function (x) { return all.indexOf(x) !== -1; }).length < MIN_VISIBLE) {
      _toast('Keep at least ' + MIN_VISIBLE + ' subjects on.', 'info'); return;
    }
    function put(v) {
      d.pushPrefs = d.pushPrefs || {};
      d.pushPrefs.hiddenSubjects = d.pushPrefs.hiddenSubjects || {};
      if (v.length) d.pushPrefs.hiddenSubjects[ck] = v; else delete d.pushPrefs.hiddenSubjects[ck];
    }
    _subBusy = true; put(list); _render();
    try {
      var fp = new firebase.firestore.FieldPath('pushPrefs', 'hiddenSubjects', ck);
      var ref = _db().collection('students').doc(_uid());
      if (list.length) await ref.update(fp, list); else await ref.update(fp, firebase.firestore.FieldValue.delete());
      _subChanged = true;
    } catch (e) {
      console.error('[settings] subject save failed:', e);
      put(prev);
      _toast('Could not save that. Check your internet and try again.', 'error');
    }
    _subBusy = false; _render();
  }
  var _subChanged = false;

  function _injectGlobalStyles() {
    if (document.getElementById('_vtxSettingsGlobalCss')) return;
    var st = document.createElement('style');
    st.id = '_vtxSettingsGlobalCss';
    st.textContent =
      '[data-reduce-motion="true"] *, [data-reduce-motion="true"] *::before, [data-reduce-motion="true"] *::after {' +
        'animation-duration:.01ms !important; animation-iteration-count:1 !important;' +
        'transition-duration:.01ms !important; scroll-behavior:auto !important; }';
    document.head.appendChild(st);
  }

  /* ══════════════════════════════════════════════════════════
     MODAL STYLES
  ══════════════════════════════════════════════════════════ */
  function _injectStyles() {
    if (document.getElementById('_vtxSettingsCss')) return;
    var st = document.createElement('style');
    st.id = '_vtxSettingsCss';
    st.textContent = [
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center;',
        'background:rgba(0,0,0,.45);animation:vsFade .18s ease both;font-family:var(--font,inherit);}',
      '.vs-sheet{width:100%;max-width:520px;max-height:92vh;display:flex;flex-direction:column;',
        'background:var(--bg-page,var(--bg-base,#fff));border-radius:20px 20px 0 0;',
        'box-shadow:0 -10px 40px rgba(0,0,0,.25);animation:vsUp .25s cubic-bezier(.2,.9,.3,1) both;}',
      '@media (min-width:640px){#' + MODAL_ID + '{align-items:center;}.vs-sheet{border-radius:20px;max-height:86vh;}}',
      '.vs-head{display:flex;align-items:center;justify-content:space-between;gap:.75rem;',
        'padding:1rem 1.125rem;border-bottom:1px solid var(--border,#e5e7eb);flex-shrink:0;}',
      '.vs-title{font-size:1.0625rem;font-weight:700;color:var(--text-1,#0d0d0f);letter-spacing:-.01em;}',
      '.vs-x{width:34px;height:34px;border-radius:50%;border:1px solid var(--border,#e5e7eb);background:var(--bg-base,#fff);',
        'color:var(--text-2,#374151);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:16px;}',
      '.vs-body{overflow-y:auto;padding:.5rem 1.125rem 1.5rem;-webkit-overflow-scrolling:touch;}',
      '.vs-h{font-size:.6875rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;',
        'color:var(--text-4,#9ca3af);margin:1.25rem 0 .5rem;}',
      '.vs-card{border:1px solid var(--border,#e5e7eb);border-radius:14px;background:var(--bg-base,#fff);overflow:hidden;}',
      '.vs-row{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8125rem .9375rem;}',
      '.vs-row + .vs-row{border-top:1px solid var(--border,#e5e7eb);}',
      '.vs-txt{min-width:0;flex:1;}',
      '.vs-t{font-size:.875rem;font-weight:600;color:var(--text-1,#0d0d0f);line-height:1.3;word-break:break-word;}',
      '.vs-d{font-size:.75rem;color:var(--text-3,#6b7280);margin-top:2px;line-height:1.45;}',
      '.vs-note{font-size:.75rem;line-height:1.45;margin-top:.375rem;padding:.5rem .625rem;border-radius:10px;',
        'background:var(--warning-subtle,#fff7e6);color:var(--warning-text,#8a5a00);}',
      '.vs-info{font-size:.75rem;color:var(--text-3,#6b7280);line-height:1.5;padding:.625rem .25rem 0;}',
      '.vs-sw{position:relative;width:46px;height:28px;border-radius:99px;border:none;cursor:pointer;flex-shrink:0;padding:0;',
        'background:var(--bg-muted,#d1d5db);transition:background .2s;}',
      '.vs-sw span{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;',
        'box-shadow:0 1px 4px rgba(0,0,0,.25);transition:transform .2s;display:block;}',
      '.vs-sw[aria-checked="true"]{background:var(--success,#16a34a);}',
      '.vs-sw[aria-checked="true"] span{transform:translateX(18px);}',
      '.vs-sw:disabled{opacity:.45;cursor:not-allowed;}',
      '.vs-sw:focus-visible,.vs-seg button:focus-visible,.vs-x:focus-visible,.vs-btn:focus-visible{outline:2px solid var(--accent,#4f6ef7);outline-offset:2px;}',
      '.vs-seg{display:flex;gap:4px;padding:3px;border-radius:10px;background:var(--bg-muted,#eef0f3);flex-shrink:0;}',
      '.vs-seg button{border:none;background:transparent;padding:.375rem .625rem;border-radius:8px;cursor:pointer;',
        'font-size:.75rem;font-weight:600;color:var(--text-3,#6b7280);font-family:inherit;}',
      '.vs-seg button[aria-pressed="true"]{background:var(--bg-base,#fff);color:var(--text-1,#0d0d0f);box-shadow:0 1px 3px rgba(0,0,0,.15);}',
      '.vs-avbtn{position:relative;flex-shrink:0;width:72px;height:72px;padding:0;border:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.vs-avc{display:flex;align-items:center;justify-content:center;width:72px;height:72px;border-radius:50%;box-sizing:border-box;font-size:1.75rem;font-weight:700;background:var(--accent-subtle,#eaf0ff);border:2px solid var(--accent-border,#bfd0ff);color:var(--accent-text,#2d49d6);}',
      '.vs-avbadge{position:absolute;right:-2px;bottom:-2px;width:26px;height:26px;border-radius:50%;background:var(--accent,#4f6ef7);color:#fff;display:flex;align-items:center;justify-content:center;font-size:.8125rem;border:2px solid var(--bg-base,#fff);}',
      '.vs-avbtn:focus-visible,.vs-act:focus-visible{outline:2px solid var(--accent,#4f6ef7);outline-offset:-2px;}',
      // photo actions: quiet full-width rows, same look as the other settings rows
      '.vs-act{display:flex;align-items:center;justify-content:space-between;gap:1rem;width:100%;min-height:48px;padding:0 .9375rem;border:0;border-top:1px solid var(--border,#e5e7eb);background:none;color:var(--text-1,#0d0d0f);font:inherit;font-size:.875rem;font-weight:600;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.vs-act i{font-size:.9375rem;color:var(--text-4,#9ca3af);flex-shrink:0;}',
      '.vs-act:active{background:var(--bg-muted,#eef0f3);}',
      '.vs-act.vs-danger{color:var(--danger,#dc2626);}',
      '.vs-act[disabled]{opacity:.5;}',
      '.vs-btn{width:100%;padding:.75rem;border-radius:12px;border:1px solid var(--border,#e5e7eb);background:var(--bg-base,#fff);',
        'color:var(--text-2,#374151);font-size:.875rem;font-weight:600;cursor:pointer;font-family:inherit;}',
      '.vs-btn[data-loading="true"]{pointer-events:none;color:transparent;position:relative;overflow:hidden;',
        'background:linear-gradient(90deg,var(--bg-muted,#eef0f3) 25%,var(--bg-base,#fff) 50%,var(--bg-muted,#eef0f3) 75%);',
        'background-size:200% 100%;animation:vsShimmer 1.2s linear infinite;}',
      '.vs-btn[data-loading="true"]::after{content:"Signing out\\2026";position:absolute;inset:0;display:flex;align-items:center;',
        'justify-content:center;gap:.5rem;color:var(--text-2,#374151);}',
      '.vs-sub{padding-top:.6875rem;padding-bottom:.6875rem;}',
      '.vs-sub-head{align-items:flex-start;}',
      '.vs-count{flex-shrink:0;font-size:.75rem;font-weight:600;color:var(--text-3,#6b7280);font-variant-numeric:tabular-nums;padding-top:2px;}',
      '.vs-t.vs-off{color:var(--text-4,#9ca3af);text-decoration:line-through;text-decoration-color:var(--border,#d1d5db);}',
      '@keyframes vsShimmer{from{background-position:200% 0}to{background-position:-200% 0}}',
      '.vs-loading{padding:2rem 0;text-align:center;color:var(--text-3,#6b7280);font-size:.875rem;}',
      '@keyframes vsFade{from{opacity:0}to{opacity:1}}',
      '@keyframes vsUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}',
    ].join('');
    document.head.appendChild(st);
  }

  /* ══════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════ */
  function _switchRow(act, title, desc, on, opts) {
    opts = opts || {};
    return '<div class="vs-row">' +
      '<div class="vs-txt"><p class="vs-t">' + _esc(title) + '</p>' +
        (desc ? '<p class="vs-d">' + _esc(desc) + '</p>' : '') +
        (opts.note ? '<p class="vs-note">' + _esc(opts.note) + '</p>' : '') +
      '</div>' +
      '<button class="vs-sw" role="switch" aria-label="' + _esc(title) + '" aria-checked="' + (on ? 'true' : 'false') + '"' +
        ' data-act="' + _esc(act) + '"' + (opts.disabled ? ' disabled' : '') + '><span></span></button>' +
    '</div>';
  }

  function _segRow(act, title, desc, options, current) {
    return '<div class="vs-row">' +
      '<div class="vs-txt"><p class="vs-t">' + _esc(title) + '</p>' +
        (desc ? '<p class="vs-d">' + _esc(desc) + '</p>' : '') + '</div>' +
      '<div class="vs-seg" role="group" aria-label="' + _esc(title) + '">' +
        options.map(function (o) {
          return '<button data-act="' + _esc(act + ':' + o[0]) + '" aria-pressed="' + (o[0] === current ? 'true' : 'false') + '">' + _esc(o[1]) + '</button>';
        }).join('') +
      '</div></div>';
  }

  function _alertsHtml() {
    if (!_s) return '<div class="vs-loading">Loading your settings…</div>';

    var st = _s.status || {};
    var p  = _s.prefs;
    var masterNote = '';
    if (st.needsIOSInstall) {
      masterNote = 'On iPhone, first tap the Share button, choose “Add to Home Screen”, then open Vertex from your Home Screen.';
    } else if (!st.supported) {
      masterNote = 'This phone or browser can’t show alerts.';
    } else if (st.blocked) {
      masterNote = 'Alerts are blocked. Open your phone or browser settings, find this app, and allow Notifications.';
    }

    var anyOn = (p.dm !== false && _s.dmByTeacher) || p.games === true || p.reminders !== false ||
      Object.keys(p.groups || {}).some(function (k) { return p.groups[k] === true; });
    var offHint = (!st.on && st.supported && !st.blocked && anyOn)
      ? 'Phone alerts are off, so nothing will pop up on your phone yet. Switch it on above.' : '';

    var html = '';
    html += '<p class="vs-h">Alerts on your phone</p><div class="vs-card">';
    html += _switchRow('master', 'Phone alerts',
      'Get a little pop-up on your phone when something new happens — even when the app is closed.',
      !!st.on, { disabled: !st.supported || (!!st.blocked && !st.on), note: masterNote });
    html += '</div>';
    if (offHint) html += '<p class="vs-note" style="margin-top:.5rem;">' + _esc(offHint) + '</p>';

    html += '<p class="vs-h">What should pop up?</p><div class="vs-card">';
    html += _switchRow('dm', 'Messages from your teacher',
      _s.dmByTeacher
        ? 'Get an alert when Master Timothy sends you a message.'
        : 'Your teacher has not turned this on for you yet. Once they do, you can pause or resume it here.',
      _s.dmByTeacher && p.dm !== false, { disabled: !_s.dmByTeacher });
    html += _switchRow('games', 'Game challenges',
      'Find out right away when a friend challenges you to a quiz.', p.games === true);
    html += _switchRow('reminders', 'Daily study reminders',
      'A nudge about your tasks and upcoming sessions.', p.reminders !== false);
    html += '</div>';

    html += '<p class="vs-h">Group chats</p>';
    if (_s.groups.length === 0) {
      html += '<div class="vs-card"><div class="vs-row"><div class="vs-txt"><p class="vs-d" style="margin:0;">You are not in any group chats yet.</p></div></div></div>';
    } else {
      html += '<div class="vs-card">' + _s.groups.map(function (g) {
        return _switchRow('group:' + g.id, g.name, 'Alert me about new messages in this group.',
          !!(p.groups && p.groups[g.id] === true));
      }).join('') + '</div>';
    }
    html += '<p class="vs-info">Public chat messages only show up inside the app. They never pop up on your phone.</p>';
    return html;
  }

  function _deviceHtml() {
    var html = '<p class="vs-h">How the app looks and feels</p><div class="vs-card">';
    html += _switchRow('dark', 'Dark mode', 'Easier on your eyes at night.', _isDark());
    html += _segRow('text', 'Text size', 'Make words bigger if they are hard to read.',
      [['normal', 'Normal'], ['large', 'Big'], ['xlarge', 'Bigger']], _ls(LS.text, 'normal'));
    html += _switchRow('sound', 'Sounds', 'Game and app sound effects.', get('sound'));
    html += _switchRow('motion', 'Fewer animations', 'Less moving and sliding around on the screen.', get('reduceMotion'));
    html += _switchRow('popups', 'Message pop-ups inside the app',
      'The small box that slides in when a new message arrives while you are using the app.', get('popups'));
    html += '</div>';
    return html;
  }

  function _liveHtml() {
    var live = !!(window.Meet && window.Meet.live);
    return '<p class="vs-h">Live classes</p><div class="vs-card">' +
      '<button type="button" class="vs-act" data-act="liveMeet"><span><i class="ph ph-video-camera" aria-hidden="true" style="margin-right:.5rem;vertical-align:-2px"></i>Live meetings' +
      (live ? ' <b style="color:var(--danger);font-size:.75rem;margin-left:.35rem">Live now</b>' : '') + '</span><i class="ph ph-caret-right" aria-hidden="true"></i></button></div>';
  }

  function _accountHtml() {
    var d = (window.AppState && AppState.studentData) || {};
    var uid = _uid() || '';
    var letter = _esc((d.name || 'S').charAt(0).toUpperCase());
    var has = window.VtxAvatar && VtxAvatar.has(uid);
    return '<p class="vs-h">My account</p>' +
      '<div class="vs-card">' +
        '<div class="vs-row" style="justify-content:flex-start;gap:1rem">' +
          '<button type="button" class="vs-avbtn" data-act="avPick" aria-label="Change profile photo">' +
            '<span class="vs-avc" data-vtx-av="' + _esc(uid) + '">' + letter + '</span>' +
            '<span class="vs-avbadge" aria-hidden="true"><i class="ph ph-camera"></i></span>' +
          '</button>' +
          '<div class="vs-txt"><p class="vs-t">' + _esc(d.name || 'Student') + '</p>' +
          '<p class="vs-d">' + _esc([d.class, d.school].filter(Boolean).join(' \u00b7 ')) + '</p></div>' +
        '</div>' +
        '<button type="button" class="vs-act" data-act="avPick"><span>' + (has ? 'Change photo' : 'Add a photo') + '</span><i class="ph ph-caret-right" aria-hidden="true"></i></button>' +
        '<button type="button" class="vs-act" data-act="avChar"><span>Create character</span><i class="ph ph-caret-right" aria-hidden="true"></i></button>' +
        (has ? '<button type="button" class="vs-act vs-danger" data-act="avRemove">Remove photo</button>' : '') +
      '</div>' +
      '<p class="vs-info">' + (has ? 'Your photo shows to your teachers and classmates.' : 'Optional. Without a photo, a character is picked for you.') + '</p>' +
      '<div style="margin-top:.75rem;"><button class="vs-btn" data-act="signout">Sign out</button></div>';
  }

  var _pkHost = null;
  function _securityHtml() {
    return window.Passkeys ? '<p class="vs-h">Sign-in and security</p><div id="vsPasskeys"></div>' : '';
  }

  function _render() {
    var body = document.getElementById('vsBody');
    if (!body) return;
    var top = body.scrollTop;
    body.innerHTML = _alertsHtml() + _deviceHtml() + _liveHtml() + _subjectsHtml() + _securityHtml() + _accountHtml();
    // The passkey list is one element that survives redraws, so it is only fetched once per visit.
    var slot = document.getElementById('vsPasskeys');
    if (slot && window.Passkeys) {
      if (!_pkHost) { _pkHost = document.createElement('div'); Passkeys.mount(_pkHost); }
      slot.appendChild(_pkHost);
    }
    body.scrollTop = top;
  }

  /* ══════════════════════════════════════════════════════════
     LOAD + SAVE
  ══════════════════════════════════════════════════════════ */
  async function _load() {
    var uid = _uid();
    var status = { supported: false, on: false };
    try { if (window.Notifications) status = await Notifications.getStatus(); } catch (e) {}

    var doc = {};
    try {
      var snap = await _db().collection('students').doc(uid).get();
      if (snap.exists) doc = snap.data() || {};
    } catch (e) { console.warn('[settings] profile read failed:', e); }

    var groups = [];
    try {
      var gs = await _db().collection('groupChats').where('memberUids', 'array-contains', uid).get();
      gs.forEach(function (d) { groups.push({ id: d.id, name: (d.data().name || 'Group chat') }); });
      groups.sort(function (a, b) { return a.name.localeCompare(b.name); });
    } catch (e) { console.warn('[settings] groups read failed:', e); }

    var prefs = doc.pushPrefs || {};
    _s = {
      status: status,
      dmByTeacher: doc.dmPushEnabled === true,
      prefs: { dm: prefs.dm, games: prefs.games, reminders: prefs.reminders, groups: prefs.groups || {} },
      groups: groups,
    };
  }

  function _savePref(pathParts, value) {
    var fp = new firebase.firestore.FieldPath(...['pushPrefs'].concat(pathParts));
    return _db().collection('students').doc(_uid()).update(fp, value);
  }

  function _mirrorLocally() {
    if (window.AppState && AppState.studentData && _s) {
      var hs = (AppState.studentData.pushPrefs || {}).hiddenSubjects;
      AppState.studentData.pushPrefs = JSON.parse(JSON.stringify(_s.prefs));
      if (hs) AppState.studentData.pushPrefs.hiddenSubjects = hs;
    }
  }

  async function _refreshStatus() {
    try { _s.status = await Notifications.getStatus(); } catch (e) {}
  }

  // Turn a saved alert choice on/off. Turning ON also makes sure the phone is set up for alerts.
  async function _togglePref(key, groupId) {
    var p = _s.prefs;
    var cur, next;
    if (groupId) { cur = p.groups[groupId] === true; }
    else if (key === 'games') { cur = p.games === true; }
    else { cur = p[key] !== false; }               // dm, reminders default to ON
    next = !cur;

    if (next && window.Notifications) {
      var ok = await Notifications.ensureOn();
      await _refreshStatus();
      if (!ok) { _render(); return; }              // permission refused → leave switch off
    }

    // apply instantly in the UI
    if (groupId) { p.groups[groupId] = next; } else { p[key] = next; }
    _render();

    try {
      if (groupId) await _savePref(['groups', groupId], next);
      else         await _savePref([key], next);
      _mirrorLocally();
    } catch (e) {
      console.error('[settings] save failed:', e);
      if (groupId) { p.groups[groupId] = cur; } else { p[key] = cur; }
      _render();
      _toast('Could not save that. Check your internet and try again.', 'error');
    }
  }

  async function _toggleMaster() {
    if (!window.Notifications) return;
    if (_s.status.on) { await Notifications.unsubscribe(); }
    else              { await Notifications.subscribe(); }
    await _refreshStatus();
    _render();
  }

  /* ══════════════════════════════════════════════════════════
     EVENTS
  ══════════════════════════════════════════════════════════ */
  async function _onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-act');

    if (act === 'avPick') {
      if (_avBusy || !window.VtxAvatar) return;
      _avBusy = true;
      try {
        var r = await VtxAvatar.pick();
        if (r === 'saved') _toast('Profile photo updated', 'success');
        else if (r && r.warn) _toast(r.warn, 'info');
      } catch (err) { _toast(err.message || 'Could not update your photo.', 'error'); }
      _avBusy = false; _render(); return;
    }
    if (act === 'avChar') {
      if (_avBusy || !window.VtxAvatar) return;
      _avBusy = true;
      try {
        var rc = await VtxAvatar.pickCharacter();
        if (rc === 'saved') _toast('Character saved', 'success');
        else if (rc && rc.warn) _toast(rc.warn, 'info');
      } catch (err) { _toast(err.message || 'Could not save your character.', 'error'); }
      _avBusy = false; _render(); return;
    }
    if (act === 'avRemove') {
      if (el.getAttribute('data-confirm') !== '1') {          // two taps: tap, then tap again to confirm
        el.setAttribute('data-confirm', '1'); el.textContent = 'Tap again to remove';
        setTimeout(function () { if (el.isConnected) { el.removeAttribute('data-confirm'); el.textContent = 'Remove photo'; } }, 3000);
        return;
      }
      try { await VtxAvatar.remove(); _toast('Photo removed. Your default character is back.', 'success'); }
      catch (err) { _toast(err.message || 'Could not remove photo.', 'error'); }
      _render(); return;
    }

    if (act.indexOf('sub:') === 0) {
      if (_subBusy) return;
      var subj = act.slice(4), cur = _savedHidden(_classKey());
      _setHidden(cur.indexOf(subj) === -1 ? cur.concat(subj) : cur.filter(function (x) { return x !== subj; }));
      return;
    }
    if (act === 'subAll') { if (!_subBusy) _setHidden([]); return; }

    // Device settings (instant, no waiting)
    if (act === 'dark') {
      if (window.VtxTheme) VtxTheme.apply(_isDark() ? 'light' : 'dark');
      _render(); return;
    }
    if (act.indexOf('text:') === 0) {
      _lsSet(LS.text, act.split(':')[1]); applyLocal(); _render(); return;
    }
    if (act === 'sound')  { _lsSet(LS.sound,  get('sound')  ? 'off' : 'on');   applyLocal(); _render(); return; }
    if (act === 'motion') { _lsSet(LS.motion, get('reduceMotion') ? 'full' : 'reduce'); applyLocal(); _render(); return; }
    if (act === 'popups') { _lsSet(LS.popups, get('popups') ? 'off' : 'on'); _render(); return; }
    if (act === 'liveMeet') {
      if (window.VtxSettings) VtxSettings.close();
      if (window.Meet) Meet.open();
      return;
    }
    if (act === 'signout') {
      if (el.getAttribute('data-loading') === 'true') return;
      el.setAttribute('data-loading', 'true');
      el.setAttribute('aria-busy', 'true');
      el.setAttribute('aria-label', 'Signing out');
      try {
        if (window.App && App.logout) await App.logout();
        close();
      } catch (err) {
        console.error('[settings] sign out failed:', err);
        el.removeAttribute('data-loading'); el.removeAttribute('aria-busy');
        _toast('Could not sign out. Please try again.', 'error');
      }
      return;
    }

    // Alert settings (need the loaded state; ignore taps while one is still saving)
    if (!_s || _busy) return;
    _busy = true;
    try {
      if (act === 'master')                { await _toggleMaster(); }
      else if (act === 'dm')               { await _togglePref('dm'); }
      else if (act === 'games')            { await _togglePref('games'); }
      else if (act === 'reminders')        { await _togglePref('reminders'); }
      else if (act.indexOf('group:') === 0){ await _togglePref(null, act.slice(6)); }
    } finally { _busy = false; }
  }

  var _avBusy = false;
  function _onAvChange() { if (document.getElementById(MODAL_ID) && !_avBusy) _render(); }
  function _onKey(e) { if (e.key === 'Escape' && !document.querySelector('.vac')) close(); }

  /* ══════════════════════════════════════════════════════════
     OPEN / CLOSE
  ══════════════════════════════════════════════════════════ */
  async function open() {
    if (document.getElementById(MODAL_ID)) return;
    if (!_uid()) return;
    _injectStyles();
    _s = null;
    _pkHost = null;

    var m = document.createElement('div');
    m.id = MODAL_ID;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', 'Settings');
    m.innerHTML =
      '<div class="vs-sheet">' +
        '<div class="vs-head"><h2 class="vs-title">Settings</h2>' +
          '<button class="vs-x" id="vsClose" aria-label="Close settings"><i class="ph ph-x"></i></button></div>' +
        '<div class="vs-body" id="vsBody"></div>' +
      '</div>';
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    m.addEventListener('click', _onClick);
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', _onKey);
    document.addEventListener('vtx-avatar-change', _onAvChange);
    document.getElementById('vsClose').addEventListener('click', close);
    document.getElementById('vsClose').focus();

    _render();            // shows "Loading…" for the alerts part, device settings are ready now
    await _load();
    _render();
  }

  function close() {
    var m = document.getElementById(MODAL_ID);
    if (m) m.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', _onKey);
    document.removeEventListener('vtx-avatar-change', _onAvChange);
    _s = null;
    // Redraw the practice list behind the sheet if subjects changed (never during a running exam).
    if (_subChanged) {
      _subChanged = false;
      try { if (!(window.AppState && AppState.exam) && window.Exam && Exam.renderSubjectSelection && document.getElementById('subjectPillGrid') !== undefined) Exam.renderSubjectSelection(); } catch (e) {}
    }
  }

  applyLocal();

  window.VtxSettings = { open: open, close: close, get: get, applyLocal: applyLocal, getHiddenSubjects: getHiddenSubjects };
})();
