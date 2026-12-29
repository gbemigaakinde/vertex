/* ============================================================
   js/remember-login.js — prefill the sign-in box, safely on
   shared devices. Stored on this device only: first name and the
   email / registration number. Never a password or token.
     • one remembered person  → filled in for them
     • two or more            → "Who is signing in?", nothing filled
     • a new person here      → "Remember me" starts unticked
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'vtx_remembered_v1';
  var MAX = 4;
  var MAX_AGE = 60 * 24 * 3600 * 1000;   // unused for 60 days → forgotten
  var _pending = null;                    // sign-in in progress (memory only)
  var _touched = false;                   // the person set the tick box themselves

  function list() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(a)) return [];
      return a.filter(function (r) {
        return r && typeof r.uid === 'string' && typeof r.id === 'string' && r.id &&
          (r.mode === 'email' || r.mode === 'admno') && Date.now() - r.at < MAX_AGE;
      }).sort(function (x, y) { return y.at - x.at; }).slice(0, MAX);
    } catch (e) { return []; }
  }
  function save(a) {
    try { if (a.length) localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); else localStorage.removeItem(KEY); }
    catch (e) {}   // private mode or full storage: just don't remember
  }

  // Called when a sign-in starts. `email` is the account it should open.
  function prepare(mode, id, email) {
    var box = document.getElementById('loginRemember');
    _pending = { mode: mode, id: String(id), email: String(email).toLowerCase(), keep: !box || box.checked, chose: _touched };
  }
  // Called by app.js once the account really opened.
  function commit(user, name) {
    var p = _pending; _pending = null;
    if (!p || !user || String(user.email || '').toLowerCase() !== p.email) return;
    var all = list();
    var rest = all.filter(function (r) { return r.uid !== user.uid; });
    // Only an untick made by the person forgets them; our automatic default never does.
    if (p.keep || (!p.chose && rest.length < all.length)) rest.unshift({ uid: user.uid, mode: p.mode, id: p.id, name: String(name || '').trim().slice(0, 30), at: Date.now() });
    save(rest);
  }

  function mask(r) {
    if (r.mode === 'email') {
      var at = r.id.indexOf('@');
      return r.id.slice(0, Math.min(2, at)) + '•••' + r.id.slice(at);
    }
    return r.id.length > 6 ? r.id.slice(0, 3) + '•••' + r.id.slice(-3) : r.id;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(id) { return document.getElementById(id); }
  function field(mode) { return $(mode === 'admno' ? 'loginAdmno' : 'loginEmail'); }

  function setTick(on) { var b = $('loginRemember'); if (b && !_touched) b.checked = on; }

  // Highlights the person whose details are in the box, and sets the tick box to match.
  function sync() {
    var host = $('loginRemembered');
    if (!host) return;
    var mode = $('loginAdmnoFields').style.display === 'none' ? 'email' : 'admno';
    var typed = field(mode).value.trim().toLowerCase();
    var all = list(), hit = null;
    all.forEach(function (r) { if (r.mode === mode && r.id.toLowerCase() === typed) hit = r; });
    host.querySelectorAll('.vtx-who-pick').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!hit && b.dataset.uid === hit.uid));
    });
    // Someone new on a device that remembers another person is probably borrowing it.
    setTick(!!hit || !all.length);
  }

  function clearInputs() {
    ['loginEmail', 'loginAdmno', 'loginPass'].forEach(function (id) { var i = $(id); if (i) i.value = ''; });
  }
  function choose(r) {
    clearInputs();
    _touched = false;
    Auth._setLoginMode(r.mode);
    field(r.mode).value = r.id;
    sync();
    // Only on computers: on a phone this would push the keyboard over the sign-in buttons.
    if (window.matchMedia && matchMedia('(pointer: fine)').matches) $('loginPass').focus();
  }

  function draw() {
    var host = $('loginRemembered');
    if (!host) return;
    var all = list();
    host.textContent = '';
    host.hidden = !all.length;
    if (!all.length) return;
    host.appendChild(el('p', 'vtx-who-title', all.length > 1 ? 'Who is signing in?' : 'Welcome back'));
    all.forEach(function (r) {
      var row = el('div', 'vtx-who-row');
      var pick = el('button', 'vtx-who-pick');
      pick.type = 'button';
      pick.dataset.uid = r.uid;
      var face = el('span', 'vtx-who-initial', (r.name || r.id).charAt(0).toUpperCase());
      face.setAttribute('aria-hidden', 'true');
      var text = el('span', 'vtx-who-text');
      text.appendChild(el('strong', '', r.name || 'Saved account'));
      text.appendChild(el('small', '', mask(r)));
      pick.appendChild(face); pick.appendChild(text);
      pick.onclick = function () { choose(r); };
      var drop = el('button', 'vtx-who-remove', 'Remove');
      drop.type = 'button';
      drop.setAttribute('aria-label', 'Remove ' + (r.name || mask(r)) + ' from this device');
      drop.onclick = function () {
        save(list().filter(function (x) { return x.uid !== r.uid; }));
        if (field(r.mode).value.trim().toLowerCase() === r.id.toLowerCase()) clearInputs();
        draw(); sync();
      };
      row.appendChild(pick); row.appendChild(drop);
      host.appendChild(row);
    });
    var other = el('button', 'cbt-text-link vtx-who-other', 'Someone else? Sign in here');
    other.type = 'button';
    other.onclick = function () {
      clearInputs();
      _touched = false;
      sync();
      field($('loginAdmnoFields').style.display === 'none' ? 'email' : 'admno').focus();
    };
    host.appendChild(other);
  }

  function mount(opts) {
    _touched = false;
    draw();
    ['loginEmail', 'loginAdmno'].forEach(function (id) { $(id).addEventListener('input', sync); });
    ['loginTabEmail', 'loginTabAdmno'].forEach(function (id) { $(id).addEventListener('click', sync); });
    $('loginRemember').addEventListener('change', function () { _touched = true; });
    var all = list();
    if (opts && opts.prefill && all.length) {
      if (all.length === 1) { Auth._setLoginMode(all[0].mode); field(all[0].mode).value = all[0].id; }
      else Auth._setLoginMode(all[0].mode);   // right tab, nothing filled
    }
    sync();
  }

  window.RememberLogin = { mount: mount, prepare: prepare, commit: commit, list: list };
})();
