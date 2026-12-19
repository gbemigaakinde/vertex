/* js/migrate-utme.js
   ONE-TIME tool: renames the class "TUTORIAL" to "UTME" in Firestore.
   It adds a small "Migrate TUTORIAL to UTME" button, shown only to the signed-in teacher.
   When the migration has finished and you have checked the app, delete this file and
   delete its <script> line in index.html. Nothing else depends on it. */
/* One-time migration: class "TUTORIAL" -> "UTME".
   Run in the browser console on the live site, signed in as the teacher/admin.
     await migrateTutorialToUtme()                 // dry run: only counts, changes nothing
     await migrateTutorialToUtme({ dryRun: false }) // real run
     await migrateTutorialToUtme({ dryRun: false, history: true }) // also relabel old results / logs
   Safe to run again: records already on UTME are skipped. */
window.migrateTutorialToUtme = async function (opts) {
  opts = opts || {};
  var dry = opts.dryRun !== false, history = opts.history === true;
  var db = window.fbDb;
  if (!db) throw new Error('Open the app and sign in as the teacher first (fbDb not found).');

  var NEW = 'UTME', NEW_KEY = 'utme';
  var key = function (s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); };
  var isOld = function (s) { return key(s) === 'tutorial'; };
  var swap = function (s) { return isOld(s) ? NEW : s; };
  var swapKey = function (s) { return isOld(s) ? NEW_KEY : s; };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var report = {}, problems = [];

  async function all(col) { var out = []; (await db.collection(col).get()).forEach(function (d) { out.push({ id: d.id, data: d.data() || {} }); }); return out; }

  // small writes are grouped (400 per commit); nothing is written in a dry run
  var batch = null, pending = 0;
  async function queue(fn) {
    if (!batch) batch = db.batch();
    fn(batch); pending++;
    if (pending >= 400) await flush();
  }
  async function flush() { if (batch && pending && !dry) await batch.commit(); batch = null; pending = 0; }
  async function step(name, fn) {
    try { report[name] = await fn(); await flush(); }
    catch (e) { report[name] = 'FAILED'; problems.push(name + ': ' + (e && e.message || e)); batch = null; pending = 0; }
  }

  // task ids that carry the class name: class_tutorial, weekly_class_tutorial (optionally followed by @rev)
  function mapLayerId(id) {
    var s = String(id), at = s.indexOf('@'), base = at < 0 ? s : s.slice(0, at), rest = at < 0 ? '' : s.slice(at);
    return (base === 'class_tutorial' || base === 'weekly_class_tutorial') ? base.replace('tutorial', NEW_KEY) + rest : s;
  }

  /* 1. students (class + the task-completion history that is keyed by the class task id) */
  await step('students', async function () {
    var n = 0;
    for (var d of await all('students')) {
      var up = {};
      if (isOld(d.data.class)) up.class = NEW;
      var docs = d.data.coachingCompletedDocs;
      if (docs && typeof docs === 'object') {
        var next = {}, changed = false;
        Object.keys(docs).forEach(function (date) {
          var v = docs[date];
          next[date] = Array.isArray(v) ? v.map(mapLayerId) : v;
          if (!same(next[date], v)) changed = true;
        });
        if (changed) up.coachingCompletedDocs = next;
      }
      if (Object.keys(up).length) { n++; await queue(function (b) { b.update(db.collection('students').doc(d.id), up); }); }
    }
    return n;
  });

  /* 2. signup queues */
  for (var col of ['pendingStudents', 'declinedStudents']) {
    await step(col, async function () {
      var n = 0;
      for (var d of await all(col)) if (isOld(d.data.class)) { n++; await queue(function (b) { b.update(db.collection(col).doc(d.id), { class: NEW }); }); }
      return n;
    });
  }

  /* 3. study room lessons and their per-class index */
  await step('lessons', async function () {
    var n = 0;
    for (var d of await all('lessons')) if (isOld(d.data.class)) { n++; await queue(function (b) { b.update(db.collection('lessons').doc(d.id), { class: NEW }); }); }
    return n;
  });
  await step('studyroom_settings (index)', async function () {
    var n = 0;
    for (var d of await all('studyroom_settings')) {
      if (String(d.id).indexOf('index_') !== 0 || !isOld(d.data.class)) continue;
      n++;
      var target = db.collection('studyroom_settings').doc('index_' + NEW);
      if (!dry) await target.set(Object.assign({}, d.data, { class: NEW }));
      if (!dry) await db.collection('studyroom_settings').doc(d.id).delete();
    }
    return n;
  });

  /* 4. question bank: documents are named <class>__<subject>__<period>, so each one is copied to the new name */
  await step('questionBank', async function () {
    var moved = 0, ap = null;
    for (var d of await all('questionBank')) {
      if (d.id === '_activePeriod') { ap = d; continue; }
      if (String(d.id).charAt(0) === '_') continue;
      var byId = d.id.indexOf('tutorial__') === 0, byField = isOld(d.data.classKey);
      if (!byId && !byField) continue;
      var newId = byId ? NEW_KEY + d.id.slice('tutorial'.length) : d.id, copy = Object.assign({}, d.data, { classKey: NEW_KEY });
      if (newId !== d.id) {
        var exists = (await db.collection('questionBank').doc(newId).get()).exists;
        if (exists) { problems.push('questionBank: ' + newId + ' already exists, left ' + d.id + ' untouched'); continue; }
        if (!dry) { await db.collection('questionBank').doc(newId).set(copy); await db.collection('questionBank').doc(d.id).delete(); }
      } else if (!dry) { await db.collection('questionBank').doc(d.id).update({ classKey: NEW_KEY }); }
      moved++;
    }
    if (ap) {   // per-class settings kept inside _activePeriod
      var up = {}, cc = ap.data.crossClass, fs = ap.data.freeSelect;
      if (cc && typeof cc === 'object') {
        var ncc = {}; Object.keys(cc).forEach(function (k) { ncc[swapKey(k)] = Array.isArray(cc[k]) ? cc[k].map(function (v) { return isOld(v) ? NEW_KEY : v; }) : cc[k]; });
        if (!same(ncc, cc)) up.crossClass = ncc;
      }
      if (fs && typeof fs === 'object' && fs.classes && typeof fs.classes === 'object') {
        var ncl = {}; Object.keys(fs.classes).forEach(function (k) { ncl[swapKey(k)] = fs.classes[k]; });
        if (!same(ncl, fs.classes)) up.freeSelect = Object.assign({}, fs, { classes: ncl });
      }
      if (Object.keys(up).length) { moved++; if (!dry) await db.collection('questionBank').doc('_activePeriod').update(up); }
    }
    return moved;
  });

  /* 5. coaching tasks: the class task documents are renamed, and any task that takes questions from the class is repointed */
  await step('coachingTasks', async function () {
    var n = 0;
    for (var d of await all('coachingTasks')) {
      var up = {};
      if (isOld(d.data.examClass)) up.examClass = NEW_KEY;
      if (isOld(d.data.className)) up.className = NEW;
      if (d.id === 'class_tutorial' || d.id === 'weekly_class_tutorial') {
        var newId = d.id.replace('tutorial', NEW_KEY);
        if ((await db.collection('coachingTasks').doc(newId).get()).exists) { problems.push('coachingTasks: ' + newId + ' already exists, left ' + d.id + ' untouched'); continue; }
        n++;
        if (!dry) { await db.collection('coachingTasks').doc(newId).set(Object.assign({}, d.data, up)); await db.collection('coachingTasks').doc(d.id).delete(); }
      } else if (Object.keys(up).length) {
        n++; await queue(function (b) { b.update(db.collection('coachingTasks').doc(d.id), up); });
      }
    }
    return n;
  });

  /* 6. weekly timetable (document id is the class key) */
  await step('weeklyTimetable', async function () {
    var snap = await db.collection('weeklyTimetable').doc('tutorial').get();
    if (!snap.exists) return 0;
    if ((await db.collection('weeklyTimetable').doc(NEW_KEY).get()).exists) { problems.push('weeklyTimetable: utme already exists, left tutorial untouched'); return 0; }
    if (!dry) { await db.collection('weeklyTimetable').doc(NEW_KEY).set(snap.data()); await db.collection('weeklyTimetable').doc('tutorial').delete(); }
    return 1;
  });

  /* 7. who may see exam history */
  await step('appSettings/examHistory', async function () {
    var ref = db.collection('appSettings').doc('examHistory'), snap = await ref.get();
    if (!snap.exists) return 0;
    var list = snap.data().classes;
    if (!Array.isArray(list)) return 0;
    var next = list.map(swapKey);
    if (same(next, list)) return 0;
    if (!dry) await ref.update({ classes: next });
    return 1;
  });

  /* 8. files shared with the class */
  await step('uploads', async function () {
    var n = 0;
    for (var d of await all('uploads')) {
      var up = {}, tc = d.data.targetClasses;
      if (Array.isArray(tc) && tc.some(isOld)) up.targetClasses = tc.map(swap);
      if (isOld(d.data.targetClass)) up.targetClass = NEW;
      if (isOld(d.data.uploaderClass)) up.uploaderClass = NEW;
      if (Object.keys(up).length) { n++; await queue(function (b) { b.update(db.collection('uploads').doc(d.id), up); }); }
    }
    return n;
  });

  /* 9. optional: relabel past records so they read UTME */
  if (history) {
    for (var hc of ['results', 'activityLog', 'gameLeaderboard', 'gameProfiles']) {
      await step(hc + ' (history)', async function () {
        var n = 0;
        for (var d of await all(hc)) if (isOld(d.data.class)) { n++; await queue(function (b) { b.update(db.collection(hc).doc(d.id), { class: NEW }); }); }
        return n;
      });
    }
  }

  console.log(dry ? 'DRY RUN, nothing was changed. Records that would change:' : 'DONE. Records changed:');
  console.table(report);
  if (problems.length) console.warn('Needs attention:\n' + problems.join('\n'));
  return { dryRun: dry, report: report, problems: problems };
};


