/* ============================================================
   js/app.js — Application entry point
   ============================================================ */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    _registerGlobalErrorHandlers();
    // Firebase (or a core script) did not load: never continue into a blank page.
    if (!window.fbAuth || !window.fbDb || !window.UI || !window.AppState) {
      console.error('[app] Core scripts missing, cannot start.');
      if (window.VtxBoot) window.VtxBoot.recover('core scripts missing');
      return;
    }
    if (window.VtxLoader) window.VtxLoader.progress(10, 'Connecting…');
    _startAuthListener();
    window._appReady = true;
  });

  // ── Auth session state ───────────────────────────────────────
  let _authResolved = false;
  let _loggingOut   = false;

  function _startAuthListener() {
    if (window.VtxLoader) window.VtxLoader.progress(30, 'Checking session…');

    window.fbAuth.onAuthStateChanged(async function (firebaseUser) {
      if (_authResolved) return;
      if (_loggingOut)   return;

      _authResolved = true;

      if (firebaseUser) {
        if (window._registrationInProgress) return;
        await _onLogin(firebaseUser);
      } else {
        await _onLogout();
      }
    });
  }

  // ── Weak-connection helpers ──────────────────────────────────
  function _withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(Object.assign(new Error('timeout'), { code: 'deadline-exceeded' })); }, ms);
      Promise.resolve(promise).then(function (v) { clearTimeout(t); resolve(v); },
                                    function (e) { clearTimeout(t); reject(e); });
    });
  }

  // True when the failure is about the connection (not about the account), so the student must NOT be signed out.
  function _isNetworkError(err) {
    var code = (err && err.code) ? String(err.code).toLowerCase() : '';
    var msg  = (err && err.message) ? String(err.message) : '';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    if (['unavailable', 'deadline-exceeded', 'cancelled', 'aborted', 'resource-exhausted',
         'auth/network-request-failed', 'auth/timeout'].indexOf(code) !== -1) return true;
    return !code && /network|offline|timed? ?out|failed to fetch|load failed/i.test(msg);
  }

  var _profileLoading = false;

  // Opens the student's screen from a saved sign-in. Only one attempt runs at a time.
  async function _onLogin(firebaseUser) {
    if (_profileLoading) return;
    _profileLoading = true;
    var slowTimer = setTimeout(function () {
      if (window.VtxLoader) window.VtxLoader.progress(55, 'Slow connection, still loading…');
    }, 8000);
    try { await _onLoginInner(firebaseUser); }
    finally { clearTimeout(slowTimer); _profileLoading = false; }
  }

  // Shown when the profile could not be loaded because of the connection. The student stays signed in.
  function _showProfileRetry() {
    if (window.VtxLoader) window.VtxLoader.done();
    UI.mount(
      '<div id="vtxProfileRetry" class="max-w-md mx-auto text-center" style="padding:3rem 1rem;">' +
      '<h2 class="font-bold" style="font-size:1.125rem;margin-bottom:.5rem;">Weak connection</h2>' +
      '<p style="font-size:.875rem;margin-bottom:1rem;">You are still signed in. We could not reach the school server yet. We will keep trying, or tap below to try now.</p>' +
      '<button class="btn" onclick="App.retryLogin()">Try again</button> ' +
      '<button class="btn bg-gray-500" onclick="App.logout()">Use a different account</button></div>'
    );
    var again = function () {
      window.removeEventListener('online', again);
      if (document.getElementById('vtxProfileRetry')) retryLogin();
    };
    window.addEventListener('online', again);
    setTimeout(function () {
      window.removeEventListener('online', again);
      if (document.getElementById('vtxProfileRetry')) retryLogin();
    }, 8000);
  }

  function retryLogin() {
    var u = window.fbAuth && window.fbAuth.currentUser;
    if (!u || _loggingOut) return;
    if (window.VtxLoader) window.VtxLoader.progress(50, 'Loading your profile…');
    _onLogin(u);
  }

  // A sign-up that was cut short by a weak connection: the account exists but the approval request never arrived.
  async function _tryCompleteRegistration(user) {
    var rec = null;
    try { rec = JSON.parse(localStorage.getItem('vtx_pending_reg') || 'null'); } catch (e) {}
    if (!rec || !user.email || String(rec.email).toLowerCase() !== String(user.email).toLowerCase()) return false;
    await _withTimeout(ActivityLog.submitForApproval(user.uid, user.email, rec.name, rec.cls, rec.school), 20000);
    try { localStorage.removeItem('vtx_pending_reg'); } catch (e) {}
    if (window.VtxLoader) window.VtxLoader.done();
    ActivityLog.renderWaitingRoom(user.uid, rec.name);
    return true;
  }

  async function _onLoginInner(firebaseUser) {
    var uid = firebaseUser.uid;
    AppState.cancelAllListeners();
    AppState.userId = uid;

    if (window.VtxLoader) window.VtxLoader.progress(50, 'Loading your profile…');

    // Start loading the question bank from the backend now; it runs alongside the profile
    // load and is awaited before the first screen that needs questions. load() never
    // rejects — on any failure the question bank simply stays empty.
    var _qbReady = window.QuestionLoader ? window.QuestionLoader.load() : Promise.resolve();

    // ── Teacher path ──
    if (uid === AppConfig.TEACHER_UID) {
      AppState.isTeacher = true;
      if (window.VtxLoader) window.VtxLoader.progress(90, 'Opening dashboard…');

      await _qbReady;
      Teacher.renderTeacherDashboard();
      if (window.RememberLogin) RememberLogin.commit(firebaseUser, 'Master Timothy');
      if (window.Passkeys) Passkeys.afterSignIn(firebaseUser);
      if (window.VtxSound) {
        try { VtxSound.welcome(); } catch (e) {}
      }

      AppState.chatUnread = 0;
      var teacherNotifUnsub = window.fbDb
        .collection('chatNotifications')
        .doc(uid)
        .onSnapshot(function (notifSnap) {
          var count = (notifSnap.exists && notifSnap.data().unread) || 0;
          AppState.chatUnread = count;
          if (window.Chat && Chat._updateChatBadge) Chat._updateChatBadge(count);
        }, function (err) {
          console.warn('[app] teacher chatNotifications listener error:', err);
        });
      AppState.registerListener('chatNotifications', teacherNotifUnsub);

      if (window.DM && typeof DM.initTeacherDMListener === 'function') {
        DM.initTeacherDMListener();
      }
      if (window.MsgNotif) {
        MsgNotif.initForTeacher();
      }

      // Re-register the teacher's phone for message alerts (only if already allowed)
      if (window.Notifications && typeof window.Notifications.init === 'function') {
        Notifications.init(uid).catch(function (e) {
          console.warn('[app] teacher Notifications.init error (non-fatal):', e);
        });
      }

      // Start approval badge listener for teacher
      if (window.ActivityLog && typeof ActivityLog.initTeacherApprovalListener === 'function') {
        ActivityLog.initTeacherApprovalListener();
      }

      if (window.VtxLoader) window.VtxLoader.done();
      return;
    }

    // ── Student path ──
    AppState.isTeacher = false;
    try {
      // ── APPROVAL GATE CHECK ──
      // Before fetching from students collection, check if this uid is pending or declined.
      const approvalStatus = await _withTimeout(ActivityLog.checkApprovalStatus(uid, true), 15000);

      if (approvalStatus === 'pending') {
        // Student is still awaiting approval — show waiting room
        if (window.VtxLoader) window.VtxLoader.done();
        const pendingData = await ActivityLog.getPendingStudentData(uid);
        const studentName = (pendingData && pendingData.name) ? pendingData.name : '';
        ActivityLog.renderWaitingRoom(uid, studentName);
        return;
      }

      if (approvalStatus === 'declined') {
        // Student was declined — show declined state and sign out
        if (window.VtxLoader) window.VtxLoader.done();
        const declinedData = await ActivityLog.getDeclinedStudentData(uid);
        const reason = (declinedData && declinedData.reason) ? declinedData.reason : '';
        // Sign out in background, show declined overlay
        window.fbAuth.signOut().catch(function () {});
        ActivityLog._showDeclinedOverlay(reason);
        return;
      }

      // ── Normal approved student path ──
      const snap = await _withTimeout(window.fbDb.collection('students').doc(uid).get(), 15000);

      if (!snap.exists) {
        if (await _tryCompleteRegistration(firebaseUser)) return;
        if (window.VtxLoader) window.VtxLoader.done();
        UI.toast('Profile not found. Please register again.', 'error', 0);
        if (window.DM && typeof DM.cancelListeners === 'function') {
          await DM.cancelListeners();
        }
        await _teardownAndSignOut();
        return;
      }

      AppState.studentData = snap.data();
      if (window.RememberLogin) RememberLogin.commit(firebaseUser, String(AppState.studentData.name || '').trim().split(/\s+/)[0]);
      if (window.Passkeys) Passkeys.afterSignIn(firebaseUser);
      AppState.chatUnread  = 0;

      // ── Keep this student's own record live ──
      // If the teacher renames the student or changes their class, the app
      // picks it up straight away (instead of at next login). If the teacher
      // deletes the student, this session is closed so it cannot recreate them.
      var _ownProfileFirst = true;
      var ownProfileUnsub = window.fbDb.collection('students').doc(uid).onSnapshot(async function (ownSnap) {
        if (!ownSnap.exists) {
          if (ownSnap.metadata && ownSnap.metadata.fromCache) return; // offline, not a real deletion
          if (window.VtxLoader) window.VtxLoader.done();
          UI.toast('Your account has been removed. Please contact your teacher.', 'error', 0);
          if (window.DM && typeof DM.cancelListeners === 'function') {
            try { await DM.cancelListeners(); } catch (e) {}
          }
          await _teardownAndSignOut();
          return;
        }
        var fresh = ownSnap.data() || {};
        var before = AppState.studentData || {};
        var detailsChanged = !_ownProfileFirst &&
          (before.name !== fresh.name || before.class !== fresh.class || before.school !== fresh.school);
        AppState.studentData = Object.assign(before, fresh);
        _ownProfileFirst = false;
        if (detailsChanged) {
          UI.toast('Your details were updated by your teacher.', 'info', 4000);
        }
      }, function (err) {
        console.warn('[app] own profile listener error:', err);
      });
      AppState.registerListener('ownProfile', ownProfileUnsub);

      // ── ACTIVITY LOG: login ──
      if (window.ActivityLog) {
        var _sd = AppState.studentData;
        ActivityLog.track(
          'login',
          (_sd.name || 'A student') + ' logged in',
          { deviceInfo: navigator.userAgent.slice(0, 120) }
        );
      }

      if (window.VtxLoader) window.VtxLoader.progress(70, 'Loading your tasks…');

      var notifUnsub = window.fbDb
        .collection('chatNotifications')
        .doc(uid)
        .onSnapshot(function (notifSnap) {
          var count = (notifSnap.exists && notifSnap.data().unread) || 0;
          AppState.chatUnread = count;
          if (window.Chat && Chat._updateChatBadge) Chat._updateChatBadge(count);
        }, function (err) {
          console.warn('[app] chatNotifications listener error:', err);
        });
      AppState.registerListener('chatNotifications', notifUnsub);

      if (window.Notifications && typeof window.Notifications.init === 'function') {
        Notifications.init(uid).catch(function (e) {
          console.warn('[app] Notifications.init error (non-fatal):', e);
        });
      }

      await Tasks.listenForStudentUpdates();

      if (window.DM && typeof DM.initStudentDMListener === 'function') {
        DM.initStudentDMListener(uid);
      }
      if (window.MsgNotif) {
        MsgNotif.initForStudent(uid);
      }

      if (window.Game && typeof Game._startChallengeListener === 'function') {
        Game._startChallengeListener();
      }

      if (window.GroupChat && typeof GroupChat.initStudentGroupListener === 'function') {
        GroupChat.initStudentGroupListener(uid);
      }

      if (window.GroupChat && typeof GroupChat.initPresence === 'function') {
        GroupChat.initPresence(uid);
      }

      if (window.VtxLoader) window.VtxLoader.progress(90, 'Almost ready…');
      if (window.VtxSound) {
        try { VtxSound.welcome(); } catch (e) {}
      }
      await _qbReady;
      await Exam.loadOrStart();
      // ── Start session reminders ──
      if (window.SessionReminders) {
        SessionReminders.start();
      }
      if (window.VtxLoader) window.VtxLoader.done();

    } catch (err) {
      console.error('[app] Profile load error:', err);
      if (_isNetworkError(err)) {
        // Weak or lost connection is not a reason to sign the student out.
        AppState.cancelAllListeners();
        _showProfileRetry();
        return;
      }
      if (window.VtxLoader) window.VtxLoader.done();
      UI.toast(
        (window.Auth && typeof Auth.describeError === 'function')
          ? Auth.describeError(err, 'profile')
          : 'Your profile could not be opened. Please close the app and open it again, and tell Master Timothy if it keeps happening.',
        'error', 0
      );
      if (window.DM && typeof DM.cancelListeners === 'function') {
        await DM.cancelListeners();
      }
      await _teardownAndSignOut();
    }
  }

  // ── Shared teardown ──────────────────────────────────────────
  async function _teardownAndSignOut() {
    _loggingOut = true;
    Tasks.cancelListeners();
    AppState.cancelAllListeners();
    if (window.Game && typeof Game._stopChallengeListener === 'function') {
      Game._stopChallengeListener();
    }
    if (window.Teacher && typeof Teacher.cancelListeners === 'function') {
      Teacher.cancelListeners();
    }
    AppState.reset();
    try {
      await window.fbAuth.signOut();
    } catch (e) {
      console.warn('[app] signOut error:', e);
    }
    setTimeout(function () {
      _authResolved = false;
      _loggingOut   = false;
    }, 500);
  }

  // ── Public logout ────────────────────────────────────────────
  async function logout() {
    if (_loggingOut) return;
    _loggingOut = true;

    window._registrationInProgress = false;

    // ── ACTIVITY LOG: logout — must be BEFORE AppState.reset() ──
    if (window.ActivityLog && AppState.userId && AppState.studentData) {
      var _logUid    = AppState.userId;
      var _logName   = (AppState.studentData || {}).name   || 'Unknown';
      var _logClass  = (AppState.studentData || {}).class  || '';
      var _logSchool = (AppState.studentData || {}).school || '';
      ActivityLog.trackLogout(_logUid, _logName, _logClass, _logSchool);
    }

    if (window.MsgNotif) {
      MsgNotif.cancel();
    }

    if (window.DM && typeof DM.cancelListeners === 'function') {
      await DM.cancelListeners().catch(e =>
        console.warn('[app] DM.cancelListeners error on logout:', e)
      );
    }

    // Cancel approval gate listener (teacher only — no-op for students)
    if (window.ActivityLog && typeof ActivityLog.cancelTeacherApprovalListener === 'function') {
      ActivityLog.cancelTeacherApprovalListener();
    }

    // Cancel waiting room listener if student was in waiting room
    if (window.ActivityLog && typeof ActivityLog._cancelWaitingRoomListener === 'function') {
      ActivityLog._cancelWaitingRoomListener();
    }

    Tasks.cancelListeners();
    AppState.cancelAllListeners();
    if (window.Game && typeof Game._stopChallengeListener === 'function') {
      Game._stopChallengeListener();
    }
    if (window.Teacher && typeof Teacher.cancelListeners === 'function') {
      Teacher.cancelListeners();
    }
    if (window.GroupChat && typeof GroupChat.cancelListeners === 'function') {
      GroupChat.cancelListeners();
    }
    if (window.SpeechEngine) SpeechEngine.cancel();

    AppState.reset();
    if (window.SessionReminders) {
      SessionReminders.stop();
    }

    try {
      await window.fbAuth.signOut();
    } catch (e) {
      console.warn('[app] signOut error (non-fatal):', e);
    }

    if (window.VtxLoader) window.VtxLoader.done();

    if (window.Landing && typeof Landing.render === 'function') {
      Landing.render();
    } else {
      Auth.renderLogin();
    }

    setTimeout(function () {
      _authResolved = false;
      _loggingOut   = false;
    }, 500);
  }

  // ── Internal logout (cold start, no user signed in) ─────────
  async function _onLogout() {
    _loggingOut = true;

    window._registrationInProgress = false;

    if (window.MsgNotif) MsgNotif.cancel();

    if (window.DM && typeof DM.cancelListeners === 'function') {
      await DM.cancelListeners().catch(e =>
        console.warn('[app] DM.cancelListeners error on logout:', e)
      );
    }

    Tasks.cancelListeners();
    AppState.reset();
    if (window.SessionReminders) {
      SessionReminders.stop();
    }

    if (window.Game && typeof Game._stopChallengeListener === 'function') {
      Game._stopChallengeListener();
    }
    if (window.Teacher && typeof Teacher.cancelListeners === 'function') {
      Teacher.cancelListeners();
    }
    if (window.GroupChat && typeof GroupChat.cancelListeners === 'function') {
      GroupChat.cancelListeners();
    }
    if (window.SpeechEngine) SpeechEngine.cancel();

    if (window.VtxLoader) window.VtxLoader.done();

    if (window.Landing && typeof Landing.render === 'function') {
      Landing.render();
    } else {
      Auth.renderLogin();
    }

    setTimeout(function () {
      _authResolved = false;
      _loggingOut   = false;
    }, 500);
  }

  function _registerGlobalErrorHandlers() {
    window.addEventListener('unhandledrejection', function (event) {
      console.error('[app] Unhandled promise rejection:', event.reason);
    });
  }

  // ── Public API ────────────────────────────────────────────────
  window.App = { logout: logout, retryLogin: retryLogin };

}());
