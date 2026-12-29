/* ============================================================
   js/passkeys.js — Face ID / fingerprint / PIN sign-in (passkeys)
   The browser does the biometric check; the Worker verifies the
   result (see worker-passkeys.js). No biometric data ever leaves
   the phone, and nothing here is trusted by the server.
   ============================================================ */
(function () {
  'use strict';

  var WORKER_URL = 'https://vertex-worker.gbemigaakinde.workers.dev';
  var MODAL_ID = 'vtxPasskeyModal';
  var RECENT_SECS = 4 * 60;          // a little under the Worker's 5 minutes

  /* ══════════════════════════════════════════════════════════
     WHAT DOES THIS DEVICE CALL ITS UNLOCK?
     No browser says which sensor is set up, so we only claim what we can know.
  ══════════════════════════════════════════════════════════ */
  var UNLOCK = {
    faceid:  { name: 'Face ID',       button: 'Sign in with Face ID',       setup: 'Set up Face ID',       asks: 'Face ID or your iPhone passcode', icon: 'face' },
    touchid: { name: 'Touch ID',      button: 'Sign in with Touch ID',      setup: 'Set up Touch ID',      asks: 'Touch ID or your passcode', icon: 'finger' },
    ipad:    { name: 'Face ID or Touch ID', button: 'Sign in with Face ID or Touch ID', setup: 'Set up Face ID or Touch ID', asks: 'Face ID, Touch ID or your passcode', icon: 'face' },
    mac:     { name: 'Touch ID',      button: 'Sign in with Touch ID',      setup: 'Set up Touch ID',      asks: 'Touch ID or your Mac password', icon: 'finger' },
    android: { name: 'Fingerprint or face', button: 'Sign in with fingerprint or face', setup: 'Set up fingerprint or face', asks: 'your fingerprint, face or screen lock', icon: 'finger' },
    windows: { name: 'Windows Hello', button: 'Sign in with Windows Hello', setup: 'Set up Windows Hello', asks: 'your face, fingerprint or Windows PIN', icon: 'finger' },
    passkey: { name: 'Passkey',       button: 'Sign in with a passkey',     setup: 'Set up a passkey',     asks: 'your screen lock, phone or security key', icon: 'key' }
  };
  var _noBuiltIn = false;   // true once the browser says this device has no built-in unlock

  function platform() {
    var ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
    var shortSide = Math.min(screen.width, screen.height), longSide = Math.max(screen.width, screen.height);
    var isIPhone = /iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touch && shortSide < 600);   // "desktop site" mode
    if (isIPhone) return 'iphone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'ipad';
    if (/Android/.test(ua)) return 'android';
    if (/Windows/.test(ua)) return 'windows';
    if (/Macintosh/.test(ua)) return 'mac';
    if (/CrOS/.test(ua)) return 'chromeos';
    // Android phone with "Desktop site" switched on calls itself Linux.
    if (/Linux/.test(ua) && touch && shortSide && longSide < 1400 && window.matchMedia && matchMedia('(pointer: coarse)').matches) return 'android';
    return 'other';
  }
  function unlock() {
    if (_noBuiltIn) return UNLOCK.passkey;
    var p = platform();
    // iPhones with a Home button (SE, 8 and older) have a 16:9 screen and use Touch ID.
    if (p === 'iphone') return Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) < 1.9 ? UNLOCK.touchid : UNLOCK.faceid;
    return UNLOCK[p] || UNLOCK.passkey;
  }

  var SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">';
  var ICONS = {
    face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5V13h-1M9 15.5c1.8 1.4 4.2 1.4 6 0"/>',
    finger: '<path d="M5 6.5a9 9 0 0 1 14 0M3.5 12a8.5 8.5 0 0 1 17 0c0 1.5 0 2.5-.3 4M7 19.5c.7-1.7 1-4 1-7.5a4 4 0 0 1 8 0c0 3-.2 6-1.2 8.5M12 12c0 4-.5 7-2 9.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>'
  };
  function icon() { return SVG + ICONS[unlock().icon] + '</svg>'; }

  // Ask once, early. A PC without Windows Hello (for example) gets the plain "passkey" wording.
  if (window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (yes) {
      _noBuiltIn = !yes;
      var btn = document.getElementById('pkLoginBtn');
      if (btn && _noBuiltIn) btn.innerHTML = icon() + '<span>' + unlock().button + '</span>';
    }).catch(function () {});
  }

  function supported() {
    return !!(window.isSecureContext && window.PublicKeyCredential && window.SimpleWebAuthnBrowser &&
              window.SimpleWebAuthnBrowser.browserSupportsWebAuthn());
  }
  function _esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function _toast(m, t) { if (window.UI && UI.toast) UI.toast(m, t || 'info', 6000); }

  async function _api(path, body, signedIn) {
    if (navigator.onLine === false) throw new Error('You are offline. Switch on your data or Wi-Fi, then try again.');
    var headers = { 'Content-Type': 'application/json' };
    if (signedIn) headers.Authorization = 'Bearer ' + await window.fbAuth.currentUser.getIdToken();
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 30000);
    var res, data;
    try {
      res = await fetch(WORKER_URL + '/passkey/' + path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}), signal: ctl.signal });
      data = await res.json();
    } catch (e) {
      throw new Error('We could not reach the server. Check your internet and try again.');
    } finally { clearTimeout(timer); }
    if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { code: data.code });
    return data;
  }

  // What the browser said, in plain English. null = the person simply closed the prompt.
  function _deviceError(e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return null;
    if (e && e.name === 'InvalidStateError') return 'This device already has a passkey for your account.';
    if (e && e.name === 'SecurityError') return 'Passkeys do not work on this website address. Please use your password.';
    return 'Your device could not complete that. Check that a screen lock is set up, then try again.';
  }

  /* ══════════════════════════════════════════════════════════
     LOGIN PAGE
  ══════════════════════════════════════════════════════════ */
  function loginButtonHtml() {
    if (!supported()) return '';   // unsupported device: the password form is all they see
    return '<div id="pkLoginWrap">' +
      '<div aria-hidden="true" style="display:flex;align-items:center;gap:.75rem;margin:var(--sp-3) 0;color:var(--text-4);font-size:var(--text-xs);">' +
        '<span style="flex:1;height:1px;background:var(--border);"></span>or<span style="flex:1;height:1px;background:var(--border);"></span></div>' +
      '<button type="button" id="pkLoginBtn" onclick="Passkeys.signIn()" class="btn bg-gray-500 w-full btn-lg btn-shimmer">' +
        icon() + '<span>' + unlock().button + '</span></button>' +
    '</div>';
  }

  var _signingIn = false;
  var _ready = null;   // options fetched but the browser refused to open the prompt: reuse them on the next tap

  async function signIn() {
    if (_signingIn) return;
    _dropOffer();
    var admnoEl = document.getElementById('loginAdmnoFields');
    var isAdmno = !!admnoEl && admnoEl.style.display !== 'none';
    var input = document.getElementById(isAdmno ? 'loginAdmno' : 'loginEmail');
    var value = ((input && input.value) || '').trim();
    if (!value) return Auth.fieldError(input.id, isAdmno ? 'Please enter your registration number.' : 'Please enter your email address first.');
    if (!isAdmno && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return Auth.fieldError(input.id, 'That email address does not look right.');

    var btn = document.getElementById('pkLoginBtn');
    var signedIn = false;
    _signingIn = true;
    UI.setLoading(btn, true);
    try {
      var email = value.toLowerCase();
      if (isAdmno) {
        // Same public lookup the password sign-in already uses.
        var key = value.toUpperCase();
        var snap = key.indexOf('/') === -1 ? await window.fbDb.collection('admissionNumbers').doc(key).get() : null;
        if (!snap || !snap.exists || !snap.data().email) return Auth.fieldError('loginAdmno', 'We could not find that registration number. Check it, or use the Email tab.');
        email = String(snap.data().email).toLowerCase();
      }

      var start = _ready && _ready.email === email && Date.now() - _ready.at < 120000 ? _ready.start : await _api('login/start', { email: email });
      _ready = null;
      var who = { mode: isAdmno ? 'admno' : 'email', id: isAdmno ? value.toUpperCase() : email, email: email };
      // No passkey for this account here: explain, and never open the device's own prompt.
      if (start.enrolled === false) return _notSetUp(who);

      var response;
      var asked = Date.now();
      try {
        response = await SimpleWebAuthnBrowser.startAuthentication({ optionsJSON: start.options });
      } catch (e) {
        var msg = _deviceError(e);
        // Refused instantly (some iPhones need a fresh tap after a slow network): keep the options for that tap.
        if (!msg && Date.now() - asked < 1000) { _ready = { email: email, start: start, at: Date.now() }; _toast('Tap the button once more.'); }
        else if (msg) _toast(msg, 'error');
        else _didNotFinish(who);
        return;
      }

      var done = await _api('login/finish', { challengeId: start.challengeId, response: response });
      if (window.AppState) AppState.cancelListener('schoolDropdown');
      if (window.RememberLogin) RememberLogin.prepare(isAdmno ? 'admno' : 'email', isAdmno ? value.toUpperCase() : email, email);
      await window.fbAuth.signInWithCustomToken(done.token);
      signedIn = true;
      // app.js takes over from here, with the same approval and profile checks as a password sign-in.
    } catch (e) {
      console.error('[passkey] sign-in failed:', e && e.code, e);
      _toast(e && e.code && String(e.code).indexOf('auth/') === 0 ? Auth.describeError(e, 'login-email') : e.message, 'error');
    } finally {
      _signingIn = false;
      // On success the button keeps shimmering until app.js swaps the screen (30s safety net).
      var stop = function () { if (btn && btn.isConnected) UI.setLoading(btn, false); };
      if (signedIn) setTimeout(stop, 30000); else stop();
    }
  }

  /* ══════════════════════════════════════════════════════════
     NOT SET UP YET → password once, then we offer to switch it on
  ══════════════════════════════════════════════════════════ */
  var OFFER_MS = 5 * 60 * 1000;
  var _offer = null;   // { email, at }, memory only, tied to the account that was typed

  function _dropOffer() {
    _offer = null;
    var note = document.getElementById('pkOfferNote');
    if (note) note.remove();
  }
  function _toPassword() {
    var pass = document.getElementById('loginPass');
    if (pass) pass.focus();
  }
  function _startOffer(who) {
    _dropOffer();
    _offer = { email: who.email, at: Date.now() };
    var btn = document.getElementById('loginBtn');
    if (!btn) return;
    var note = document.createElement('p');
    note.id = 'pkOfferNote';
    note.className = 'pk-note';
    note.setAttribute('role', 'status');
    note.textContent = 'Enter your password and sign in. We will then help you set up ' + _inSentence() + '.';
    btn.parentNode.insertBefore(note, btn);
    // Typing a different account withdraws the offer.
    ['loginEmail', 'loginAdmno'].forEach(function (id) {
      var i = document.getElementById(id);
      if (i) i.addEventListener('input', _dropOffer, { once: true });
    });
    _toPassword();   // still inside the tap, so phones open the keyboard
  }
  function _inSentence() {
    var n = unlock().name;
    return n === 'Passkey' ? 'a passkey' : n === 'Fingerprint or face' ? 'fingerprint or face sign-in' : n;
  }
  // Has this device remembered someone other than the person signing in?
  function _borrowed(who) {
    var all = window.RememberLogin ? RememberLogin.list() : [];
    return all.length > 0 && !all.some(function (a) { return a.id.toLowerCase() === who.id.toLowerCase(); });
  }

  function _sheet(title, body, buttons) {
    var m = _modal('<h2 class="pk-title">' + title + '</h2>' + body + '<div class="pk-actions pk-stack">' +
      buttons.map(function (b, i) {
        return '<button type="button" class="btn w-full btn-lg' + (i ? ' bg-gray-500' : '') + '" data-i="' + i + '">' + b[0] + '</button>';
      }).join('') + '</div>');
    m.setAttribute('aria-label', title);
    m.querySelectorAll('[data-i]').forEach(function (el) {
      el.addEventListener('click', function () { _close(m); buttons[+el.getAttribute('data-i')][1](); });
    });
    m.querySelector('[data-i="0"]').focus();
  }

  function _notSetUp(who) {
    var u = unlock(), shared = _borrowed(who);
    var setUp = [shared ? 'This is my own device, set it up' : 'Continue with password', function () { _startOffer(who); }];
    var plain = [shared ? 'Just sign in with password' : 'Not now', function () { _dropOffer(); _toPassword(); }];
    _sheet(u.name + ' isn’t set up yet',
      '<p class="pk-text">We found no quick sign-in for <b class="pk-who">' + _esc(who.id) + '</b> on this website. Turning it on takes a minute:</p>' +
      '<ol class="pk-steps"><li>Sign in with your password.</li><li>Tap <b>Continue</b> when we offer to set it up.</li>' +
      '<li>Next time, just tap <b>' + u.button + '</b>.</li></ol>' +
      (shared ? '<p class="pk-text"><b style="color:var(--danger)">Someone else uses this device.</b> Set it up only if they cannot unlock it.</p>' : '') +
      '<p class="pk-text">Already set it up? Check the spelling above.</p>',
      shared ? [plain, setUp] : [setUp, plain]);
  }

  // The account has a passkey, but the device prompt closed: often it was made on another phone.
  function _didNotFinish(who) {
    _sheet('Sign-in didn’t finish',
      '<p class="pk-text">You can try again. If your device found no passkey, or asked for a QR code, it was set up on a different device. ' +
      'Use your password, and we will help you add this one.' + (_borrowed(who) ? ' <b>Only add it if this device is yours.</b>' : '') + '</p>',
      [['Try again', signIn],
       ['Use password and add this device', function () { _startOffer(who); }],
       ['Not now', _toPassword]]);
  }

  // Called by app.js once an account has really opened.
  function afterSignIn(user) {
    var o = _offer;
    _offer = null;
    if (!o || !user || !supported() || Date.now() - o.at > OFFER_MS || String(user.email || '').toLowerCase() !== o.email) return;
    setTimeout(function () {   // let the dashboard draw first
      var now = window.fbAuth.currentUser;
      if (now && now.uid === user.uid) _addFlow(function () {});
    }, 800);
  }

  /* ══════════════════════════════════════════════════════════
     MANAGE PASSKEYS (student Settings, teacher top bar)
  ══════════════════════════════════════════════════════════ */
  function _styles() {
    if (document.getElementById('_vtxPkCss')) return;
    var st = document.createElement('style');
    st.id = '_vtxPkCss';
    st.textContent = [
      '.pk-overlay{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(0,0,0,.5);}',
      '.pk-box{width:100%;max-width:400px;max-height:88vh;overflow-y:auto;background:var(--bg-base,#fff);color:var(--text-1);border:1px solid var(--border);border-radius:16px;padding:1.25rem;box-shadow:0 20px 50px rgba(0,0,0,.3);}',
      '.pk-title{font-size:1.0625rem;font-weight:700;margin-bottom:.375rem;}',
      '.pk-text{font-size:.8125rem;line-height:1.55;color:var(--text-3);margin-bottom:1rem;}',
      '.pk-box input{width:100%;margin-bottom:.75rem;}',
      '.pk-err{font-size:.75rem;color:var(--danger);margin:0 0 .75rem;line-height:1.45;}',
      '.pk-actions{display:flex;gap:.5rem;}.pk-actions .btn{flex:1;}',
      '.pk-actions.pk-stack{flex-direction:column;}.pk-stack .btn{flex:none;height:auto!important;min-height:44px!important;white-space:normal!important;line-height:1.3!important;padding-top:8px!important;padding-bottom:8px!important;}',
      '.pk-steps{list-style:decimal;margin:0 0 1rem;padding-left:1.25rem;font-size:.8125rem;line-height:1.55;color:var(--text-1);}.pk-steps li{margin-bottom:.25rem;}',
      '.pk-who{word-break:break-all;color:var(--text-1);}',
      '.pk-card{border:1px solid var(--border);border-radius:14px;background:var(--bg-base,#fff);overflow:hidden;}',
      '.pk-row{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8125rem .9375rem;}',
      '.pk-row + .pk-row,.pk-add{border-top:1px solid var(--border);}',
      '.pk-name{font-size:.875rem;font-weight:600;color:var(--text-1);word-break:break-word;}',
      '.pk-sub{font-size:.75rem;color:var(--text-3);margin-top:2px;line-height:1.45;}',
      '.pk-link{border:0;background:none;font:inherit;font-size:.8125rem;font-weight:600;cursor:pointer;color:var(--danger);padding:.375rem 0;flex-shrink:0;}',
      '.pk-add{display:flex;align-items:center;gap:.5rem;width:100%;min-height:48px;padding:0 .9375rem;border-width:1px 0 0;background:none;color:var(--text-1);font:inherit;font-size:.875rem;font-weight:600;cursor:pointer;text-align:left;}',
      '.pk-add[disabled]{opacity:.5;cursor:not-allowed;}',
      '.pk-link:focus-visible,.pk-add:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;}',
    ].join('');
    document.head.appendChild(st);
  }

  function _date(ms) {
    return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function _deviceName() {
    var ua = navigator.userAgent;
    var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad'
      : /Android/.test(ua) ? 'Android phone' : /Windows/.test(ua) ? 'Windows computer' : /Macintosh/.test(ua) ? 'Mac'
      : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux computer' : 'Device';
    var br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
      : /OPR\//.test(ua) ? 'Opera' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
    return br ? os + ' (' + br + ')' : os;
  }

  // Draws the passkey list into `host` and keeps it up to date.
  async function mount(host) {
    if (!host || !window.fbAuth.currentUser) return;
    _styles();
    var uid = window.fbAuth.currentUser.uid;
    function draw(list, error) {
      var html = '<div class="pk-card">';
      if (error) html += '<div class="pk-row"><p class="pk-sub" style="margin:0;">' + _esc(error) + '</p><button type="button" class="pk-link" data-pk="retry" style="color:var(--accent);">Retry</button></div>';
      else if (!list) html += '<div class="pk-row"><p class="pk-sub" style="margin:0;">Checking your passkeys…</p></div>';
      else if (!list.length) html += '<div class="pk-row"><div><p class="pk-name">Quick sign-in is off</p><p class="pk-sub">Use ' + _esc(unlock().asks) + ' instead of typing your password. Your password still works.</p></div></div>';
      else html += list.map(function (p) {
        return '<div class="pk-row"><div><p class="pk-name">' + _esc(p.deviceName) + '</p><p class="pk-sub">For ' + _esc(p.domain) + '<br>Added ' + _date(p.createdAt) +
          (p.lastUsedAt ? ' · last used ' + _date(p.lastUsedAt) : '') + (p.backedUp ? ' · synced' : '') + '</p></div>' +
          '<button type="button" class="pk-link" data-pk="remove" data-id="' + _esc(p.id) + '" data-name="' + _esc(p.deviceName) + '">Remove</button></div>';
      }).join('');
      html += supported()
        ? '<button type="button" class="pk-add" data-pk="add">' + icon() + '<span>' + (list && list.some(function (p) { return p.domain === location.hostname; }) ? 'Add another passkey' : unlock().setup) + '</span></button>'
        : '<div class="pk-row" style="border-top:1px solid var(--border);"><p class="pk-sub" style="margin:0;">This browser does not support passkeys. Keep using your password.</p></div>';
      host.innerHTML = html + '</div>';
    }
    async function load() {
      draw(null);
      try {
        var r = await _api('list', {}, true);
        if (window.fbAuth.currentUser && window.fbAuth.currentUser.uid === uid) draw(r.passkeys);
      } catch (e) { draw(null, e.message); }
    }
    host.onclick = function (e) {
      var el = e.target.closest('[data-pk]');
      if (!el) return;
      var act = el.getAttribute('data-pk');
      if (act === 'retry') load();
      if (act === 'add') _addFlow(load);
      if (act === 'remove') _removeFlow(el.getAttribute('data-id'), el.getAttribute('data-name'), load);
    };
    await load();
  }

  /* ── modal ── (one step box, which may sit on top of the manager box) */
  function _close(m) {
    if (m) m.remove();
    if (!document.querySelector('.pk-overlay')) document.removeEventListener('keydown', _onKey, true);
  }
  function _closeModal() { _close(document.getElementById(MODAL_ID)); }
  // Capture phase, so Escape closes only the top passkey box and not the Settings sheet under it.
  function _onKey(e) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    var all = document.querySelectorAll('.pk-overlay');
    _close(all[all.length - 1]);
  }

  function _modal(inner, id) {
    id = id || MODAL_ID;
    _styles();
    _close(document.getElementById(id));
    var m = document.createElement('div');
    m.id = id;
    m.className = 'pk-overlay';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', 'Passkey');
    m.innerHTML = '<div class="pk-box">' + inner + '</div>';
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) _close(m); });
    document.body.appendChild(m);
    document.addEventListener('keydown', _onKey, true);
    return m;
  }
  function _buttons(label, cls) {
    return '<p class="pk-err" role="alert" hidden></p><div class="pk-actions">' +
      '<button type="button" class="btn bg-gray-500 btn-lg" data-close>Cancel</button>' +
      '<button type="button" class="btn btn-lg ' + (cls || '') + '" data-go>' + label + '</button></div>';
  }
  function _fail(m, msg) {
    var p = m.querySelector('.pk-err');
    if (p) { p.textContent = msg; p.hidden = !msg; }
  }

  // Resolves true once the person has signed in recently enough (asks for the password if not).
  async function _confirmIdentity() {
    var user = window.fbAuth.currentUser;
    var result = await user.getIdTokenResult();
    if (Date.now() / 1000 - Date.parse(result.authTime) / 1000 < RECENT_SECS) return true;
    return new Promise(function (resolve) {
      var m = _modal('<h2 class="pk-title">Confirm it is you</h2><p class="pk-text">Enter your Vertex password to continue.</p>' +
        '<input type="password" id="pkPass" autocomplete="current-password" placeholder="Password" aria-label="Password" />' + _buttons('Confirm'));
      var input = m.querySelector('#pkPass'), go = m.querySelector('[data-go]');
      var watch = new MutationObserver(function () { if (!m.isConnected) { watch.disconnect(); resolve(false); } });
      watch.observe(document.body, { childList: true });
      async function submit() {
        if (!input.value) return _fail(m, 'Please enter your password.');
        _fail(m, '');
        UI.setLoading(go, true);
        try {
          await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, input.value));
          await user.getIdToken(true);
          watch.disconnect(); resolve(true); _closeModal();
        } catch (e) {
          UI.setLoading(go, false);
          _fail(m, Auth.describeError(e, 'login-email'));
        }
      }
      go.addEventListener('click', submit);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      input.focus();
    });
  }

  async function _addFlow(refresh) {
    try {
      if (!(await _confirmIdentity())) return;
      var shared = window.RememberLogin && RememberLogin.list().some(function (a) { return a.uid !== window.fbAuth.currentUser.uid; });
      var m = _modal('<h2 class="pk-title">' + unlock().setup + '</h2>' +
        '<p class="pk-text">Your device will ask for ' + unlock().asks + '. Vertex never receives it.<br><br>' +
        (shared ? '<b style="color:var(--danger)">Someone else has signed in on this device.</b> If they can unlock it, do not set this up here.<br><br>' : '') +
        '<b>Only do this on your own device.</b> Anyone who can unlock it will be able to sign in to your account.</p>' + _buttons('Continue'));
      var go = m.querySelector('[data-go]');
      // Fetched before the tap, so the tap can open the device prompt at once (iPhones require that).
      var start = null;
      async function prepare() {
        UI.setLoading(go, true);
        try { start = await _api('register/start', {}, true); }
        catch (e) { _fail(m, e.message); }
        UI.setLoading(go, false);
      }
      go.addEventListener('click', async function () {
        _fail(m, '');
        if (!start) { await prepare(); return; }
        var used = start;
        UI.setLoading(go, true);
        var response;
        try {
          response = await SimpleWebAuthnBrowser.startRegistration({ optionsJSON: used.options });
        } catch (e) {
          UI.setLoading(go, false);
          return _fail(m, _deviceError(e) || 'The prompt was closed. Tap Continue to try again.');
        }
        try {
          start = null;
          await _api('register/finish', { challengeId: used.challengeId, response: response, deviceName: _deviceName() }, true);
          var done = _modal('<h2 class="pk-title">Passkey sign-in is on</h2><p class="pk-text">Next time, enter your email or registration number on the sign-in page and tap “' + unlock().button + '”.</p>' +
            '<div class="pk-actions"><button type="button" class="btn btn-lg" data-close>Done</button></div>');
          done.querySelector('[data-close]').focus();
          refresh();
        } catch (e) {
          UI.setLoading(go, false);
          _fail(m, e.message);
          prepare();   // the old challenge is used up
        }
      });
      await prepare();
    } catch (e) {
      console.error('[passkey] setup failed:', e);
      _toast(e.message, 'error');
    }
  }

  async function _removeFlow(id, name, refresh) {
    try {
      if (!(await _confirmIdentity())) return;
      var m = _modal('<h2 class="pk-title">Remove this passkey?</h2><p class="pk-text">“' + _esc(name) + '” will no longer sign in to Vertex. You can also delete it from your device’s password manager.</p>' + _buttons('Remove', 'bg-red-600'));
      var go = m.querySelector('[data-go]');
      go.addEventListener('click', async function () {
        UI.setLoading(go, true);
        try {
          await _api('remove', { id: id }, true);
          _closeModal(); _toast('Passkey removed.', 'success'); refresh();
        } catch (e) { UI.setLoading(go, false); _fail(m, e.message); }
      });
    } catch (e) {
      console.error('[passkey] remove failed:', e);
      _toast(e.message, 'error');
    }
  }

  // Stand-alone box holding the list (used by the teacher dashboard).
  function openManager() {
    var m = _modal('<h2 class="pk-title">' + unlock().name + '</h2><p class="pk-text">Sign in without typing your password.</p>' +
      '<div data-host></div><div class="pk-actions" style="margin-top:1rem;"><button type="button" class="btn bg-gray-500 btn-lg" data-close>Close</button></div>', MODAL_ID + 'List');
    mount(m.querySelector('[data-host]'));
  }

  window.Passkeys = { afterSignIn: afterSignIn, supported: supported, unlockName: function () { return unlock().name; }, loginButtonHtml: loginButtonHtml, signIn: signIn, mount: mount, openManager: openManager };
})();