/* ---------- The one-time button (teacher only) ---------- */
(function () {
  var btn = null, panel = null;

  function el(tag, css, html) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }

  function showTable(report) {
    var rows = Object.keys(report).map(function (k) {
      return '<tr><td style="padding:3px 10px 3px 0">' + k + '</td><td style="padding:3px 0;font-weight:600">' + report[k] + '</td></tr>';
    }).join('');
    return '<table style="font-size:13px;margin:8px 0">' + rows + '</table>';
  }

  function closePanel() { if (panel) { panel.remove(); panel = null; } }

  function openPanel() {
    closePanel();
    panel = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px');
    var box = el('div', 'background:#fff;color:#111;max-width:460px;width:100%;max-height:85vh;overflow:auto;border-radius:12px;padding:20px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.45');
    panel.appendChild(box);
    document.body.appendChild(panel);

    box.innerHTML = '<h3 style="margin:0 0 8px">Migrate TUTORIAL to UTME</h3>' +
      '<p style="margin:0 0 10px">Checking what will change. Nothing is changed yet...</p><div id="mu-body"></div>';
    var body = box.querySelector('#mu-body');

    window.migrateTutorialToUtme({ dryRun: true, history: true }).then(function (r) {
      var html = showTable(r.report);
      if (r.problems.length) html += '<p style="color:#b45309">Needs attention:<br>' + r.problems.join('<br>') + '</p>';
      html += '<p style="margin:10px 0">The numbers above are how many records will be changed. If they look right, press <b>Run migration</b>. It also relabels old results and activity logs so they read UTME.</p>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end"><button id="mu-cancel" style="padding:8px 14px;border:1px solid #ccc;background:#fff;border-radius:8px;cursor:pointer">Cancel</button>' +
        '<button id="mu-run" style="padding:8px 14px;border:0;background:#1d4ed8;color:#fff;border-radius:8px;cursor:pointer;font-weight:600">Run migration</button></div>';
      body.innerHTML = html;
      body.querySelector('#mu-cancel').onclick = closePanel;
      body.querySelector('#mu-run').onclick = function () {
        body.innerHTML = '<p>Migrating. Please keep this page open...</p>';
        window.migrateTutorialToUtme({ dryRun: false, history: true }).then(function (res) {
          var failed = Object.keys(res.report).some(function (k) { return res.report[k] === 'FAILED'; });
          var out = '<p style="font-weight:600;color:' + (failed ? '#b91c1c' : '#15803d') + '">' +
            (failed ? 'Finished with some problems.' : 'Migration finished.') + '</p>' + showTable(res.report);
          if (res.problems.length) out += '<p style="color:#b45309">Needs attention:<br>' + res.problems.join('<br>') + '</p>';
          out += failed || res.problems.length
            ? '<p>You can press the button again to retry. Already migrated records are skipped.</p>'
            : '<p>Check a UTME student, a lesson and a question in the app. If all is well you can delete <b>js/migrate-utme.js</b> and its line in index.html.</p>';
          out += '<div style="text-align:right"><button id="mu-close" style="padding:8px 14px;border:0;background:#1d4ed8;color:#fff;border-radius:8px;cursor:pointer">Close</button></div>';
          body.innerHTML = out;
          body.querySelector('#mu-close').onclick = closePanel;
        }).catch(function (e) {
          body.innerHTML = '<p style="color:#b91c1c">Could not finish: ' + (e && e.message || e) + '</p><div style="text-align:right"><button id="mu-close" style="padding:8px 14px">Close</button></div>';
          body.querySelector('#mu-close').onclick = closePanel;
        });
      };
    }).catch(function (e) {
      body.innerHTML = '<p style="color:#b91c1c">Could not check: ' + (e && e.message || e) + '</p><div style="text-align:right"><button id="mu-close" style="padding:8px 14px">Close</button></div>';
      body.querySelector('#mu-close').onclick = closePanel;
    });
  }

  function sync() {
    var isTeacher = !!(window.AppState && window.AppState.isTeacher && window.fbDb);
    if (isTeacher && !btn) {
      btn = el('button', 'position:fixed;left:12px;bottom:12px;z-index:99999;padding:10px 14px;border:0;border-radius:999px;background:#b45309;color:#fff;font:600 13px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);cursor:pointer', 'Migrate TUTORIAL to UTME');
      btn.onclick = openPanel;
      document.body.appendChild(btn);
    } else if (!isTeacher && btn) { btn.remove(); btn = null; closePanel(); }
  }
  setInterval(sync, 1000);
})();
