/* ============================================================
   js/teacher.js — Teacher dashboard (UI v3)
   ============================================================ */
 
(function () {
  'use strict';

  const _listeners = {};

  function _reg(key, unsub) {
    if (typeof _listeners[key] === 'function') _listeners[key]();
    _listeners[key] = unsub;
  }

  function _cancel(key) {
    if (typeof _listeners[key] === 'function') {
      _listeners[key]();
      delete _listeners[key];
    }
  }

  function _cancelAll() {
    Object.keys(_listeners).forEach(k => _cancel(k));
  }

  /* ── Skeleton loaders: each mirrors the markup of the real rendered content ── */
  function _sk(w, h, extra, cls) {
    return '<span class="vtx-sk ' + (cls || '') + '" style="width:' + w + ';height:' + h + ';' + (extra || '') + '"></span>';
  }
  function _skRepeat(n, fn) { let o = ''; for (let i = 0; i < n; i++) o += fn(i); return o; }

  // Results: matches .teacher-result-card
  function _skResults(n) {
    return _skRepeat(n || 6, function (i) {
      return '<div aria-hidden="true" style="position:relative;background:var(--bg-base);border:1px solid var(--border);border-radius:10px;padding:.875rem 1rem;overflow:hidden;">' +
        '<div style="display:flex;align-items:flex-start;gap:.625rem;margin-bottom:.625rem;">' +
          _sk('48px', '48px', 'flex-shrink:0;', 'vtx-sk-box') +
          '<div style="min-width:0;flex:1;padding-right:5.25rem;">' +
            _sk(i % 2 ? '60%' : '75%', '14px', 'margin-top:3px;') +
            _sk('85%', '11px', 'margin-top:8px;') +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:.25rem;margin-bottom:.5rem;">' +
          _sk('72px', '20px') + _sk('88px', '20px') + _sk('64px', '20px') +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;">' +
          _sk('64px', '12px') + _sk('92px', '20px') +
        '</div>' +
      '</div>';
    });
  }

  // Schools: matches the school row (name + Rename + ×)
  function _skSchools(n) {
    return _skRepeat(n || 5, function (i) {
      return '<div aria-hidden="true" style="display:flex;align-items:center;justify-content:space-between;background:var(--bg-base);border:1px solid var(--border);border-radius:8px;padding:.625rem 1rem;">' +
        _sk(i % 2 ? '38%' : '52%', '16px') +
        '<div style="display:flex;gap:.375rem;align-items:center;">' +
          _sk('64px', '30px') + _sk('44px', '44px', '', 'vtx-sk-box') +
        '</div>' +
      '</div>';
    });
  }

  // Students: matches the directory rows
  function _skStudents() {
    const row = function (i) {
      return '<div class="vtx-stu-row" aria-hidden="true">' +
        '<div class="vtx-stu-who">' + _sk('38px', '38px', 'flex-shrink:0;border-radius:50%;') +
        '<span class="vtx-stu-id" style="flex:1;">' + _sk(i % 2 ? '45%' : '60%', '13px') + _sk('70%', '11px', 'margin-top:6px;') + '</span></div>' +
        '<div class="vtx-stu-cell">' + _sk('50px', '12px') + '</div><div class="vtx-stu-cell">' + _sk('110px', '12px') + '</div>' +
        '<div class="vtx-stu-cell">' + _sk('70px', '12px') + '</div><div class="vtx-stu-cell">' + _sk('70px', '12px') + '</div><div></div></div>';
    };
    return '<div class="vtx-stu-table">' + _skRepeat(7, row) + '</div>';
  }

  // Tasks: matches the "Existing Tasks" list
  function _skTasks(n) {
    return '<div aria-hidden="true" style="border-top:1px solid var(--border);padding-top:1rem;margin-top:.25rem;">' +
      _sk('110px', '16px', 'margin-bottom:.625rem;') +
      '<div style="display:flex;flex-direction:column;gap:.375rem;">' +
      _skRepeat(n || 3, function (i) {
        return '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:.75rem;background:var(--bg-base);border:1px solid var(--border);border-radius:8px;padding:.5rem .875rem;">' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="display:flex;align-items:center;gap:.375rem;margin-bottom:6px;">' +
              _sk(i % 2 ? '90px' : '130px', '16px') + _sk('84px', '18px', '', 'vtx-sk-pill') + _sk('52px', '18px', '', 'vtx-sk-pill') +
            '</div>' +
            _sk('70%', '11px') +
          '</div>' +
          '<div style="display:flex;gap:.375rem;align-items:center;flex-shrink:0;">' +
            _sk('52px', '24px') + _sk('44px', '44px', '', 'vtx-sk-box') +
          '</div>' +
        '</div>';
      }) +
      '</div></div>';
  }

  // Timetable editor: matches the period grid (time column + 6 day columns + remove column)
  function _skTimetableEditor() {
    const cells = _skRepeat(6, function () {
      return '<td style="padding:.25rem;border:1px solid var(--border);">' + _sk('100%', '28px') + '</td>';
    });
    const rows = _skRepeat(11, function () {
      return '<tr><td style="padding:.25rem;border:1px solid var(--border);min-width:98px;">' + _sk('100%', '28px') + '</td>' + cells +
        '<td style="padding:.25rem;border:1px solid var(--border);width:44px;">' + _sk('28px', '28px') + '</td></tr>';
    });
    return '<div aria-hidden="true" style="overflow:hidden;margin-bottom:1rem;border:1px solid var(--border);border-radius:var(--r-md);">' +
      '<table style="border-collapse:collapse;width:100%;min-width:780px;">' +
      '<thead><tr style="background:var(--bg-subtle);"><th style="padding:.4375rem .625rem;border:1px solid var(--border);height:34px;" colspan="8"></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  // Timetable saved list: matches a saved-timetable card
  function _skTimetableList(n) {
    return _skRepeat(n || 2, function () {
      return '<div aria-hidden="true" style="border:1px solid var(--border);border-radius:8px;overflow:hidden;background:var(--bg-base);">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:.5rem .875rem;background:var(--bg-subtle);">' +
          '<div style="display:flex;align-items:center;gap:.5rem;">' + _sk('150px', '16px') + _sk('60px', '18px', '', 'vtx-sk-pill') + _sk('110px', '12px') + '</div>' +
          '<div style="display:flex;gap:.375rem;align-items:center;">' + _sk('26px', '12px') + _sk('36px', '12px') + '</div>' +
        '</div>' +
        '<div style="padding:.5rem .875rem;">' +
          _skRepeat(4, function () {
            return '<div style="display:flex;gap:.375rem;padding:3px 0;">' + _sk('72px', '12px', 'flex-shrink:0;') + _sk('45%', '12px') + '</div>';
          }) +
        '</div>' +
      '</div>';
    });
  }

  // Activity: stat chips + feed rows
  function _skActivityStats() {
    return _skRepeat(5, function () {
      return '<div aria-hidden="true" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:80px;padding:.5rem .875rem;border-radius:var(--r-lg);border:1px solid var(--border);background:var(--bg-base);">' +
        _sk('24px', '20px') + _sk('56px', '9px', 'margin-top:5px;') +
      '</div>';
    });
  }
  function _skActivityFeed(n) {
    return _skRepeat(n || 7, function (i) {
      return '<div aria-hidden="true" style="display:flex;align-items:flex-start;gap:.75rem;padding:.75rem 1rem;border-bottom:1px solid var(--border);">' +
        _sk('34px', '34px', 'flex-shrink:0;border-radius:50%;') +
        '<div style="flex:1;min-width:0;">' +
          _sk(i % 2 ? '35%' : '45%', '14px') +
          _sk(i % 3 ? '70%' : '55%', '12px', 'margin-top:6px;') +
        '</div>' +
        _sk('44px', '10px', 'flex-shrink:0;') +
      '</div>';
    });
  }

/* ── Timetable: default period structure ── */
  function _ttDefaultPeriods() {
  return [
    { time: '7:30 – 8:00',   monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '8:00 – 8:45',   monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '8:45 – 9:30',   monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '9:30 – 9:45',   monday: 'BREAK', tuesday: 'BREAK', wednesday: 'BREAK', thursday: 'BREAK', friday: 'BREAK', saturday: 'BREAK', sunday: 'BREAK' },
    { time: '9:45 – 10:30',  monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '10:30 – 11:15', monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '11:15 – 12:00', monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '12:00 – 12:45', monday: 'LUNCH', tuesday: 'LUNCH', wednesday: 'LUNCH', thursday: 'LUNCH', friday: 'LUNCH', saturday: 'LUNCH', sunday: 'LUNCH' },
    { time: '12:45 – 1:30',  monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '1:30 – 2:15',   monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
    { time: '2:15 – 3:00',   monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' },
  ];
}

  /* ── Timetable: build a single <tr> HTML string for the editor table ── */
  function _ttBuildPeriodRowHtml(p) {
  const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const vals     = DAY_KEYS.map(function (dk) { return (p[dk] || '').trim().toUpperCase(); });
  const isBreak  = vals.every(function (v) { return v === 'BREAK'; });
  const isLunch  = vals.every(function (v) { return v === 'LUNCH'; });
  const isSpecial = isBreak || isLunch;
  const rowBg    = isSpecial ? 'background:var(--bg-subtle);' : '';

  const inputBase = 'width:100%;box-sizing:border-box;padding:.3125rem .4375rem;' +
                    'font-size:.75rem;border:1px solid var(--border);border-radius:4px;' +
                    'background:var(--bg-base);color:var(--text-1);font-family:var(--font);';

  // Parse existing time string "HH:MM – HH:MM" into [startVal, endVal] for the two pickers
  function _parseTimeRange(t) {
    if (!t) return ['', ''];
    const normalized = (t || '').replace(/\s*[\u2013\u2014\u2212\-]\s*/g, '-');
    const m = normalized.match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);
    if (!m) return ['', ''];
    const startH = String(+m[1]).padStart(2, '0');
    const startM = String(+m[2]).padStart(2, '0');
    const endH   = String(+m[3]).padStart(2, '0');
    const endM   = String(+m[4]).padStart(2, '0');
    return [`${startH}:${startM}`, `${endH}:${endM}`];
  }

  const [startVal, endVal] = _parseTimeRange(p.time || '');

  // The two time pickers write back into a hidden data-field="time" input
  // using a consistent "HH:MM – HH:MM" format (en-dash, spaces)
  const timePickerHtml =
    '<td style="padding:.25rem .3rem;border:1px solid var(--border);' + rowBg + 'white-space:nowrap;">' +
      // Hidden canonical value read by _ttReadPeriodsFromDOM
      '<input data-field="time" type="hidden" value="' + _esc(p.time || '') + '" class="tt-time-hidden" />' +
      '<div style="display:flex;align-items:center;gap:3px;">' +
        '<input type="time" class="tt-time-start" value="' + _esc(startVal) + '" ' +
          'style="width:82px;box-sizing:border-box;padding:.3125rem .375rem;' +
          'font-size:.7rem;border:1px solid var(--border);border-radius:4px;' +
          'background:var(--bg-base);color:var(--text-1);font-family:var(--font-mono);" ' +
          'onchange="Teacher._ttSyncTimeHidden(this)" />' +
        '<span style="font-size:.75rem;color:var(--text-3);flex-shrink:0;">–</span>' +
        '<input type="time" class="tt-time-end" value="' + _esc(endVal) + '" ' +
          'style="width:82px;box-sizing:border-box;padding:.3125rem .375rem;' +
          'font-size:.7rem;border:1px solid var(--border);border-radius:4px;' +
          'background:var(--bg-base);color:var(--text-1);font-family:var(--font-mono);" ' +
          'onchange="Teacher._ttSyncTimeHidden(this)" />' +
      '</div>' +
    '</td>';

  var dayCells = DAY_KEYS.map(function (dk) {
    var val        = p[dk] || '';
    var isSpecCell = ['BREAK', 'LUNCH'].includes(val.trim().toUpperCase());
    return '<td style="padding:.25rem .3rem;border:1px solid var(--border);' + rowBg + '">' +
      '<input data-field="' + dk + '" value="' + _esc(val) + '" ' +
        'style="' + inputBase +
          (isSpecCell ? 'text-align:center;font-weight:700;' +
            'color:var(--text-3);letter-spacing:.05em;' : '') +
        '" />' +
      '</td>';
  }).join('');

  return '<tr data-period-row style="' + rowBg + '">' +
    timePickerHtml +
    dayCells +
    '<td style="padding:.25rem;border:1px solid var(--border);text-align:center;' +
        'vertical-align:middle;' + rowBg + '">' +
      '<button class="tt-remove-period-btn" onclick="this.closest(\'tr\').remove()" title="Remove period" ' +
        'style="background:none;border:none;cursor:pointer;font-size:1rem;' +
          'color:var(--text-4);line-height:1;padding:2px 4px;" ' +
        'onmouseenter="this.style.color=\'var(--danger)\'" ' +
        'onmouseleave="this.style.color=\'var(--text-4)\'">×</button>' +
    '</td>' +
  '</tr>';
}

function _ttSyncTimeHidden(changedInput) {
  const row    = changedInput.closest('tr[data-period-row]');
  if (!row) return;
  const start  = row.querySelector('.tt-time-start');
  const end    = row.querySelector('.tt-time-end');
  const hidden = row.querySelector('.tt-time-hidden');
  if (!start || !end || !hidden) return;
  const sv = start.value; // "HH:MM" or ""
  const ev = end.value;
  if (sv && ev) {
    hidden.value = sv + ' \u2013 ' + ev; // "HH:MM – HH:MM" (en-dash)
  } else {
    hidden.value = sv || ev || '';
  }
  _ttSaveDraft();
}

  /* ── Timetable: append a period row to the editor tbody ── */
  function _ttAppendPeriodRowToDOM(p) {
    const tbody = document.getElementById('ttPeriodBody');
    if (!tbody) return;
    const tmp = document.createElement('tbody');
    tmp.innerHTML = _ttBuildPeriodRowHtml(p);
    if (tmp.firstElementChild) tbody.appendChild(tmp.firstElementChild);
  }

  /* ── Timetable: read all period rows from the editor table ── */
  function _ttReadPeriodsFromDOM() {
  const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const rows     = document.querySelectorAll('#ttPeriodBody tr[data-period-row]');
  const periods  = [];
  rows.forEach(function (tr) {
    const obj = {};
    // Read canonical time from hidden input
    const hidden = tr.querySelector('input.tt-time-hidden[data-field="time"]');
    obj.time = hidden ? hidden.value.trim() : '';
    // If hidden is empty but pickers have values, sync now
    if (!obj.time) {
      const sv = (tr.querySelector('.tt-time-start') || {}).value || '';
      const ev = (tr.querySelector('.tt-time-end')   || {}).value || '';
      if (sv && ev) obj.time = sv + ' \u2013 ' + ev;
      else obj.time = sv || ev || '';
    }
    // Read day inputs
    tr.querySelectorAll('input[data-field]').forEach(function (inp) {
      if (inp.dataset.field !== 'time') {
        obj[inp.dataset.field] = inp.value.trim();
      }
    });
    const hasContent = obj.time || DAY_KEYS.some(function (d) { return !!obj[d]; });
    if (hasContent) periods.push(obj);
  });
  return periods;
}

  /* ── Timetable: row-add helpers ── */
function _ttAddEmptyPeriodRow() {
  _ttAppendPeriodRowToDOM({ time: '', monday: '', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: '' });
  _ttSaveDraft();
}
function _ttAddBreakRow() {
  _ttAppendPeriodRowToDOM({ time: '', monday: 'BREAK', tuesday: 'BREAK', wednesday: 'BREAK', thursday: 'BREAK', friday: 'BREAK', saturday: 'BREAK', sunday: 'BREAK' });
  _ttSaveDraft();
}
function _ttAddLunchRow() {
  _ttAppendPeriodRowToDOM({ time: '', monday: 'LUNCH', tuesday: 'LUNCH', wednesday: 'LUNCH', thursday: 'LUNCH', friday: 'LUNCH', saturday: 'LUNCH', sunday: 'LUNCH' });
  _ttSaveDraft();
}

function _injectTeacherNavStyles() {
  const existing = document.getElementById('_teacherNavStyle');
  if (existing) existing.remove();
  const s = document.createElement('style');
  s.id = '_teacherNavStyle';
  s.textContent = `
    /* ── Teacher Nav Shell ── */
    .vtx-td-shell {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    /* ── Top bar ── */
    .vtx-td-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1.25rem;
      border-bottom: 1px solid var(--border);
      gap: 1rem;
      flex-shrink: 0;
    }

    .vtx-td-brand {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      flex-shrink: 0;
    }

    .vtx-td-brand-icon {
      width: 28px;
      height: 28px;
      background: var(--accent);
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: var(--shadow-accent);
    }

    .vtx-td-brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }

    .vtx-td-brand-name {
      font-size: var(--text-sm);
      font-weight: 700;
      color: var(--text-1);
      letter-spacing: -0.015em;
      white-space: nowrap;
    }

    .vtx-td-brand-role {
      font-size: 0.625rem;
      font-weight: 500;
      color: var(--text-4);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .vtx-td-signout {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.3125rem 0.75rem;
      font-size: var(--text-xs);
      font-weight: 500;
      color: var(--text-3);
      background: transparent;
      border: 1px solid var(--border);
      border-radius: var(--r-md);
      cursor: pointer;
      transition: color var(--t-fast), background var(--t-fast), border-color var(--t-fast);
      font-family: var(--font);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .vtx-td-signout:hover {
      color: var(--danger);
      border-color: var(--danger-border);
      background: var(--danger-subtle);
    }

    .vtx-td-passkey:hover { color: var(--accent); border-color: var(--accent-border, var(--border)); background: var(--accent-subtle); }

    /* ── Nav strip ── */
    .vtx-td-navwrap {
      position: relative;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
      overflow: hidden;
    }

    .vtx-td-nav {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 0.5rem 1rem;
      overflow-x: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
      position: relative;
      z-index: 1;
    }
    .vtx-td-nav::-webkit-scrollbar { display: none; }

    /* sliding active pill */
    .vtx-td-nav-indicator {
      position: absolute;
      bottom: 0.5rem;
      left: 0;
      height: calc(100% - 1rem);
      background: var(--accent-subtle);
      border: 1px solid var(--accent-border);
      border-radius: var(--r-md);
      transition: left 0.22s cubic-bezier(0.16,1,0.3,1),
                  width 0.22s cubic-bezier(0.16,1,0.3,1),
                  background 0.18s ease,
                  border-color 0.18s ease;
      pointer-events: none;
      z-index: 0;
    }

    /* nav item */
    .vtx-td-navitem {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      gap: 0.3125rem;
      padding: 0.375rem 0.75rem;
      border-radius: var(--r-md);
      font-size: var(--text-xs);
      font-weight: 500;
      color: var(--text-3);
      background: transparent;
      border: none;
      cursor: pointer;
      white-space: nowrap;
      transition: color 0.14s ease, background 0.14s ease;
      font-family: var(--font);
      flex-shrink: 0;
      letter-spacing: 0.01em;
      -webkit-tap-highlight-color: transparent;
    }

    .vtx-td-navitem svg {
      flex-shrink: 0;
      opacity: 0.6;
      transition: opacity 0.14s ease;
    }

    .vtx-td-navitem:hover {
      color: var(--text-1);
      background: var(--bg-subtle);
    }
    .vtx-td-navitem:hover svg { opacity: 0.9; }

    .vtx-td-navitem.is-active {
      color: var(--accent-text);
      font-weight: 600;
    }
    .vtx-td-navitem.is-active svg { opacity: 1; }

    /* special accents */
    .vtx-td-navitem[data-tab="chat"].is-active {
      color: var(--success-text);
    }
    .vtx-td-navitem[data-tab="dm"].is-active {
      color: var(--accent-text);
    }

    /* indicator colour shifts for special tabs */
    .vtx-td-nav-indicator.for-chat {
      background: var(--success-subtle);
      border-color: var(--success-border);
    }
    .vtx-td-nav-indicator.for-dm {
      background: var(--accent-subtle);
      border-color: var(--accent-border);
    }

    /* divider between groups */
    .vtx-td-navdivider {
      width: 1px;
      height: 16px;
      background: var(--border);
      flex-shrink: 0;
      margin: 0 4px;
    }

    /* notification badge on nav items */
    .vtx-td-navitem .vtx-td-badge {
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 8px;
      background: var(--danger);
      color: #fff;
      font-size: 0.5625rem;
      font-weight: 700;
      font-family: var(--font-mono);
      line-height: 16px;
      text-align: center;
      display: none;
    }
    .vtx-td-navitem .vtx-td-badge.is-visible {
      display: inline-block;
      animation: vtx-badge-pop 0.22s cubic-bezier(0.34,1.56,0.64,1) both;
    }

    /* ── Content area ── */
    .vtx-td-body {
      padding: 1.25rem 1.5rem;
      overflow: visible;
      min-width: 0;
      box-sizing: border-box;
      max-width: 100%;
    }

    /* ── Mobile: shrink labels, scroll nav ── */
    @media (max-width: 600px) {
      .vtx-td-topbar { padding: 0.625rem 1rem; }
      .vtx-td-brand-name { font-size: var(--text-xs); }
      .vtx-td-brand-role { display: none; }
      .vtx-td-nav { padding: 0.375rem 0.75rem; gap: 1px; }
      .vtx-td-navitem { padding: 0.375rem 0.5rem; font-size: 0.625rem; gap: 0.25rem; }
      .vtx-td-body { padding: 1rem; }
    }

    /* ── Tasks grid responsive ── */
    @media (max-width: 768px) { .tasks-grid { grid-template-columns: 1fr !important; } }

    /* ── Result cards ── */
    .teacher-result-card {
      cursor: pointer;
      transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
    }
    .teacher-result-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
      border-color: var(--accent-border) !important;
    }

    /* ── Students directory ── */
    .vtx-stu-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; margin-bottom:1rem; }
    .vtx-stu-title { font-size:var(--text-lg, 1.25rem); font-weight:650; color:var(--text-1); letter-spacing:-0.02em; line-height:1.2; }
    .vtx-stu-sub { font-size:var(--text-xs); color:var(--text-3); margin-top:3px; font-variant-numeric:tabular-nums; }
    .vtx-stu-tools { display:grid; grid-template-columns:minmax(0,1fr) auto auto auto; gap:.5rem; }
    .vtx-stu-search { position:relative; display:block; min-width:0; }
    .vtx-stu-search .vtx-stu-mag { position:absolute; left:.75rem; top:50%; transform:translateY(-50%); color:var(--text-4); pointer-events:none; }
    .vtx-stu-search input, .vtx-stu-select { width:100%; height:40px; font:inherit; font-size:var(--text-sm); color:var(--text-1);
      background:var(--bg-base); border:1px solid var(--border); border-radius:10px; outline:none; transition:border-color .15s, box-shadow .15s; }
    .vtx-stu-search input { padding:0 .75rem 0 2.25rem; }
    .vtx-stu-select { padding:0 .75rem; max-width:200px; cursor:pointer; }
    .vtx-stu-search input:focus, .vtx-stu-select:focus { border-color:var(--accent); box-shadow:0 0 0 3px var(--accent-subtle); }
    .vtx-stu-chips { display:flex; align-items:center; gap:.5rem; margin:.625rem 0 1rem; min-height:30px; flex-wrap:wrap; }
    .vtx-stu-chip { display:inline-flex; align-items:center; gap:.375rem; height:30px; padding:0 .75rem; font-size:var(--text-xs); font-weight:600;
      color:var(--text-2); background:var(--bg-base); border:1px solid var(--border); border-radius:99px; cursor:pointer; transition:all .15s; }
    .vtx-stu-chip:hover { border-color:var(--accent-border); }
    .vtx-stu-chip.is-on { color:var(--accent-text); background:var(--accent-subtle); border-color:var(--accent-border); }
    .vtx-stu-clear { font-size:var(--text-xs); font-weight:600; color:var(--text-3); background:none; border:none; cursor:pointer; padding:0 .25rem; text-decoration:underline; text-underline-offset:3px; }
    .vtx-stu-clear:hover { color:var(--text-1); }
    .vtx-stu-table { background:var(--bg-base); border:1px solid var(--border); border-radius:12px; overflow:hidden; }
    .vtx-stu-row { display:grid; grid-template-columns:minmax(0,2.4fr) .7fr minmax(0,1.5fr) 1fr 1fr 108px; align-items:center; gap:1rem;
      padding:.625rem 1rem; border-top:1px solid var(--border); transition:background .12s; }
    .vtx-stu-table > .vtx-stu-row:first-child { border-top:none; }
    .vtx-stu-row:not(.vtx-stu-th):hover { background:var(--bg-subtle); }
    .vtx-stu-th > div { text-align:left; }
    .vtx-stu-th { padding-top:.5rem; padding-bottom:.5rem; background:var(--bg-subtle); font-size:11px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--text-3); }
    .vtx-stu-who { display:flex; align-items:center; gap:.75rem; min-width:0; }
    .vtx-stu-av { padding:0; border:none; cursor:pointer; position:relative; overflow:hidden; transition:box-shadow .15s, transform .15s; flex-shrink:0; width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      font-size:.75rem; font-weight:700; letter-spacing:.02em; color:hsl(var(--h) 55% 32%); background:hsl(var(--h) 70% 92%); }
    .vtx-stu-av:hover { box-shadow:0 0 0 2px var(--accent-border); }
    .vtx-stu-av:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
    @media (prefers-color-scheme: dark) { .vtx-stu-av { color:hsl(var(--h) 70% 80%); background:hsl(var(--h) 35% 22%); } }
    .vtx-stu-id { display:flex; flex-direction:column; min-width:0; }
    .vtx-stu-name { font-size:var(--text-sm); font-weight:600; color:var(--text-1); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; gap:.375rem; }
    .vtx-stu-badge { flex-shrink:0; font-size:10px; font-weight:700; letter-spacing:.03em; text-transform:uppercase; color:var(--warning); border:1px solid currentColor; border-radius:4px; padding:0 4px; line-height:15px; }
    .vtx-stu-email { font-size:var(--text-xs); color:var(--text-3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vtx-stu-cell { font-size:var(--text-sm); color:var(--text-2, var(--text-1)); min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vtx-stu-adm { font-variant-numeric:tabular-nums; }
    .vtx-stu-joined { color:var(--text-3); }
    .vtx-stu-meta { display:none; font-size:var(--text-xs); color:var(--text-3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vtx-stu-btns { display:flex; gap:2px; justify-content:flex-end; }
    .vtx-stu-ib { width:34px; height:34px; display:inline-flex; align-items:center; justify-content:center; font-size:1.0625rem; color:var(--text-3);
      background:none; border:none; border-radius:8px; cursor:pointer; transition:background .12s, color .12s; }
    .vtx-stu-ib:hover { background:var(--bg-subtle); color:var(--text-1); }
    .vtx-stu-table .vtx-stu-row:hover .vtx-stu-ib:hover { background:var(--bg-base); }
    .vtx-stu-ib.is-on { color:var(--warning); }
    .vtx-stu-del:hover { color:var(--danger); background:var(--danger-subtle); }
    .vtx-stu-ib:focus-visible, .vtx-stu-chip:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
    .vtx-stu-empty { text-align:center; padding:3rem 1rem; color:var(--text-3); border:1px dashed var(--border); border-radius:12px; }
    .vtx-stu-empty i { font-size:2rem; color:var(--text-4); }
    .vtx-stu-empty p { font-size:var(--text-base); font-weight:600; color:var(--text-1); margin-top:.5rem; }
    .vtx-stu-empty span { font-size:var(--text-sm); }
    @media (max-width:900px) {
      .vtx-stu-row { grid-template-columns:minmax(0,1fr) auto; gap:.375rem .75rem; }
      .vtx-stu-th { display:none; }
      .vtx-stu-who { grid-column:1; grid-row:1; }
      .vtx-stu-btns { grid-column:2; grid-row:1; }
      .vtx-stu-cell { display:none; }
      .vtx-stu-meta { display:block; grid-column:1 / -1; grid-row:2; padding-left:50px; }
      .vtx-stu-row { padding:.75rem .875rem; }
      .vtx-stu-tools { grid-template-columns:1fr 1fr 1fr; }
      .vtx-stu-search { grid-column:1 / -1; }
      .vtx-stu-select { max-width:none; }
    }
    @media (max-width:480px) { .vtx-stu-tools { grid-template-columns:1fr 1fr; } .vtx-stu-search, #stuSort { grid-column:1 / -1; } }

    /* ── Student details modal ── */
    .vtx-stu-click { cursor:pointer; }
    .vtx-stu-click:focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
    #teacherStudentModal { position:fixed; inset:0; z-index:1100; background:var(--bg-overlay); display:flex; align-items:center; justify-content:center;
      padding:1.25rem; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); animation:cbt-overlay-in .16s ease-out both; }
    .vtx-sd-panel { background:var(--bg-base); border:1px solid var(--border); border-radius:16px; width:100%; max-width:640px; max-height:calc(100vh - 2.5rem);
      overflow-y:auto; padding:1.5rem; box-shadow:var(--shadow-xl); text-align:left; animation:cbt-modal-in .24s cubic-bezier(.34,1.45,.64,1) both; }
    .vtx-sd-head { display:flex; align-items:center; gap:1rem; }
    .vtx-sd-av { width:72px; height:72px; font-size:1.375rem; }
    .vtx-sd-who { flex:1; min-width:0; }
    .vtx-sd-who h2 { font-size:1.25rem; font-weight:700; color:var(--text-1); letter-spacing:-0.02em; line-height:1.25; display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; overflow-wrap:anywhere; }
    .vtx-sd-who p { font-size:var(--text-sm); color:var(--text-2, var(--text-3)); margin-top:2px; }
    .vtx-sd-who .vtx-sd-email { color:var(--text-3); font-size:var(--text-xs); overflow-wrap:anywhere; }
    .vtx-sd-x { align-self:flex-start; width:34px; height:34px; font-size:1.5rem; line-height:1; color:var(--text-3); background:none; border:none; border-radius:8px; cursor:pointer; }
    .vtx-sd-x:hover { background:var(--bg-subtle); color:var(--text-1); }
    .vtx-sd-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-top:1rem; }
    .vtx-sd-actions .vtx-sd-danger { font-weight:600; color:var(--danger) !important; background:var(--danger-subtle) !important; border:1px solid var(--danger-border) !important; }
    .vtx-sd-actions .vtx-sd-danger:hover { filter:brightness(.96); }
    .vtx-sd-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:.5rem; margin-top:1.125rem; }
    .vtx-sd-stat { background:var(--bg-subtle); border:1px solid var(--border); border-radius:10px; padding:.625rem .75rem; text-align:left; }
    .vtx-sd-stat b { display:block; font-size:1.25rem; font-weight:700; color:var(--text-1); font-variant-numeric:tabular-nums; line-height:1.2; }
    .vtx-sd-stat span { font-size:11px; color:var(--text-3); }
    .vtx-sd-h { font-size:11px; font-weight:600; letter-spacing:.05em; text-transform:uppercase; color:var(--text-3); margin:1.375rem 0 .625rem; }
    .vtx-sd-grid { display:grid; grid-template-columns:1fr 1fr; gap:.75rem 1.25rem; margin:0; }
    .vtx-sd-item dt { font-size:var(--text-xs); color:var(--text-3); }
    .vtx-sd-item dd { margin:2px 0 0; font-size:var(--text-sm); font-weight:500; color:var(--text-1); display:flex; align-items:center; gap:.25rem; overflow-wrap:anywhere; min-width:0; }
    .vtx-sd-item dd.is-empty { color:var(--text-4); font-weight:400; font-style:italic; }
    .vtx-sd-copy { position:relative; flex-shrink:0; width:26px; height:26px; display:inline-flex; align-items:center; justify-content:center; color:var(--text-4); background:none; border:none; border-radius:6px; cursor:pointer;
      transition:color .15s, background .15s, transform .12s; -webkit-tap-highlight-color:transparent; }
    .vtx-sd-copy:hover { color:var(--accent); background:var(--bg-subtle); }
    .vtx-sd-copy:active { transform:scale(.86); }
    .vtx-sd-copy:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
    .vtx-sd-copy .vtx-sd-ico { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; transition:opacity .18s, transform .26s cubic-bezier(.34,1.56,.64,1); }
    .vtx-sd-copy .vtx-sd-ico-done { opacity:0; transform:scale(.4) rotate(-25deg); }
    .vtx-sd-copy .vtx-sd-ico-done path { stroke-dasharray:24; stroke-dashoffset:24; }
    .vtx-sd-copy::before { content:''; position:absolute; inset:0; border-radius:6px; border:2px solid currentColor; opacity:0; pointer-events:none; }
    .vtx-sd-copy::after { content:attr(data-tip); position:absolute; right:0; bottom:calc(100% + 6px); padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; line-height:1.4; white-space:nowrap;
      color:var(--bg-base); background:var(--text-1); opacity:0; transform:translateY(4px); pointer-events:none; transition:opacity .15s, transform .2s cubic-bezier(.34,1.56,.64,1); }
    .vtx-sd-copy.is-copied { color:var(--success); background:var(--success-subtle); }
    .vtx-sd-copy.is-copied .vtx-sd-ico-copy { opacity:0; transform:scale(.4) rotate(25deg); }
    .vtx-sd-copy.is-copied .vtx-sd-ico-done { opacity:1; transform:none; }
    .vtx-sd-copy.is-copied .vtx-sd-ico-done path { animation:vtx-sd-draw .32s .06s ease-out forwards; }
    .vtx-sd-copy.is-copied::before { animation:vtx-sd-ring .55s ease-out; }
    .vtx-sd-copy.is-copied::after, .vtx-sd-copy.is-failed::after { opacity:1; transform:none; }
    .vtx-sd-copy.is-failed { color:var(--danger); background:var(--danger-subtle); animation:vtx-sd-shake .35s ease-in-out; }
    .vtx-sd-copy.is-resumed::before, .vtx-sd-copy.is-resumed .vtx-sd-ico-done path { animation:none; }
    .vtx-sd-copy.is-resumed .vtx-sd-ico-done path { stroke-dashoffset:0; }
    @keyframes vtx-sd-draw { to { stroke-dashoffset:0; } }
    @keyframes vtx-sd-ring { from { opacity:.55; transform:scale(1); } to { opacity:0; transform:scale(1.9); } }
    @keyframes vtx-sd-shake { 0%,100% { transform:translateX(0); } 25% { transform:translateX(-3px); } 75% { transform:translateX(3px); } }
    @media (prefers-reduced-motion:reduce) {
      .vtx-sd-copy, .vtx-sd-copy::before, .vtx-sd-copy::after, .vtx-sd-copy .vtx-sd-ico { transition:none; animation:none !important; }
      .vtx-sd-copy.is-copied .vtx-sd-ico-done path { animation:none; stroke-dashoffset:0; }
      .vtx-sd-copy.is-failed { animation:none; }
    }
    .vtx-sd-chips { display:flex; flex-wrap:wrap; gap:.375rem; }
    .vtx-sd-weak { font-size:var(--text-xs); font-weight:600; color:var(--warning); border:1px solid currentColor; border-radius:99px; padding:2px 10px; }
    .vtx-sd-note { font-size:var(--text-sm); color:var(--text-3); margin:.25rem 0; }
    .vtx-sd-histbar { display:flex; align-items:center; justify-content:space-between; gap:.75rem; margin-bottom:.625rem; flex-wrap:wrap; }
    .vtx-sd-hist { display:flex; flex-direction:column; gap:.5rem; }
    .vtx-sd-skel { display:flex; flex-direction:column; gap:.5rem; }
    .vtx-sd-exam { display:flex; align-items:center; gap:.75rem; width:100%; text-align:left; padding:.625rem .75rem; background:var(--bg-base); border:1px solid var(--border);
      border-radius:10px; cursor:pointer; font:inherit; transition:border-color .15s, background .15s; }
    .vtx-sd-exam:hover { border-color:var(--accent-border); background:var(--bg-subtle); }
    .vtx-sd-score { flex-shrink:0; width:52px; height:44px; border-radius:8px; background:var(--bg-subtle); border:1px solid var(--border); display:flex; flex-direction:column; align-items:center; justify-content:center; line-height:1.1; }
    .vtx-sd-score b { font-size:var(--text-sm); font-variant-numeric:tabular-nums; } .vtx-sd-score i { font-style:normal; font-size:var(--text-xs); font-weight:800; }
    .vtx-sd-exinfo { flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
    .vtx-sd-exline { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
    .vtx-sd-date { font-size:var(--text-xs); color:var(--text-3); }
    .vtx-sd-subj { font-size:var(--text-xs); color:var(--text-2, var(--text-3)); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vtx-sd-go { color:var(--text-4); font-size:1.25rem; }
    .vtx-sd-more { margin-top:1.375rem; border-top:1px solid var(--border); padding-top:.875rem; }
    .vtx-sd-more summary { cursor:pointer; font-size:var(--text-xs); font-weight:600; color:var(--text-3); margin-bottom:.75rem; }
    @media (max-width:560px) {
      #teacherStudentModal { padding:0; align-items:flex-end; }
      .vtx-sd-panel { max-height:92vh; border-radius:16px 16px 0 0; padding:1.125rem; }
      .vtx-sd-stats { grid-template-columns:repeat(2,1fr); }
      .vtx-sd-grid { grid-template-columns:1fr; }
      .vtx-sd-av { width:60px; height:60px; }
    }

    /* ── Results pager ── */
    .vtx-pager { display:flex; align-items:center; justify-content:space-between; gap:.75rem;
      margin-top:1rem; padding-top:.875rem; border-top:1px solid var(--border); }
    .vtx-pager-count { font-size:var(--text-xs); color:var(--text-3); font-variant-numeric:tabular-nums; }
    .vtx-pager-btn { font-size:var(--text-sm); font-weight:600; color:var(--text-1); background:var(--bg-base);
      border:1px solid var(--border); border-radius:8px; padding:.5rem 1rem; cursor:pointer;
      transition:border-color .15s ease, background .15s ease; }
    .vtx-pager-btn:hover:not(:disabled) { border-color:var(--accent-border); background:var(--bg-subtle); }
    .vtx-pager-btn:disabled { opacity:.6; cursor:default; }
    @media (max-width:480px) { .vtx-pager { flex-direction:column-reverse; align-items:stretch; text-align:center; } }

    /* ── Review modal ── */
    #teacherReviewModal {
      position: fixed; inset: 0; background: var(--bg-overlay); z-index: 1200;
      display: flex; align-items: flex-start; justify-content: center;
      padding: 1.25rem; overflow-y: auto;
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
      animation: cbt-overlay-in .16s ease-out both;
    }
    #teacherReviewModal .review-panel {
      background: var(--bg-base); border: 1px solid var(--border);
      border-radius: var(--r-xl); padding: 1.5rem; width: 100%; max-width: 760px; margin: auto;
      box-shadow: var(--shadow-xl);
      animation: cbt-modal-in .24s cubic-bezier(.34,1.45,.64,1) both;
    }
    .review-q-card { border-radius: var(--r-md); padding: 1rem; border-width: 1px; border-style: solid; }
    .review-q-card--correct  { border-color: var(--success-border); background: var(--success-subtle); }
    .review-q-card--wrong    { border-color: var(--danger-border);  background: var(--danger-subtle);  }
    .review-q-card--skipped  { border-color: var(--border);         background: var(--bg-subtle);      }
    .progress-week-row summary { cursor: pointer; list-style: none; user-select: none; }
    .progress-week-row summary::-webkit-details-marker { display: none; }

    /* ── Edit student modal ── */
    #teacherEditStudentModal {
      position: fixed; inset: 0; background: var(--bg-overlay); z-index: 1300;
      display: flex; align-items: center; justify-content: center;
      padding: 1.25rem; overflow-y: auto;
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
      animation: cbt-overlay-in .16s ease-out both;
    }
  `;
  document.head.appendChild(s);
}
   
function renderTeacherDashboard() {
  AppState.isTeacher = true;

   const NAV_ITEMS = [
    {
      tab: 'approvals',
      label: 'Approvals',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>`,
      badge: true,
      badgeClass: 'vtx-td-badge',
      badgeId: 'badge-approvals',
    },
    {
      tab: 'students',
      label: 'Students',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    },
    {
      tab: 'results',
      label: 'Results',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
    },
    {
      tab: 'schools',
      label: 'Schools',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    },
    {
      tab: 'tasks',
      label: 'Tasks',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 16 11 18 15 14"/></svg>`,
    },
    {
      tab: 'studyroom',
      label: 'Study Room',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    },
    {
      tab: 'games',
      label: 'Games',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-2-2v4"/><circle cx="16" cy="10" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/></svg>`,
    },
    {
      tab: 'questions',
      label: 'Questions',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    },
    {
      tab: 'history',
      label: 'Exam History',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7.5V12l3 2"/></svg>`,
    },
    {
      tab: 'skills',
      label: 'AI Skills',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4z"/><path d="M19 17l.8 1.7L21.5 19.5l-1.7.8L19 22l-.8-1.7-1.7-.8 1.7-.8z"/></svg>`,
    },
    {
      tab: 'timetable',
      label: 'Timetable',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    },
    {
      tab: 'activity',
      label: 'Activity',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>`,
      badge: true,
      badgeClass: 'vtx-td-badge',
      badgeId: 'badge-activity',
    },
   {
      tab: 'storage',
      label: 'Files',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
    },
    { divider: true },
    {
      tab: 'groups',
      label: 'Groups',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/></svg>`,
    },
    {
      tab: 'chat',
      label: 'Chat',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      badge: true,
      badgeClass: 'vtx-td-badge',
      badgeId: 'badge-chat',
    },
    {
      tab: 'dm',
      label: 'Messages',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
      badge: true,
      badgeClass: 'vtx-td-badge',
      badgeId: 'badge-dm',
    },
    {
      tab: 'live',
      label: 'Live',
      icon: `<i class="ph ph-video-camera" style="font-size:14px"></i>`,
    },
    {
      tab: 'push',
      label: 'Push',
      icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    },
  ];

  const navItemsHtml = NAV_ITEMS.map(item => {
    if (item.divider) return `<div class="vtx-td-navdivider"></div>`;
    const badgeId = item.badgeId || ('badge-' + item.tab);
    return `
      <button
        class="vtx-td-navitem"
        id="tab-${_esc(item.tab)}"
        data-tab="${_esc(item.tab)}"
        onclick="Teacher.showTab('${_esc(item.tab)}')"
      >
        ${item.icon}
        ${_esc(item.label)}
        ${item.badge ? `<span class="${_esc(item.badgeClass || 'vtx-td-badge')}" id="${_esc(badgeId)}"></span>` : ''}
      </button>`;
  }).join('');

  document.getElementById('app').innerHTML = `
    <div class="max-w-7xl mx-auto glass mt-6 vtx-td-shell" style="margin-bottom:1.5rem;">

      <!-- Top bar -->
      <div class="vtx-td-topbar">
        <div class="vtx-td-brand">
          <div class="vtx-td-brand-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white"
                 stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/>
              <line x1="12" y1="22" x2="12" y2="15.5"/>
              <polyline points="22 8.5 12 15.5 2 8.5"/>
            </svg>
          </div>
          <div class="vtx-td-brand-text">
            <span class="vtx-td-brand-name">Teacher Dashboard</span>
            <span class="vtx-td-brand-role">Administrator</span>
          </div>
        </div>
        <div style="display:flex;gap:.5rem;align-items:center;">
        <button class="vtx-td-signout vtx-td-passkey" onclick="Passkeys.openManager()">${window.Passkeys ? Passkeys.unlockName() : 'Passkey'}</button>
        <button class="vtx-td-signout" onclick="Teacher.logout()">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign out
        </button>
        </div>
      </div>

      <!-- Nav strip -->
      <div class="vtx-td-navwrap">
        <div class="vtx-td-nav" id="vtxTeacherNav">
          <div class="vtx-td-nav-indicator" id="vtxNavIndicator"></div>
          ${navItemsHtml}
        </div>
      </div>

      <!-- Content -->
      <div class="vtx-td-body">

        <div id="teacher-approvals" class="teacher-tab hidden"></div>
        <div id="teacher-students" class="teacher-tab">
          <div class="vtx-stu-head">
            <div>
              <h2 class="vtx-stu-title">Students</h2>
              <p class="vtx-stu-sub" id="stuSummary">Loading…</p>
            </div>
            <div class="vtx-stu-actions">
              <button onclick="StudentSync.repair(this)" class="btn bg-gray-500" style="font-size:var(--text-sm);"
                      title="Fix names and remove leftover records of deleted students everywhere">Sync data</button>
            </div>
          </div>
          <div class="vtx-stu-tools" role="search">
            <label class="vtx-stu-search">
              <svg class="vtx-stu-mag" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
              <input id="stuSearch" type="search" placeholder="Search name, email or admission no." autocomplete="off" aria-label="Search students">
            </label>
            <select id="stuSchool" class="vtx-stu-select" aria-label="Filter by school"></select>
            <select id="stuClass" class="vtx-stu-select" aria-label="Filter by class"></select>
            <select id="stuSort" class="vtx-stu-select" aria-label="Sort students">
              <option value="name">Name A–Z</option>
              <option value="new">Newest first</option>
              <option value="class">Class</option>
              <option value="school">School</option>
            </select>
          </div>
          <div class="vtx-stu-chips" id="stuChips"></div>
          <div id="studentsList"></div>
        </div>

        <div id="teacher-results" class="teacher-tab hidden">
          <div style="margin-bottom:1rem;">
            <h2 style="font-size:var(--text-md);font-weight:600;color:var(--text-1);letter-spacing:-0.015em;">All Exam Results</h2>
            <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">Most recent first — click any card to review the full attempt</p>
          </div>
          <div id="resultsList" class="grid gap-3 md:grid-cols-2 lg:grid-cols-3"></div>
        </div>

        <div id="teacher-schools" class="teacher-tab hidden">
          <div style="margin-bottom:1rem;">
            <h2 style="font-size:var(--text-md);font-weight:600;color:var(--text-1);letter-spacing:-0.015em;">Manage Schools</h2>
            <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">Add, rename, or remove schools from the registration list</p>
          </div>
          <div style="display:flex;gap:0.5rem;margin-bottom:1.25rem;max-width:520px;">
            <input id="newSchoolName" type="text" placeholder="New school name" style="flex:1;" />
            <button onclick="Teacher.addSchool()" class="btn" style="white-space:nowrap;font-size:var(--text-sm);">Add School</button>
          </div>
          <div id="schoolsList" class="space-y-2"></div>
        </div>

        <div id="teacher-tasks" class="teacher-tab hidden">
          <div style="margin-bottom:1.25rem;">
            <h2 style="font-size:var(--text-md);font-weight:600;color:var(--text-1);letter-spacing:-0.015em;">Coaching Tasks &amp; Messages</h2>
            <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">Configure scheduled tasks and send private messages to students</p>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;" class="tasks-grid">

            <div class="glass-dark" style="padding:1.25rem;border-radius:var(--r-lg);">
              <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:1rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                <div style="width:6px;height:6px;border-radius:50%;background:var(--accent);flex-shrink:0;"></div>
                <h3 style="font-size:var(--text-base);font-weight:600;color:var(--text-1);">Coaching Tasks</h3>
              </div>

              <div id="taskEditBanner" style="display:none;margin-bottom:0.875rem;padding:0.5rem 0.75rem;background:var(--warning-subtle);border:1px solid var(--warning-border);border-radius:var(--r-md);font-size:var(--text-xs);color:var(--warning-text);line-height:1.6;"></div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Recurrence</label>
                <div style="display:flex;background:var(--bg-muted);border:1px solid var(--border);border-radius:var(--r-md);padding:3px;gap:3px;">
                  <button id="taskScopeAll" onclick="Teacher._setTaskScope('once')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast),box-shadow var(--t-fast);background:var(--bg-base);color:var(--text-1);box-shadow:var(--shadow-xs);font-family:inherit;">One-time</button>
                  <button id="taskScopeWeekly" onclick="Teacher._setTaskScope('weekly')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast);background:transparent;color:var(--text-3);box-shadow:none;font-family:inherit;">Weekly</button>
                  <button id="taskScopeRange" onclick="Teacher._setTaskScope('range')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast);background:transparent;color:var(--text-3);box-shadow:none;font-family:inherit;">Date Range</button>
                </div>
              </div>

              <div id="taskRecurrenceHint" style="display:none;margin-bottom:0.75rem;padding:0.5rem 0.75rem;background:var(--accent-subtle);border:1px solid var(--accent-border);border-radius:var(--r-md);font-size:var(--text-xs);color:var(--accent-text);line-height:1.6;"></div>

              <div id="taskAssignToWrap" style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Assign to</label>
                <div style="display:flex;background:var(--bg-muted);border:1px solid var(--border);border-radius:var(--r-md);padding:3px;gap:3px;">
                  <button id="taskAssignAll" onclick="Teacher._setAssignScope('all')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast),box-shadow var(--t-fast);background:var(--bg-base);color:var(--text-1);box-shadow:var(--shadow-xs);font-family:inherit;">All</button>
                  <button id="taskAssignClass" onclick="Teacher._setAssignScope('class')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast);background:transparent;color:var(--text-3);box-shadow:none;font-family:inherit;">By Class</button>
                  <button id="taskAssignStudent" onclick="Teacher._setAssignScope('student')"
                          style="flex:1;padding:0.375rem 0.25rem;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:5px;transition:background var(--t-fast),color var(--t-fast);background:transparent;color:var(--text-3);box-shadow:none;font-family:inherit;">By Student</button>
                </div>
              </div>

              <div id="taskTargetClassWrap" style="display:none;margin-bottom:0.75rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Class</label>
                <select id="taskTargetClass" onchange="Teacher._onTaskTargetChange()"></select>
              </div>

              <div id="taskTargetStudentWrap" style="display:none;margin-bottom:0.75rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Student</label>
                <select id="taskTargetStudent" onchange="Teacher._onTaskTargetChange()"></select>
              </div>

              <div id="taskExamClassWrap" style="display:none;margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Questions from <span style="font-weight:400;text-transform:none;color:var(--text-4);">— a class opened to this class</span>
                </label>
                <select id="taskExamClass" onchange="Teacher._onTaskTargetChange()"></select>
                <p id="taskExamClassHint" style="font-size:var(--text-xs);color:var(--text-4);margin-top:.25rem;"></p>
              </div>

              <label style="display:flex;align-items:center;gap:0.625rem;margin-bottom:0.875rem;cursor:pointer;padding:0.625rem 0.75rem;border-radius:var(--r-md);border:1px solid var(--border);background:var(--bg-base);">
                <input type="checkbox" id="tasksActive" style="width:1rem;height:1rem;accent-color:var(--accent);flex-shrink:0;cursor:pointer;" />
                <div>
                  <span style="font-size:var(--text-sm);font-weight:500;color:var(--text-1);">Active</span>
                  <span style="display:block;font-size:var(--text-xs);color:var(--text-3);margin-top:1px;">Students only see this task when Active is on</span>
                </div>
              </label>

              <div style="margin-bottom:0.75rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Task Title</label>
                <input type="text" id="tasksTitle" placeholder="e.g. Term 2 Coaching Programme" />
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Session &amp; Term <span style="font-weight:400;text-transform:none;color:var(--text-4);">— which questions this task uses</span>
                </label>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                  <select id="taskSession" style="flex:2;min-width:150px;" onchange="Teacher._onTaskPeriodChange()"></select>
                  <select id="taskTerm" style="flex:1;min-width:110px;" onchange="Teacher._onTaskPeriodChange()"></select>
                </div>
                <p id="taskPeriodHint" style="font-size:var(--text-xs);color:var(--text-4);margin-top:.25rem;"></p>
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Message for Students</label>
                <textarea id="tasksMessage" placeholder="Instructions or motivation..." style="height:4rem;resize:vertical;"></textarea>
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Exam Duration <span style="font-weight:400;text-transform:none;color:var(--text-4);">— for this task</span>
                </label>
                <select id="taskDurationMs">
                  <option value="">Use default (2 hours)</option>
                  <option value="1800000">30 minutes</option>
                  <option value="2700000">45 minutes</option>
                  <option value="3600000">1 hour</option>
                  <option value="5400000">1 hour 30 minutes</option>
                  <option value="7200000">2 hours (default)</option>
                  <option value="9000000">2 hours 30 minutes</option>
                  <option value="10800000">3 hours</option>
                </select>
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Camera Proctoring <span style="font-weight:400;text-transform:none;color:var(--text-4);">— students must turn on their camera</span>
                </label>
                <select id="taskProctorMode" onchange="var w=document.getElementById('taskProctorIntervalWrap');if(w)w.style.display=this.value==='photo'?'':'none';">
                  <option value="off">Off (no camera)</option>
                  <option value="video">Record video for the whole exam</option>
                  <option value="photo">Take photos at intervals</option>
                </select>
                <div id="taskProctorIntervalWrap" style="display:none;margin-top:.5rem;">
                  <select id="taskProctorInterval">
                    <option value="30">Photo about every 30 seconds</option>
                    <option value="60" selected>Photo about every 1 minute</option>
                    <option value="120">Photo about every 2 minutes</option>
                    <option value="300">Photo about every 5 minutes</option>
                  </select>
                </div>
                <p style="font-size:var(--text-xs);color:var(--text-4);margin-top:.25rem;">Students see their live camera in the exam and are told they are being recorded. Media is saved to Backblaze and shown on each result.</p>
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Screen Capture <span style="font-weight:400;text-transform:none;color:var(--text-4);">— students must share their entire screen</span>
                </label>
                <select id="taskScreenMode" onchange="var w=document.getElementById('taskScreenIntervalWrap');if(w)w.style.display=this.value==='shots'?'':'none';var u=document.getElementById('taskScreenUnsupportedWrap');if(u)u.style.display=this.value==='off'?'none':'';">
                  <option value="off">Off (no screen capture)</option>
                  <option value="shots">Screenshots at intervals</option>
                  <option value="video">Screen video for the whole exam</option>
                </select>
                <div id="taskScreenIntervalWrap" style="display:none;margin-top:.5rem;">
                  <select id="taskScreenInterval">
                    <option value="15">Screenshot about every 15 seconds</option>
                    <option value="30" selected>Screenshot about every 30 seconds</option>
                    <option value="60">Screenshot about every 1 minute</option>
                    <option value="120">Screenshot about every 2 minutes</option>
                  </select>
                </div>
                <div id="taskScreenUnsupportedWrap" style="display:none;margin-top:.5rem;">
                  <label style="display:block;font-size:var(--text-xs);color:var(--text-3);margin-bottom:.25rem;">If a student's device can't share its screen</label>
                  <select id="taskScreenUnsupported">
                    <option value="block" selected>Block exam</option>
                    <option value="camera">Allow with camera only</option>
                  </select>
                </div>
                <p style="font-size:var(--text-xs);color:var(--text-4);margin-top:.25rem;">Most phones and tablets (iPhone/iPad, most Android browsers) cannot share their screen. Students are told what is captured before they begin. Screen media can be viewed only by you.</p>
              </div>

              <div id="taskDateConfigArea"></div>

              <div id="taskRecurringSubjectsWrap" style="display:none;margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">
                  Subject Restrictions <span style="font-weight:400;text-transform:none;color:var(--text-4);">— per day of week</span>
                </label>
                <div id="taskRecurringSubjectsList"></div>
              </div>

              <div style="display:flex;gap:0.5rem;padding-top:0.875rem;border-top:1px solid var(--border);">
                <button id="saveTasksBtn" onclick="Teacher.saveTasksConfig()" class="btn bg-green-600 hover:bg-green-700" style="flex:1;justify-content:center;font-size:var(--text-sm);">
                  Save &amp; Apply
                </button>
                <button id="cancelTaskEditBtn" onclick="Teacher.cancelTaskEdit()" class="btn" style="display:none;font-size:var(--text-sm);white-space:nowrap;">Cancel</button>
              </div>
              <p style="font-size:var(--text-xs);color:var(--text-4);margin-top:.375rem;">Students see all tasks in a week as one, and tasks on the same day become one exam. To change a task, use its Edit button below.</p>
            </div>

            <div class="glass-dark" style="padding:1.25rem;border-radius:var(--r-lg);">
              <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:1rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                <div style="width:6px;height:6px;border-radius:50%;background:var(--danger);flex-shrink:0;"></div>
                <h3 style="font-size:var(--text-base);font-weight:600;color:var(--text-1);">Private Message</h3>
              </div>

              <div style="margin-bottom:0.75rem;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.375rem;">
                  <label style="font-size:var(--text-xs);font-weight:500;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;">Recipients</label>
                  <div style="display:flex;background:var(--bg-muted);border:1px solid var(--border);border-radius:var(--r-sm);padding:2px;gap:2px;">
                    <button id="msgModeSingle" onclick="Teacher._setMsgMode('single')"
                            style="padding:2px 9px;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:4px;font-family:inherit;transition:background var(--t-fast),color var(--t-fast),box-shadow var(--t-fast);background:var(--bg-base);color:var(--text-1);box-shadow:var(--shadow-xs);">Single</button>
                    <button id="msgModeMulti" onclick="Teacher._setMsgMode('multi')"
                            style="padding:2px 9px;font-size:var(--text-xs);font-weight:500;cursor:pointer;border:none;border-radius:4px;font-family:inherit;transition:background var(--t-fast),color var(--t-fast);background:transparent;color:var(--text-3);">Multiple</button>
                  </div>
                </div>
                <div id="msgSingleWrap">
                  <select id="msgStudent"><option value="">Select a student...</option></select>
                </div>
                <div id="msgMultiWrap" style="display:none;">
                  <input id="msgStudentSearch" type="text" placeholder="Search students..." oninput="Teacher._filterMsgStudents()" style="margin-bottom:0.375rem;" />
                  <div id="msgStudentList" style="max-height:160px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--r-md);background:var(--bg-base);"></div>
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:0.375rem;">
                    <span id="msgSelectedCount" style="font-size:var(--text-xs);color:var(--text-3);">0 selected</span>
                    <div style="display:flex;gap:0.375rem;align-items:center;">
                      <button onclick="Teacher._selectAllMsgStudents()" style="font-size:var(--text-xs);font-weight:500;color:var(--accent);background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">Select all</button>
                      <span style="color:var(--border-strong);">·</span>
                      <button onclick="Teacher._clearMsgStudents()" style="font-size:var(--text-xs);font-weight:500;color:var(--text-3);background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">Clear</button>
                    </div>
                  </div>
                </div>
              </div>

              <div style="margin-bottom:0.75rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Message</label>
                <textarea id="msgText" placeholder="Write your private message..." style="height:6rem;resize:vertical;"></textarea>
              </div>

              <div style="margin-bottom:0.875rem;">
                <label style="display:block;font-size:var(--text-xs);font-weight:500;color:var(--text-3);margin-bottom:0.375rem;text-transform:uppercase;letter-spacing:.04em;">Expires after</label>
                <select id="msgDuration">
                  <option value="3600000">1 hour</option>
                  <option value="86400000">1 day</option>
                  <option value="172800000">2 days</option>
                  <option value="259200000">3 days</option>
                  <option value="604800000">1 week</option>
                  <option value="1209600000">2 weeks</option>
                  <option value="2592000000">30 days</option>
                </select>
              </div>

              <div style="padding-top:0.875rem;border-top:1px solid var(--border);">
                <button id="sendMsgBtn" onclick="Teacher.sendPrivateMessage()" class="btn bg-red-600 hover:bg-red-700" style="width:100%;justify-content:center;font-size:var(--text-sm);">
                  Send Private Message
                </button>
              </div>
            </div>

          </div>
        </div>

        <div id="teacher-studyroom" class="teacher-tab hidden"></div>
        <div id="teacher-push" class="teacher-tab hidden">
          <div id="vtxTeacherAlertsPanel"></div>
          <div id="vtxTeacherPushPanel"></div>
        </div>
        <div id="teacher-storage" class="teacher-tab hidden"></div>
        <div id="teacher-timetable" class="teacher-tab hidden"></div>
        <div id="teacher-questions" class="teacher-tab hidden"></div>
        <div id="teacher-skills" class="teacher-tab hidden"></div>
        <div id="teacher-history" class="teacher-tab hidden"></div>
        <div id="teacher-games" class="teacher-tab hidden">
          <div style="display:flex;gap:.375rem;margin-bottom:1rem;flex-wrap:wrap;">
            <button onclick="Teacher._showGamesSubTab('stats')" id="gamesSubTabStats" class="btn" style="font-size:var(--text-xs);">Game Stats</button>
            <button onclick="Teacher._showGamesSubTab('access')" id="gamesSubTabAccess" class="btn bg-gray-500" style="font-size:var(--text-xs);">Game Access</button>
          </div>
          <div id="teacherGameStatsContainer"></div>
          <div id="teacherGameRestrictionsContainer" class="hidden"></div>
        </div>
        <div id="teacher-activity" class="teacher-tab hidden"></div>
        <div id="teacher-groups" class="teacher-tab hidden"></div>
        <div id="teacher-dm" class="teacher-tab hidden"></div>

      </div>
    </div>`;

  _injectTeacherNavStyles();

  _startGlobalStudentCache();
  showTab('students');
}

function showTab(tab) {
  // Live meetings open as their own full screen; the dashboard tab underneath stays as it was.
  if (tab === 'live') { if (window.Meet) Meet.open(); return; }
     const ALL_TABS = ['approvals','students','results','schools','tasks','studyroom','games','questions','timetable','activity','groups','chat','dm','push','storage','skills','history'];

  ALL_TABS.forEach(t => {
    const el  = document.getElementById(`teacher-${t}`);
    const btn = document.getElementById(`tab-${t}`);

    if (el) {
      if ((t === 'dm' || t === 'groups' || t === 'activity' || t === 'approvals') && t !== tab) {
        el.innerHTML = '';
      }
      el.classList.toggle('hidden', t !== tab);
    }

    if (btn) {
      btn.classList.toggle('is-active', t === tab);
    }
  });

  // Slide the indicator to the active button
  _moveNavIndicator(tab);

  // Scroll active button into view on narrow screens
  const activeBtn = document.getElementById(`tab-${tab}`);
  if (activeBtn) {
    activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  // Clean up game stats listener when leaving games tab
  if (tab !== 'games' && typeof window._teacherGameStatsCleanup === 'function') {
    window._teacherGameStatsCleanup();
  }

  if (tab === 'approvals') {
    if (window.ActivityLog && typeof ActivityLog.renderApprovalsPanel === 'function') {
      ActivityLog.renderApprovalsPanel('teacher-approvals');
    }
    return;
  }
  if (tab === 'dm')        { DM.openTeacherInbox();       return; }
  if (tab === 'chat')      { Chat.openPublicChat();        return; }
  if (tab === 'studyroom') { StudyRoom.openForTeacher();   return; }
  if (tab === 'groups')    { GroupChat.openForTeacher();   return; }
  if (tab === 'games') {
    if (typeof window._teacherGameStatsCleanup === 'function') {
      window._teacherGameStatsCleanup();
    }
    _showGamesSubTab('stats');
    return;
  }
  if (tab === 'questions') { if (window.QuestionManager) QuestionManager.render('teacher-questions'); return; }
  if (tab === 'skills')    { if (window.SkillsManager) SkillsManager.render('teacher-skills'); return; }
  if (tab === 'history')   { if (window.ExamHistory) ExamHistory.renderAdmin('teacher-history'); return; }
  if (tab === 'timetable') { _loadTimetableManager();                        return; }
  if (tab === 'activity')  { _loadActivityLog();                             return; }
  if (tab === 'push')      { TeacherPush.renderAlertsPanel('vtxTeacherAlertsPanel'); TeacherPush.renderPushPanel('vtxTeacherPushPanel'); return; }
  if (tab === 'storage')   {
    var storageContainer = document.getElementById('teacher-storage');
    if (storageContainer && window.Storage) {
      storageContainer.innerHTML = '';
      Storage.renderTeacherStoragePanel('teacher-storage');
    }
    return;
  }
  if (tab === 'students')  _loadStudents();
  if (tab === 'results')   _loadResults();
  if (tab === 'schools')   _loadSchools();
  if (tab === 'tasks')     _loadTasksManager();
}

function _moveNavIndicator(tab) {
  const nav = document.getElementById('vtxTeacherNav');
  const ind = document.getElementById('vtxNavIndicator');
  if (!nav || !ind) return;

  if (tab) _moveNavIndicator._tab = tab;
  const current = _moveNavIndicator._tab;
  const btn = current ? document.getElementById(`tab-${current}`) : null;
  if (!btn) return;

  // Position relative to the nav strip, accounting for how far it is scrolled.
  const navRect = nav.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  ind.style.left  = (btnRect.left - navRect.left + nav.scrollLeft - nav.clientLeft) + 'px';
  ind.style.width = btnRect.width + 'px';

  // Colour for special tabs
  ind.className = 'vtx-td-nav-indicator';
  if (current === 'chat') ind.classList.add('for-chat');
  if (current === 'dm')   ind.classList.add('for-dm');

  // Re-position the pill whenever the tab buttons change size
  // (e.g. the red Approvals badge appears, fonts load, screen resizes).
  if (!nav._vtxObserved) {
    nav._vtxObserved = true;
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => _moveNavIndicator());
      ro.observe(nav);
      nav.querySelectorAll('.vtx-td-navitem').forEach(b => ro.observe(b));
    }
    window.addEventListener('resize', () => _moveNavIndicator());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => _moveNavIndicator());
    }
  }
}

function _showGamesSubTab(sub) {
  const statsBtn   = document.getElementById('gamesSubTabStats');
  const accessBtn  = document.getElementById('gamesSubTabAccess');
  const statsPane  = document.getElementById('teacherGameStatsContainer');
  const accessPane = document.getElementById('teacherGameRestrictionsContainer');
  if (!statsPane || !accessPane) return;

  if (sub === 'access') {
    if (statsBtn)  { statsBtn.className  = 'btn bg-gray-500'; }
    if (accessBtn) { accessBtn.className = 'btn'; }
    statsPane.classList.add('hidden');
    accessPane.classList.remove('hidden');
    if (typeof window._teacherGameStatsCleanup === 'function') {
      window._teacherGameStatsCleanup();
    }
    Game.renderTeacherGameRestrictions('teacherGameRestrictionsContainer');
  } else {
    if (accessBtn) { accessBtn.className = 'btn bg-gray-500'; }
    if (statsBtn)  { statsBtn.className  = 'btn'; }
    accessPane.classList.add('hidden');
    statsPane.classList.remove('hidden');
    Game.renderTeacherGameStats('teacherGameStatsContainer');
  }
}

  /* ── Students directory ─────────────────────────────────────────────────
     One live listener feeds an in-memory list. Search, filters, sorting and
     "Show more" all work on that list, so they are instant and cost no reads. */
  const STU_PAGE = 30;
  const _stu = { all: [], q: '', school: '', cls: '', sort: 'name', admin: false, shown: STU_PAGE, ready: false };

  function _stuInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(w => /[A-Za-z\u00C0-\uFFFF]/.test(w));
    return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }
  function _stuHue(str) {
    let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360; return h;
  }
  function _stuTime(s) {
    const c = s.createdAt;
    if (!c) return 0;
    return c.toMillis ? c.toMillis() : (c.toDate ? c.toDate().getTime() : new Date(c).getTime() || 0);
  }
  function _stuFiltered() {
    const q = _stu.q.trim().toLowerCase();
    let list = _stu.all.filter(s =>
      (!_stu.school || s._school === _stu.school) &&
      (!_stu.cls || (s.class || '') === _stu.cls) &&
      (!_stu.admin || s.isAdmin) &&
      (!q || (s.name || '').toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q) ||
             String(s.admissionNo || '').toLowerCase().includes(q)));
    const nat = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { numeric: true, sensitivity: 'base' });
    const by = {
      name:   (a, b) => nat(a.name, b.name),
      new:    (a, b) => _stuTime(b) - _stuTime(a),
      class:  (a, b) => nat(a.class, b.class) || nat(a.name, b.name),
      school: (a, b) => nat(a._school, b._school) || nat(a.name, b.name)
    }[_stu.sort] || ((a, b) => 0);
    return list.sort(by);
  }

  function _stuFillSelects() {
    const sch = document.getElementById('stuSchool'), cls = document.getElementById('stuClass');
    if (!sch || !cls) return;
    const schools = [...new Set(_stu.all.map(s => s._school))].sort((a, b) => a.localeCompare(b));
    const classes = [...new Set(_stu.all.map(s => s.class || '').filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (_stu.school && !schools.includes(_stu.school)) _stu.school = '';
    if (_stu.cls && !classes.includes(_stu.cls)) _stu.cls = '';
    sch.innerHTML = '<option value="">All schools</option>' + schools.map(x => `<option value="${_esc(x)}"${x === _stu.school ? ' selected' : ''}>${_esc(x)}</option>`).join('');
    cls.innerHTML = '<option value="">All classes</option>' + classes.map(x => `<option value="${_esc(x)}"${x === _stu.cls ? ' selected' : ''}>${_esc(x)}</option>`).join('');
  }

  function _stuRowHTML(s) {
    const joined = _stuTime(s) ? new Date(_stuTime(s)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    const hue = _stuHue(s.name || s.id);
    const name = s.name || 'Unnamed student';
    return `
      <div class="vtx-stu-row vtx-stu-click" role="listitem" tabindex="0" data-uid="${_esc(s.id)}" aria-label="Open details for ${_esc(name)}">
        <div class="vtx-stu-who">
          <button type="button" class="vtx-stu-av" data-vtx-av="${_esc(s.id)}" data-av-uid="${_esc(s.id)}" data-av-name="${_esc(name)}"
                  style="--h:${hue}" title="View photo" aria-label="View profile photo of ${_esc(name)}">${_esc(_stuInitials(s.name))}</button>
          <span class="vtx-stu-id">
            <span class="vtx-stu-name">${_esc(name)}${s.isAdmin ? '<span class="vtx-stu-badge">Admin</span>' : ''}</span>
            <span class="vtx-stu-email">${_esc(s.email || 'No email')}</span>
          </span>
        </div>
        <div class="vtx-stu-meta">${_esc([s.class, s._school, s.admissionNo].filter(Boolean).join(' · ') || '—')}<span> · Joined ${joined}</span></div>
        <div class="vtx-stu-cell vtx-stu-class" data-label="Class">${_esc(s.class || '—')}</div>
        <div class="vtx-stu-cell vtx-stu-school" data-label="School">${_esc(s._school)}</div>
        <div class="vtx-stu-cell vtx-stu-adm" data-label="Adm. no.">${s.admissionNo ? _esc(s.admissionNo) : '—'}</div>
        <div class="vtx-stu-cell vtx-stu-joined" data-label="Joined">${joined}</div>
        <div class="vtx-stu-btns">
          <button class="teacher-toggle-admin vtx-stu-ib${s.isAdmin ? ' is-on' : ''}" data-uid="${_esc(s.id)}" data-name="${_esc(s.name)}"
                  data-is-admin="${s.isAdmin ? 'true' : 'false'}" title="${s.isAdmin ? 'Remove admin access' : 'Make admin'}"
                  aria-label="${s.isAdmin ? 'Remove admin access for' : 'Make admin:'} ${_esc(s.name)}" aria-pressed="${s.isAdmin ? 'true' : 'false'}">
            ${s.isAdmin ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.5 14.9 8.7 21.5 9.5 16.6 14 17.9 20.6 12 17.3 6.1 20.6 7.4 14 2.5 9.5 9.1 8.7"/></svg>' : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.5 14.9 8.7 21.5 9.5 16.6 14 17.9 20.6 12 17.3 6.1 20.6 7.4 14 2.5 9.5 9.1 8.7"/></svg>'}</button>
          <button class="teacher-edit-student vtx-stu-ib" data-uid="${_esc(s.id)}" title="Edit student" aria-label="Edit ${_esc(s.name)}">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
          <button class="teacher-delete-student vtx-stu-ib vtx-stu-del" data-uid="${_esc(s.id)}" title="Delete student" aria-label="Delete ${_esc(s.name)}">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
        </div>
      </div>`;
  }

  function _renderStudents() {
    const container = document.getElementById('studentsList');
    if (!container) return;
    const sum = document.getElementById('stuSummary');
    const total = _stu.all.length;
    if (sum) {
      const nSchools = new Set(_stu.all.map(s => s._school)).size;
      const nAdmins = _stu.all.filter(s => s.isAdmin).length;
      sum.textContent = total
        ? `${total} student${total === 1 ? '' : 's'} · ${nSchools} school${nSchools === 1 ? '' : 's'}${nAdmins ? ` · ${nAdmins} admin${nAdmins === 1 ? '' : 's'}` : ''}`
        : 'No students yet';
    }
    const chips = document.getElementById('stuChips');
    if (chips) {
      chips.innerHTML = `<button type="button" class="vtx-stu-chip${_stu.admin ? ' is-on' : ''}" id="stuAdminChip" aria-pressed="${_stu.admin}">Admins only</button>` +
        ((_stu.q || _stu.school || _stu.cls || _stu.admin) ? `<button type="button" class="vtx-stu-clear" id="stuClear">Clear filters</button>` : '');
    }
    if (!total) {
      container.innerHTML = `<div class="vtx-stu-empty"><i class="ph ph-users-three"></i><p>No students registered yet</p><span>Students appear here after they sign up and are approved.</span></div>`;
      return;
    }
    const list = _stuFiltered();
    if (!list.length) {
      container.innerHTML = `<div class="vtx-stu-empty"><i class="ph ph-magnifying-glass"></i><p>No students match</p><span>Try a different name, or clear the filters.</span></div>`;
      return;
    }
    const visible = list.slice(0, _stu.shown);
    container.innerHTML = `
      <div class="vtx-stu-table" role="list">
        <div class="vtx-stu-row vtx-stu-th" aria-hidden="true">
          <div>Student</div><div>Class</div><div>School</div><div>Adm. no.</div><div>Joined</div><div></div>
        </div>
        ${visible.map(_stuRowHTML).join('')}
      </div>
      <div class="vtx-pager">
        <span class="vtx-pager-count">Showing ${visible.length} of ${list.length}</span>
        ${visible.length < list.length ? `<button type="button" class="vtx-pager-btn" id="stuMoreBtn">Show ${Math.min(STU_PAGE, list.length - visible.length)} more</button>` : ''}
      </div>`;
  }

  function _stuBind() {
    const root = document.getElementById('teacher-students');
    if (!root || root._vtxBound) return;
    root._vtxBound = true;
    let t;
    root.addEventListener('input', e => {
      if (e.target.id !== 'stuSearch') return;
      clearTimeout(t);
      const v = e.target.value;
      t = setTimeout(() => { _stu.q = v; _stu.shown = STU_PAGE; _renderStudents(); }, 120);
    });
    root.addEventListener('change', e => {
      const id = e.target.id;
      if (id === 'stuSchool') _stu.school = e.target.value;
      else if (id === 'stuClass') _stu.cls = e.target.value;
      else if (id === 'stuSort') _stu.sort = e.target.value;
      else return;
      _stu.shown = STU_PAGE; _renderStudents();
    });
    root.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('vtx-stu-click')) {
        e.preventDefault(); _openStudentModal(e.target.dataset.uid);
      }
    });
    root.addEventListener('click', e => {
      const rowEl = e.target.closest('.vtx-stu-click');
      if (rowEl && !e.target.closest('button, a, input, select')) { _openStudentModal(rowEl.dataset.uid); return; }
      const av = e.target.closest('.vtx-stu-av');
      if (av) {
        if (window.VtxAvatar && VtxAvatar.view) VtxAvatar.view({ uid: av.dataset.avUid }, av.dataset.avName || 'Profile photo', _stuInitials(av.dataset.avName));
        return;
      }
      if (e.target.closest('#stuMoreBtn')) { _stu.shown += STU_PAGE; _renderStudents(); return; }
      if (e.target.closest('#stuAdminChip')) { _stu.admin = !_stu.admin; _stu.shown = STU_PAGE; _renderStudents(); return; }
      if (e.target.closest('#stuClear')) {
        _stu.q = ''; _stu.school = ''; _stu.cls = ''; _stu.admin = false; _stu.shown = STU_PAGE;
        const si = document.getElementById('stuSearch'); if (si) si.value = '';
        _stuFillSelects(); _renderStudents();
      }
    });
  }

  /* ── Student details modal ──────────────────────────────────────────────
     Opens when a row is clicked. Profile data comes from the list already in memory
     (and stays live); the exam history is read once on open and kept for 2 minutes. */
  const _stuHist = {};
  const _stuM = { uid: null, period: '', all: false };

  function _stuDate(ms) { return ms ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; }
  function _stuLoadHistory(uid, name) {
    const hit = _stuHist[uid];
    if (hit && Date.now() - hit.at < 120000) return Promise.resolve(hit.rows);
    return (async () => {
      let snap = await Db().collection('results').where('uid', '==', uid).get();
      if (snap.empty && name) snap = await Db().collection('results').where('name', '==', name).get();
      const rows = snap.docs.map(_slimResult).sort((a, b) => (b.data.ts || 0) - (a.data.ts || 0));
      _stuHist[uid] = { at: Date.now(), rows };
      return rows;
    })();
  }

  function _stuInfo(label, value, opts) {
    const o = opts || {};
    const empty = value === undefined || value === null || value === '';
    return `<div class="vtx-sd-item">
      <dt>${_esc(label)}</dt>
      <dd${empty ? ' class="is-empty"' : ''}>${empty ? 'Not set' : _esc(value)}${(!empty && o.copy)
        ? `<button type="button" class="vtx-sd-copy" data-copy="${_esc(value)}" data-label="${_esc(label)}" data-tip="Copied" aria-label="Copy ${_esc(label)}" title="Copy">
             <span class="vtx-sd-ico vtx-sd-ico-copy"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span>
             <span class="vtx-sd-ico vtx-sd-ico-done"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></button>` : ''}</dd>
    </div>`;
  }

  /* ── "Other details": any stored field that has no dedicated place above ──
     Shown in plain words: friendly labels, Yes/No for true/false, readable dates.
     Technical fields (tokens, push subscriptions, nested settings) are never shown. */
  const _STU_FIELD_LABELS = {
    isOnline: 'Online now',
    lastSeen: 'Last seen',
    approvedAt: 'Approved on',
    dmPushEnabled: 'Teacher message alerts'
  };
  const _STU_FIELD_HIDDEN = /token|subscription|endpoint|p256dh|secret|password|passcode|vapid|api_?key|fcm|^auth$|^uid$|^_/i;
  const _STU_ONLINE_WINDOW_MS = 90000;

  function _stuToMs(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.toDate === 'function') return v.toDate().getTime();
    if (v instanceof Date) return v.getTime();
    if (typeof v === 'object' && typeof v.seconds === 'number') return v.seconds * 1000;
    return null;
  }
  function _stuDateTime(ms) {
    if (!ms || isNaN(ms)) return '';
    return new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function _stuFieldLabel(key) {
    if (_STU_FIELD_LABELS[key]) return _STU_FIELD_LABELS[key];
    const words = String(key).replace(/[_\-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim().toLowerCase().split(/\s+/);
    const caps = { id: 'ID', url: 'URL', dob: 'date of birth', no: 'no.' };
    const text = words.map(w => caps[w] || w).join(' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  /* Returns the text to show, or null when the field should not be shown at all. */
  function _stuFieldValue(key, v, st) {
    if (v === null || v === undefined || v === '') return null;
    if (key === 'isOnline' && typeof v === 'boolean') {
      const seen = _stuToMs(st.lastSeen);
      return v && (seen === null || Date.now() - seen <= _STU_ONLINE_WINDOW_MS) ? 'Yes' : 'No';
    }
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    const ms = _stuToMs(v);
    if (ms !== null) return _stuDateTime(ms) || null;
    if (typeof v === 'number') {
      if (v > 1e12 && /(at|time|seen|date|ts)$/i.test(key)) return _stuDateTime(v) || null;
      return v.toLocaleString();
    }
    if (typeof v === 'string') {
      const t = v.trim();
      if (!t) return null;
      if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true' ? 'Yes' : 'No';
      if (/^\d{4}-\d{2}-\d{2}T/.test(t)) { const d = Date.parse(t); return isNaN(d) ? t : _stuDateTime(d); }
      if (/^\d{4}-\d{2}-\d{2}$/.test(t)) { const d = new Date(t + 'T00:00:00').getTime(); return isNaN(d) ? t : _stuDate(d); }
      return t;
    }
    if (Array.isArray(v)) {
      const items = v.filter(x => typeof x === 'string' || typeof x === 'number').map(String).filter(Boolean);
      return items.length && items.length === v.length ? items.join(', ') : null;
    }
    return null;   // nested objects are settings or technical data
  }
  function _stuOtherDetails(st, shownKeys) {
    const known = Object.keys(_STU_FIELD_LABELS);
    return Object.keys(st)
      .filter(k => !shownKeys.includes(k) && !_STU_FIELD_HIDDEN.test(k))
      .map(k => ({ key: k, label: _stuFieldLabel(k), value: _stuFieldValue(k, st[k], st) }))
      .filter(f => f.value !== null)
      .sort((a, b) => {
        const ia = known.indexOf(a.key), ib = known.indexOf(b.key);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        return a.label.localeCompare(b.label);
      });
  }

  /* ── Copy buttons: copy, then morph into a tick with a ring pulse and a small "Copied" tag ── */
  function _stuCopyText(text) {
    const legacy = () => new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove();
      ok ? resolve() : reject(new Error('copy failed'));
    });
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(legacy);
    return legacy();
  }
  function _stuCopyState(btn, ok, ms, resumed) {
    clearTimeout(btn._vtxT);
    btn.classList.remove('is-copied', 'is-failed', 'is-resumed');
    void btn.offsetWidth;                                   // lets a quick second click replay the animation
    btn.classList.add(ok ? 'is-copied' : 'is-failed');
    if (resumed) btn.classList.add('is-resumed');           // panel was redrawn mid-animation: show the end state only
    btn.dataset.tip = ok ? 'Copied' : 'Could not copy';
    btn.setAttribute('aria-label', ok ? 'Copied' : 'Could not copy');
    btn._vtxT = setTimeout(() => {
      btn.classList.remove('is-copied', 'is-failed', 'is-resumed');
      btn.setAttribute('aria-label', 'Copy ' + (btn.dataset.label || ''));
    }, ms);
  }
  function _stuCopyClick(btn) {
    const value = btn.dataset.copy;
    _stuCopyText(value).then(() => true, () => false).then(ok => {
      _stuM.flash = { uid: _stuM.uid, value, label: btn.dataset.label, ok, until: Date.now() + 1600 };
      _stuCopyState(btn, ok, 1600);
    });
  }

  function _stuHistoryHTML(rows) {
    if (rows === null) return `<div class="vtx-sd-skel">${_sk('100%', '58px')}${_sk('100%', '58px')}${_sk('100%', '58px')}</div>`;
    if (rows === 'error') return `<p class="vtx-sd-note" style="color:var(--danger);">Couldn't load exam history. Close and reopen to try again.</p>`;
    if (!rows.length) return `<p class="vtx-sd-note">This student hasn't taken any exam yet.</p>`;
    const periods = [];
    rows.forEach(r => { const p = _periodOf(r.data); if (p.has && !periods.includes(p.label)) periods.push(p.label); });
    const list = _stuM.period ? rows.filter(r => _periodOf(r.data).label === _stuM.period) : rows;
    const shown = _stuM.all ? list : list.slice(0, 5);
    const avg = list.length ? Math.round(list.reduce((a, r) => a + (r.data.percentage || 0), 0) / list.length) : 0;
    return `
      <div class="vtx-sd-histbar">
        <span class="vtx-sd-note" style="margin:0;">${list.length} exam${list.length === 1 ? '' : 's'} · average ${avg}%</span>
        ${periods.length > 1 ? `<select id="stuModalPeriod" class="vtx-stu-select" style="height:34px;max-width:210px;" aria-label="Filter exams by session and term">
          <option value="">All sessions</option>${periods.map(l => `<option value="${_esc(l)}"${l === _stuM.period ? ' selected' : ''}>${_esc(l)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="vtx-sd-hist">
        ${shown.map(r => {
          const d = r.data, pct = d.percentage || 0;
          const col = d.grade === 'A' ? 'var(--success)' : d.grade === 'B' ? 'var(--info)' : (d.grade === 'C' || d.grade === 'D') ? 'var(--warning)' : 'var(--danger)';
          return `<button type="button" class="vtx-sd-exam" data-result="${_esc(r.id)}" ${d.hasDetail ? '' : 'title="No per-question detail for this result"'}>
            <span class="vtx-sd-score" style="color:${col}"><b>${pct}%</b><i>${_esc(d.grade || '?')}</i></span>
            <span class="vtx-sd-exinfo">
              <span class="vtx-sd-exline">${_periodChipHTML(d)}<span class="vtx-sd-date">${_stuDate(d.ts)}</span></span>
              <span class="vtx-sd-subj">${(d.subjects || []).map(x => `${_esc(x)} ${d.scores?.[x] || 0}%`).join(' · ') || '—'}</span>
            </span>
            <span class="vtx-sd-go" aria-hidden="true">›</span></button>`;
        }).join('') || '<p class="vtx-sd-note">No exams in this session.</p>'}
      </div>
      ${list.length > 5 ? `<button type="button" class="vtx-pager-btn" id="stuModalMore" style="margin-top:.625rem;width:100%;">${_stuM.all ? 'Show fewer' : `Show all ${list.length}`}</button>` : ''}`;
  }

  function _stuModalBody(st, rows) {
    const name = st.name || 'Unnamed student';
    const hue = _stuHue(name || st.id);
    const done = st.coachingCompleted ? Object.keys(st.coachingCompleted).length : 0;
    const weak = Array.isArray(st.weakSubjects) ? st.weakSubjects : [];
    const shownKeys = ['name','email','class','school','admissionNo','isAdmin','createdAt','timetableGroup','studyStreak','lastActiveDate','lastExamPercentage','weakSubjects','totalExamsCompleted','coachingCompleted','coachingCompletedDocs','id','_school'];
    const extras = _stuOtherDetails(st, shownKeys).map(f => _stuInfo(f.label, f.value));
    const list = rows && rows !== 'error' ? rows : [];
    const taken = rows && rows !== 'error' ? rows.length : (st.totalExamsCompleted || 0);
    const avg = list.length ? Math.round(list.reduce((a, r) => a + (r.data.percentage || 0), 0) / list.length) : null;
    const latest = list.length ? list[0].data.percentage : (typeof st.lastExamPercentage === 'number' ? st.lastExamPercentage : null);
    const stat = (v, l) => `<div class="vtx-sd-stat"><b>${v}</b><span>${l}</span></div>`;
    return `
      <div class="vtx-sd-head">
        <button type="button" class="vtx-stu-av vtx-sd-av" data-vtx-av="${_esc(st.id)}" data-av-uid="${_esc(st.id)}" data-av-name="${_esc(name)}"
                style="--h:${hue}" aria-label="View profile photo of ${_esc(name)}" title="View photo">${_esc(_stuInitials(name))}</button>
        <div class="vtx-sd-who">
          <h2 id="stuModalTitle">${_esc(name)}${st.isAdmin ? '<span class="vtx-stu-badge">Admin</span>' : ''}</h2>
          <p>${_esc([st.class, st._school].filter(Boolean).join(' · ') || '—')}</p>
          <p class="vtx-sd-email">${_esc(st.email || 'No email')}</p>
        </div>
        <button type="button" class="vtx-sd-x" id="stuModalClose" aria-label="Close">×</button>
      </div>
      <div class="vtx-sd-actions">
        <button type="button" class="teacher-edit-student btn bg-blue-600 hover:bg-blue-700" data-uid="${_esc(st.id)}" style="font-size:var(--text-sm);">Edit</button>
        <button type="button" class="teacher-toggle-admin btn bg-gray-500" data-uid="${_esc(st.id)}" data-name="${_esc(name)}" data-is-admin="${st.isAdmin ? 'true' : 'false'}" style="font-size:var(--text-sm);">${st.isAdmin ? 'Remove admin' : 'Make admin'}</button>
        <button type="button" class="teacher-delete-student btn vtx-sd-danger" data-uid="${_esc(st.id)}" style="font-size:var(--text-sm);">Delete</button>
      </div>
      <div class="vtx-sd-stats">
        ${stat(taken, 'Exams taken')}${stat(avg === null ? '—' : avg + '%', 'Average')}${stat(latest === null || latest === undefined ? '—' : latest + '%', 'Latest')}${stat(typeof st.studyStreak === 'number' ? st.studyStreak : 0, 'Day streak')}
      </div>
      <h3 class="vtx-sd-h">Profile</h3>
      <dl class="vtx-sd-grid">
        ${_stuInfo('Email', st.email, { copy: true })}
        ${_stuInfo('Admission no.', st.admissionNo, { copy: true })}
        ${_stuInfo('Class', st.class)}
        ${_stuInfo('School', st._school)}
        ${_stuInfo('Timetable group', st.timetableGroup)}
        ${_stuInfo('Joined', _stuTime(st) ? _stuDate(_stuTime(st)) : '')}
        ${_stuInfo('Last active', st.lastActiveDate ? _stuDate(new Date(st.lastActiveDate + 'T00:00:00').getTime()) : '')}
        ${_stuInfo('Task days completed', String(done))}
        ${_stuInfo('Student ID', st.id, { copy: true })}
      </dl>
      ${weak.length ? `<h3 class="vtx-sd-h">Needs work</h3><div class="vtx-sd-chips">${weak.map(w => `<span class="vtx-sd-weak">${_esc(typeof w === 'string' ? w : (w && w.subject) || JSON.stringify(w))}</span>`).join('')}</div>` : ''}
      <h3 class="vtx-sd-h">Exam history</h3>
      <div id="stuModalHistory">${_stuHistoryHTML(rows === undefined ? null : rows)}</div>
      ${extras.length ? `<details class="vtx-sd-more"><summary>Other details (${extras.length})</summary><dl class="vtx-sd-grid">${extras.join('')}</dl></details>` : ''}`;
  }

  function _closeStudentModal() {
    const m = document.getElementById('teacherStudentModal');
    if (m) m.remove();
    document.removeEventListener('keydown', _stuModalKey);
    _stuM.uid = null;
  }
  function _stuModalKey(e) {
    if (e.key === 'Escape' && !document.getElementById('teacherReviewModal') && !document.getElementById('teacherEditStudentModal') && !document.querySelector('.vav')) _closeStudentModal();
  }

  function _refreshStudentModal() {
    const m = document.getElementById('teacherStudentModal');
    if (!m || !_stuM.uid) return;
    const st = _stu.all.find(x => x.id === _stuM.uid);
    if (!st) { _closeStudentModal(); return; }                     // the student was deleted
    const panel = m.querySelector('.vtx-sd-panel');
    const top = panel.scrollTop;
    const hit = _stuHist[_stuM.uid];
    panel.innerHTML = _stuModalBody(st, hit ? hit.rows : undefined);
    panel.scrollTop = top;
    const fl = _stuM.flash;
    if (fl && fl.uid === _stuM.uid && fl.until > Date.now()) {
      const b = Array.from(panel.querySelectorAll('.vtx-sd-copy')).find(x => x.dataset.copy === fl.value && x.dataset.label === fl.label);
      if (b) _stuCopyState(b, fl.ok, fl.until - Date.now(), true);
    }
  }

  async function _openStudentModal(uid) {
    const st = _stu.all.find(x => x.id === uid);
    if (!st) return;
    _closeStudentModal();
    _stuM.uid = uid; _stuM.period = ''; _stuM.all = false;
    const m = document.createElement('div');
    m.id = 'teacherStudentModal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'stuModalTitle');
    m.innerHTML = '<div class="vtx-sd-panel"></div>';
    document.body.appendChild(m);
    const panel = m.querySelector('.vtx-sd-panel');
    const hit = _stuHist[uid] && Date.now() - _stuHist[uid].at < 120000 ? _stuHist[uid].rows : undefined;
    panel.innerHTML = _stuModalBody(st, hit);
    m.addEventListener('click', e => {
      if (e.target === m || e.target.closest('#stuModalClose')) { _closeStudentModal(); return; }
      const av = e.target.closest('.vtx-sd-av');
      if (av) { if (window.VtxAvatar && VtxAvatar.view) VtxAvatar.view({ uid: av.dataset.avUid }, av.dataset.avName || 'Profile photo', _stuInitials(av.dataset.avName)); return; }
      const cp = e.target.closest('.vtx-sd-copy');
      if (cp) { _stuCopyClick(cp); return; }
      const ex = e.target.closest('.vtx-sd-exam');
      if (ex) { _openReviewModal(ex.dataset.result); return; }
      if (e.target.closest('#stuModalMore')) { _stuM.all = !_stuM.all; _renderStuHistory(); return; }
      if (e.target.closest('.teacher-delete-student')) { setTimeout(() => { if (!_stu.all.some(x => x.id === uid)) _closeStudentModal(); }, 1500); }
    });
    m.addEventListener('change', e => {
      if (e.target.id === 'stuModalPeriod') { _stuM.period = e.target.value; _stuM.all = false; _renderStuHistory(); }
    });
    document.addEventListener('keydown', _stuModalKey);
    const closeBtn = m.querySelector('#stuModalClose'); if (closeBtn) closeBtn.focus();
    if (hit === undefined) {
      try {
        const rows = await _stuLoadHistory(uid, st.name);
        if (_stuM.uid === uid) _refreshStudentModal();
      } catch (err) {
        console.error('[teacher] student history error:', err);
        if (_stuM.uid === uid) { _stuHist[uid] = null; const h = document.getElementById('stuModalHistory'); if (h) h.innerHTML = _stuHistoryHTML('error'); }
      }
    }
  }

  function _renderStuHistory() {
    const h = document.getElementById('stuModalHistory');
    const hit = _stuHist[_stuM.uid];
    if (h && hit) h.innerHTML = _stuHistoryHTML(hit.rows);
  }

  function _loadStudents() {
    const container = document.getElementById('studentsList');
    if (!container) return;
    _stuBind();
    const sortEl = document.getElementById('stuSort'); if (sortEl) sortEl.value = _stu.sort;
    const si = document.getElementById('stuSearch'); if (si) si.value = _stu.q;
    if (_stu.ready) { _stuFillSelects(); _renderStudents(); return; }   // instant on revisit; the live listener keeps it current
    container.innerHTML = _skStudents();
    _cancel('students');
    const unsub = Db().collection('students').onSnapshot(
      snap => {
        const rows = [];
        snap.forEach(doc => {
          const d = doc.data();
          // Skip empty shells (no name, class or email) left behind by a deleted student's open app
          if (!d.name && !d.class && !d.email) return;
          rows.push({ id: doc.id, ...d, _school: d.school || 'No School' });
        });
        _stu.all = rows; _stu.ready = true;
        _stuFillSelects(); _renderStudents();
        _refreshStudentModal();
      },
      err => {
        console.error('[teacher] Error loading students:', err);
        container.innerHTML = `<div class="vtx-stu-empty"><i class="ph ph-warning-circle"></i><p>Couldn't load students</p><span>Check your connection and reopen this tab.</span></div>`;
      }
    );
    _reg('students', unsub);
  }

  document.addEventListener('click', async e => {
  const deleteBtn = e.target.closest('.teacher-delete-student');
  if (deleteBtn) { await removeStudent(deleteBtn.dataset.uid); return; }
  const editBtn = e.target.closest('.teacher-edit-student');
  if (editBtn) { await editStudent(editBtn.dataset.uid); return; }
  const adminBtn = e.target.closest('.teacher-toggle-admin');
  if (adminBtn) {
    await toggleAdmin(adminBtn.dataset.uid, adminBtn.dataset.name, adminBtn.dataset.isAdmin === 'true');
  }
});

  async function removeStudent(uid) {
  if (!uid) return;
  const ok = await UI.confirmAction('Permanently delete this student and all their data?');
  if (!ok) return;

  try {
    // 1. Fetch student record first (need name + admissionNo before deleting)
    const studentSnap = await Db().collection('students').doc(uid).get();
    const studentData = studentSnap.exists ? studentSnap.data() : null;
    const name        = studentData ? studentData.name        : null;
    const admissionNo = studentData ? studentData.admissionNo : null;

    const batch = Db().batch();

    // 2. Delete student profile
    batch.delete(Db().collection('students').doc(uid));

    // 3. Delete ongoing exam
    batch.delete(Db().collection('ongoingExams').doc(uid));

    // 4. Delete chat notification doc
    batch.delete(Db().collection('chatNotifications').doc(uid));

    // 5. Delete admission number lookup doc (if one exists)
    if (admissionNo) {
      batch.delete(Db().collection('admissionNumbers').doc(admissionNo.toUpperCase()));
    }

    // 6. Delete student-specific coaching task docs
    batch.delete(Db().collection('coachingTasks').doc('student_' + uid));
    batch.delete(Db().collection('coachingTasks').doc('weekly_student_' + uid));

    // Commit the core deletion first — this is the critical step.
    // Even if cleanup steps below fail, the student IS deleted.
    await batch.commit();

  } catch (err) {
    console.error('[teacher] removeStudent core batch error:', err);
    UI.toast('Failed to delete student. Please try again.', 'error');
    return; // Only bail out here — if core batch fails, nothing was deleted
  }

  // --- Core deletion succeeded. Run cleanup steps independently. ---
  // Failures here are logged but do NOT trigger the error toast,
  // because the student record is already gone.

  // 7. Delete exam results
  try {
    let resultSnap = await Db().collection('results').where('uid', '==', uid).get();
    if (resultSnap.empty && name) {
      resultSnap = await Db().collection('results').where('name', '==', name).get();
    }
    if (!resultSnap.empty) {
      const resultBatch = Db().batch();
      resultSnap.forEach(d => resultBatch.delete(d.ref));
      await resultBatch.commit();
    }
  } catch (err) {
    console.warn('[teacher] removeStudent: could not delete results (non-fatal):', err);
  }

  // 8. Delete private messages sent to this student
  try {
    const privateMsgSnap = await Db()
      .collection('privateMessages')
      .where('recipientId', '==', uid)
      .get();
    if (!privateMsgSnap.empty) {
      const pmBatch = Db().batch();
      privateMsgSnap.forEach(d => pmBatch.delete(d.ref));
      await pmBatch.commit();
    }
  } catch (err) {
    console.warn('[teacher] removeStudent: could not delete private messages (non-fatal):', err);
  }

  // 9. Delete DM thread subcollection messages (and their editHistory), then the thread doc
  try {
    const dmThreadRef = Db().collection('directMessages').doc(uid);
    const dmMsgSnap   = await dmThreadRef.collection('messages').get();

    if (!dmMsgSnap.empty) {
      // Delete editHistory sub-subcollection for each message first
      for (const msgDoc of dmMsgSnap.docs) {
        try {
          const editHistorySnap = await msgDoc.ref.collection('editHistory').get();
          if (!editHistorySnap.empty) {
            const ehBatch = Db().batch();
            editHistorySnap.forEach(d => ehBatch.delete(d.ref));
            await ehBatch.commit();
          }
        } catch (ehErr) {
          console.warn('[teacher] removeStudent: could not delete editHistory (non-fatal):', ehErr);
        }
      }

      // Now delete the messages themselves in chunks of 400
      const allMsgRefs = dmMsgSnap.docs.map(d => d.ref);
      for (let i = 0; i < allMsgRefs.length; i += 400) {
        const msgBatch = Db().batch();
        allMsgRefs.slice(i, i + 400).forEach(ref => msgBatch.delete(ref));
        await msgBatch.commit();
      }
    }

    await dmThreadRef.delete();
  } catch (err) {
    console.warn('[teacher] removeStudent: could not delete DM thread (non-fatal):', err);
  }

  // 10. Remove the student from games, challenges, leaderboard and group chats
  let _leftovers = [];
  try {
    if (window.StudentSync) {
      const report = await StudentSync.purgeEverywhere(uid);
      _leftovers = report.failed || [];
    }
  } catch (err) {
    console.warn('[teacher] removeStudent: game/group cleanup failed (non-fatal):', err);
    _leftovers = ['Games and group chats'];
  }

  if (_leftovers.length) {
    UI.toast('Student deleted, but these could not be cleaned up: ' + _leftovers.join(', ') + '. Use "Sync data" on the Students tab to retry.', 'warning', 8000);
  } else {
    UI.toast('Student and all associated data deleted.', 'success');
  }
}

async function editStudent(uid) {
  if (!uid) return;

  let studentData;
  try {
    const snap = await Db().collection('students').doc(uid).get();
    if (!snap.exists) { UI.toast('Student not found.', 'error'); return; }
    studentData = snap.data();
  } catch (err) {
    console.error('[teacher] editStudent fetch error:', err);
    UI.toast('Failed to load student data.', 'error');
    return;
  }

  const existing = document.getElementById('teacherEditStudentModal');
  if (existing) existing.remove();

  const classOptions = ['JSS1','JSS2','JSS3','SSS1','SSS2','SSS3','UTME']
    .map(c => `<option value="${c}" ${studentData.class === c ? 'selected' : ''}>${c}</option>`)
    .join('');

  const overlay = document.createElement('div');
  overlay.id = 'teacherEditStudentModal';

  overlay.innerHTML = `
    <div style="background:var(--bg-base);border:1px solid var(--border);
                border-radius:12px;padding:1.5rem;width:100%;max-width:440px;margin:auto;
                box-shadow:var(--shadow-xl);
                animation:cbt-modal-in .22s cubic-bezier(.34,1.45,.64,1) both;">

      <div style="display:flex;align-items:center;justify-content:space-between;
                  margin-bottom:1.25rem;padding-bottom:.875rem;
                  border-bottom:1px solid var(--border);">
        <div>
          <h2 style="font-size:1rem;font-weight:700;color:var(--text-1);">Edit Student</h2>
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">
            ${_esc(studentData.name || '')} &bull; UID: ${_esc(uid.slice(0,8))}…
          </p>
        </div>
        <button onclick="document.getElementById('teacherEditStudentModal').remove()"
                style="background:none;border:none;cursor:pointer;font-size:1.25rem;
                       line-height:1;color:var(--text-3);padding:2px 6px;"
                onmouseenter="this.style.color='var(--danger)'"
                onmouseleave="this.style.color='var(--text-3)'">×</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:.875rem;">

        <div>
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.3125rem;">Full Name</label>
          <input id="editStudentName" type="text" value="${_esc(studentData.name || '')}"
                 placeholder="Student's full name"
                 style="width:100%;box-sizing:border-box;" />
        </div>

        <div>
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.3125rem;">Class</label>
          <select id="editStudentClass" style="width:100%;box-sizing:border-box;">
            ${classOptions}
          </select>
        </div>

        <div>
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.3125rem;">School</label>
          <select id="editStudentSchool" style="width:100%;box-sizing:border-box;">
            <option value="" disabled>Loading schools…</option>
          </select>
        </div>

        <div>
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.3125rem;">
            Admission / Registration Number
            <span style="font-weight:400;color:var(--text-3);">— optional</span>
          </label>
          <input id="editStudentAdmno" type="text"
                 value="${_esc(studentData.admissionNo || '')}"
                 placeholder="e.g. VTX-2024-001"
                 style="width:100%;box-sizing:border-box;text-transform:uppercase;"
                 oninput="this.value=this.value.toUpperCase()" />
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:.25rem;line-height:1.5;">
            Must be unique. Students can use this to log in instead of their email.
            Leave blank to remove.
          </p>
        </div>

        <div>
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.3125rem;">
            Timetable Group
            <span style="font-weight:400;color:var(--text-3);">— optional</span>
          </label>
          <select id="editStudentTimetableGroup" style="width:100%;box-sizing:border-box;">
            <option value="">None (use class timetable)</option>
            <option value="__loading__" disabled>Loading groups…</option>
          </select>
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:.25rem;line-height:1.5;">
            If set, this student sees the timetable for that group instead of the class timetable.
          </p>
        </div>

        <div style="padding:.625rem .875rem;background:var(--bg-subtle);
                    border:1px solid var(--border);border-radius:8px;
                    font-size:var(--text-xs);color:var(--text-3);line-height:1.6;">
          <i class="ph ph-info" style="margin-right:4px;vertical-align:-1px;"></i>Email address cannot be changed here. To update a student's email,
          the student must contact you and re-register with the new email.
        </div>

      </div>

      <div style="display:flex;gap:.625rem;margin-top:1.25rem;padding-top:.875rem;
                  border-top:1px solid var(--border);">
        <button onclick="document.getElementById('teacherEditStudentModal').remove()"
                class="btn bg-gray-500 hover:bg-gray-600"
                style="flex:1;justify-content:center;font-size:var(--text-sm);">
          Cancel
        </button>
        <button id="editStudentSaveBtn"
                onclick="Teacher._saveStudentEdit('${_esc(uid)}', '${_esc(studentData.admissionNo || '')}')"
                class="btn bg-blue-600 hover:bg-blue-700"
                style="flex:1;justify-content:center;font-size:var(--text-sm);">
          Save Changes
        </button>
      </div>

    </div>`;

  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  overlay.addEventListener('keydown', e => { if (e.key === 'Escape') overlay.remove(); });

  // Load schools
  try {
    const schoolsSnap = await Db().collection('schools').orderBy('name').get();
    const schoolSel   = document.getElementById('editStudentSchool');
    if (schoolSel) {
      let html = '<option value="" disabled>Select school</option>';
      if (schoolsSnap.empty) {
        html += `<option value="${_esc(studentData.school || '')}" selected>${_esc(studentData.school || 'No schools listed')}</option>`;
      } else {
        schoolsSnap.forEach(doc => {
          const n = _esc(doc.data().name);
          html += `<option value="${n}" ${studentData.school === doc.data().name ? 'selected' : ''}>${n}</option>`;
        });
        const names = schoolsSnap.docs.map(d => d.data().name);
        if (studentData.school && !names.includes(studentData.school)) {
          html += `<option value="${_esc(studentData.school)}" selected>${_esc(studentData.school)} (current)</option>`;
        }
      }
      schoolSel.innerHTML = html;
    }
  } catch (err) {
    console.warn('[teacher] editStudent school load error:', err);
    const schoolSel = document.getElementById('editStudentSchool');
    if (schoolSel) {
      schoolSel.innerHTML = `<option value="${_esc(studentData.school || '')}" selected>${_esc(studentData.school || '—')}</option>`;
    }
  }

  // Load available timetable groups from weeklyTimetable_custom
  try {
    const groupSnap = await Db().collection('weeklyTimetable_custom').get();
    const groupSel  = document.getElementById('editStudentTimetableGroup');
    if (groupSel) {
      // Extract unique group names from docs whose id starts with "group_"
      const groupNames = [];
      groupSnap.forEach(doc => {
        if (doc.id.startsWith('group_')) {
          const label = doc.data().targetLabel || doc.id.replace('group_', '').replace(/_/g, ' ');
          if (label && !groupNames.includes(label)) groupNames.push(label);
        }
      });
      groupNames.sort();

      const currentGroup = studentData.timetableGroup || '';

      let html = '<option value="">None (use class timetable)</option>';
      groupNames.forEach(g => {
        html += `<option value="${_esc(g)}" ${currentGroup === g ? 'selected' : ''}>${_esc(g)}</option>`;
      });

      // If student has a group that isn't in the list (e.g. group doc deleted), still show it
      if (currentGroup && !groupNames.includes(currentGroup)) {
        html += `<option value="${_esc(currentGroup)}" selected>${_esc(currentGroup)} (current)</option>`;
      }

      groupSel.innerHTML = html;
    }
  } catch (err) {
    console.warn('[teacher] editStudent group load error:', err);
    const groupSel = document.getElementById('editStudentTimetableGroup');
    if (groupSel) {
      const currentGroup = studentData.timetableGroup || '';
      groupSel.innerHTML = `
        <option value="">None (use class timetable)</option>
        ${currentGroup ? `<option value="${_esc(currentGroup)}" selected>${_esc(currentGroup)}</option>` : ''}`;
    }
  }
}

async function _saveStudentEdit(uid, previousAdmno) {
  const btn       = document.getElementById('editStudentSaveBtn');
  const nameEl    = document.getElementById('editStudentName');
  const classEl   = document.getElementById('editStudentClass');
  const schoolEl  = document.getElementById('editStudentSchool');
  const admnoEl   = document.getElementById('editStudentAdmno');

  const name   = (nameEl?.value   || '').trim();
  const cls    = (classEl?.value  || '').trim();
  const school = (schoolEl?.value || '').trim();
  const admno  = (admnoEl?.value  || '').trim().toUpperCase();

  if (!name)   { UI.toast('Name cannot be empty.',  'warning'); return; }
  if (!cls)    { UI.toast('Please select a class.', 'warning'); return; }
  if (!school) { UI.toast('Please select a school.','warning'); return; }

  if (admno && !/^[A-Z0-9\-_]{1,30}$/.test(admno)) {
    UI.toast(
      'Admission number can only contain letters, numbers, hyphens, and underscores (max 30 characters).',
      'warning',
      6000
    );
    return;
  }

  UI.setLoading(btn, true);

  try {
    const admnoChanged     = admno !== previousAdmno.toUpperCase();
    const removingAdmno    = admnoChanged && admno === '';
    const addingOrChanging = admnoChanged && admno !== '';

    if (addingOrChanging) {
      const existingSnap = await Db().collection('admissionNumbers').doc(admno).get();
      if (existingSnap.exists && existingSnap.data().uid !== uid) {
        UI.toast(
          `Admission number "${admno}" is already assigned to another student.`,
          'error',
          7000
        );
        UI.setLoading(btn, false);
        return;
      }
    }

    const studentSnap = await Db().collection('students').doc(uid).get();
    if (!studentSnap.exists) {
      UI.toast('Student record not found. It may have been deleted.', 'error');
      UI.setLoading(btn, false);
      return;
    }
    const email = studentSnap.data().email || '';

    const batch = Db().batch();

    const timetableGroupInput = document.getElementById('editStudentTimetableGroup');
    const timetableGroup = timetableGroupInput ? timetableGroupInput.value.trim() : undefined;
    // Update student profile
    batch.update(Db().collection('students').doc(uid), {
      name,
      class:        cls,
      school,
      admissionNo:  admno || null,
      ...(timetableGroup !== undefined ? { timetableGroup: timetableGroup || null } : {}),
    });

    // Update denormalized name in DM thread doc
    batch.set(Db().collection('directMessages').doc(uid), {
      studentName:  name,
      studentClass: cls,
    }, { merge: true });

    // Update denormalized name in student-specific coaching task docs.
    // Only touch documents that already exist: a merge-set on a missing
    // document would create an empty "ghost" task for every edited student.
    const taskDocIds = ['student_' + uid, 'weekly_student_' + uid];
    const taskSnaps  = await Promise.all(
      taskDocIds.map(id => Db().collection('coachingTasks').doc(id).get().catch(() => null))
    );
    taskSnaps.forEach((snap, i) => {
      if (snap && snap.exists) {
        batch.update(Db().collection('coachingTasks').doc(taskDocIds[i]), { studentName: name });
      }
    });

    if (addingOrChanging) {
      batch.set(Db().collection('admissionNumbers').doc(admno), { uid, email });
      if (previousAdmno) {
        batch.delete(Db().collection('admissionNumbers').doc(previousAdmno.toUpperCase()));
      }
    } else if (removingAdmno && previousAdmno) {
      batch.delete(Db().collection('admissionNumbers').doc(previousAdmno.toUpperCase()));
    }

    await batch.commit();

    // Update denormalized name in all result documents for this student
    try {
      const resultsSnap = await Db().collection('results').where('uid', '==', uid).get();
      if (!resultsSnap.empty) {
        const resultsBatch = Db().batch();
        resultsSnap.forEach(d => resultsBatch.update(d.ref, { name }));
        await resultsBatch.commit();
      }
    } catch (e) {
      console.warn('[teacher] Could not update name in results:', e);
    }

    // Update denormalized name in all public chat messages from this student
    try {
      const chatSnap = await Db().collection('publicChat').where('senderId', '==', uid).get();
      if (!chatSnap.empty) {
        const chatBatch = Db().batch();
        chatSnap.forEach(d => chatBatch.update(d.ref, { senderName: name, senderClass: cls }));
        await chatBatch.commit();
      }
    } catch (e) {
      console.warn('[teacher] Could not update name in public chat:', e);
    }

    // Keep the copies of this name in games, challenges, leaderboard and group chats in step
    try {
      if (window.StudentSync) {
        const syncReport = await StudentSync.renameEverywhere(uid, { name, class: cls, school });
        if (syncReport.failed && syncReport.failed.length) {
          console.warn('[teacher] Could not update name in:', syncReport.failed);
        }
      }
    } catch (e) {
      console.warn('[teacher] Could not update name in games/groups:', e);
    }

    UI.toast(`Student record updated successfully.`, 'success');
    document.getElementById('teacherEditStudentModal')?.remove();

  } catch (err) {
    console.error('[teacher] _saveStudentEdit error:', err);
    const msg = err.code === 'permission-denied'
      ? 'Permission denied. Are you logged in as a teacher?'
      : 'Failed to save changes. Please try again.';
    UI.toast(msg, 'error');
  } finally {
    UI.setLoading(btn, false);
  }
}

  async function toggleAdmin(uid, name, currentlyAdmin) {
    if (!uid) return;
    const ok = await UI.confirmAction(
      currentlyAdmin ? `Remove admin role from ${name}?` : `Give admin role to ${name}?`
    );
    if (!ok) return;
    try {
      const ref = Db().collection('admins').doc(uid);
      if (currentlyAdmin) {
        await ref.delete();
        await Db().collection('students').doc(uid).update({ isAdmin: false }).catch(() => {});
      } else {
        await ref.set({ created: firebase.firestore.FieldValue.serverTimestamp() });
        await Db().collection('students').doc(uid).update({ isAdmin: true }).catch(() => {});
      }
      UI.toast(`Admin status updated for ${name}.`, 'success');
    } catch (err) {
      console.error('[teacher] toggleAdmin error:', err);
      UI.toast('Failed to update admin status.', 'error');
    }
  }

  /* Which session and term a result belongs to. Older results (before sessions existed)
     have neither field, so they get a plain "not recorded" label instead of a blank. */
  function _periodOf(r) {
    const session = r && r.questionSession ? String(r.questionSession).trim() : '';
    const term = r && r.questionTerm ? Number(r.questionTerm) : 0;
    return { session, term, has: !!(session || term),
      label: [session ? session : '', term ? 'Term ' + term : ''].filter(Boolean).join(' · ') };
  }
  function _periodFileTag(r) {
    const p = _periodOf(r);
    const t = (p.session ? '_' + p.session.replace(/[^A-Za-z0-9]+/g, '-') : '') + (p.term ? '_T' + p.term : '');
    return t;
  }
  function _periodChipHTML(r, big) {
    const p = _periodOf(r);
    const pad = big ? '2px 9px' : '1px 6px';
    return p.has
      ? `<span class="vtx-period-chip" title="Session and term of this test" style="font-size:var(--text-xs);font-weight:600;background:var(--accent-subtle);border:1px solid var(--accent-border);border-radius:4px;padding:${pad};color:var(--accent-text);white-space:nowrap;">${_esc(p.label)}</span>`
      : `<span class="vtx-period-chip" title="This result was saved before sessions were tracked" style="font-size:var(--text-xs);font-weight:500;background:var(--bg-subtle);border:1px dashed var(--border);border-radius:4px;padding:${pad};color:var(--text-4);white-space:nowrap;">Session not recorded</span>`;
  }

  /* ── Results: paged + cached ────────────────────────────────────────────
     Each result document carries every question snapshot, so it is heavy.
     The list therefore (1) reads 12 cards at a time with a cursor instead of
     opening a live listener on the whole collection, (2) keeps a light copy of
     the first page in IndexedDB so the tab opens instantly and refreshes quietly
     in the background, and (3) loads the full attempt only when a card is opened.
     Firestore's own persistence stays off (see config.js). */
  const RES_PAGE = 12;
  const RES_TTL  = 5 * 60 * 1000;
  const _res = { docs: [], cursor: null, done: false, loading: false, page: 0, fetchedAt: 0 };

  const _idb = {
    _db: null,
    open() {
      if (this._db) return this._db;
      this._db = new Promise(resolve => {
        try {
          const rq = indexedDB.open('vtx-teacher-cache', 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
          rq.onsuccess = () => resolve(rq.result);
          rq.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
      return this._db;
    },
    async get(k) {
      const db = await this.open(); if (!db) return null;
      return new Promise(res => { try { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); } });
    },
    async set(k, v) {
      const db = await this.open(); if (!db) return;
      try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) {}
    }
  };

  function _slimResult(d) {
    const r = d.data();
    const ts = r.timestamp && r.timestamp.toMillis ? r.timestamp.toMillis() : (r.timestamp || 0);
    return { id: d.id, data: {
      name: r.name, class: r.class, school: r.school, grade: r.grade, percentage: r.percentage,
      subjects: r.subjects || [], scores: r.scores || {}, proctorSessionId: r.proctorSessionId || '',
      questionSession: r.questionSession || '', questionTerm: r.questionTerm || 0,
      hasDetail: !!r.questionSnapshots, ts
    }};
  }

  function _resultCardHTML(doc) {
    const r = doc.data;
    const gradeColor = r.grade === 'A' ? 'var(--success)'
                     : r.grade === 'B' ? 'var(--info)'
                     : r.grade === 'C' ? 'var(--warning)'
                     : r.grade === 'D' ? 'var(--warning)'
                     : 'var(--danger)';
    const pct = r.percentage || 0;
    const ts  = r.ts ? new Date(r.ts).toLocaleDateString() : '—';
    const hasDetail = !!r.hasDetail;
    return `
            <div class="teacher-result-card" data-result-id="${_esc(doc.id)}"
                 title="${hasDetail ? 'Click to review full attempt' : 'No detailed data'}"
                 style="position:relative;background:var(--bg-base);
                        border:1px solid var(--border);border-radius:10px;
                        padding:.875rem 1rem;overflow:hidden;">
              <button class="teacher-export-result" data-id="${_esc(doc.id)}" aria-label="Export result as PDF"
                      title="Export this result as a PDF"
                      style="position:absolute;top:.5rem;right:1.75rem;background:none;border:none;
                             cursor:pointer;font-size:.8125rem;line-height:1;padding:2px 4px;
                             color:var(--text-4);z-index:2;"
                      onmouseenter="this.style.color='var(--accent)'"
                      onmouseleave="this.style.color='var(--text-4)'"><i class="ph ph-file-pdf"></i></button>
              <button class="teacher-delete-result" data-id="${_esc(doc.id)}" aria-label="Delete result"
                      style="position:absolute;top:.5rem;right:.625rem;background:none;border:none;
                             cursor:pointer;font-size:1rem;line-height:1;padding:2px 4px;
                             color:var(--text-4);z-index:2;"
                      onmouseenter="this.style.color='var(--danger)'"
                      onmouseleave="this.style.color='var(--text-4)'">×</button>
              <div style="display:flex;align-items:flex-start;gap:.625rem;margin-bottom:.625rem;">
                <div style="min-width:48px;height:48px;border-radius:8px;
                            background:var(--bg-subtle);border:1px solid var(--border);
                            display:flex;flex-direction:column;align-items:center;
                            justify-content:center;flex-shrink:0;">
                  <span style="font-size:var(--text-xs);font-weight:700;color:${gradeColor};line-height:1;">${pct}%</span>
                  <span style="font-size:1rem;font-weight:800;color:${gradeColor};line-height:1;margin-top:1px;">
                    ${_esc(r.grade || '?')}</span>
                </div>
                <div style="min-width:0;flex:1;padding-right:2.25rem;">
                  <p style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);
                             white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(r.name || '')}</p>
                  <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:1px;">
                    ${_esc(r.class || '')} · ${_esc(r.school || '')}</p>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:.25rem;margin-bottom:.5rem;">
                ${_periodChipHTML(r)}
                ${(r.subjects || []).map(s => `
                  <span style="font-size:var(--text-xs);font-weight:600;
                               background:var(--bg-subtle);border:1px solid var(--border);
                               border-radius:4px;padding:1px 6px;color:var(--text-2);">
                    ${_esc(s)}: ${r.scores?.[s] || 0}%
                  </span>`).join('')}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <p style="font-size:var(--text-xs);color:var(--text-4);">${ts}${r.proctorSessionId ? ` · <a href="#" onclick="event.stopPropagation();event.preventDefault();Proctor.openViewer('${_esc(r.proctorSessionId)}','${_esc(r.name || '')}')" style="color:var(--accent-text);font-weight:600;"><i class="ph ph-video-camera" style="margin-right:3px;vertical-align:-1px;"></i>Proctoring</a>` : ''}</p>
                ${hasDetail
                  ? `<span style="font-size:var(--text-xs);font-weight:600;color:var(--accent-text);
                                  background:var(--accent-subtle);border:1px solid var(--accent-border);
                                  border-radius:4px;padding:1px 7px;">View attempt →</span>`
                  : `<span style="font-size:var(--text-xs);color:var(--text-4);font-style:italic;">No detail</span>`}
              </div>
            </div>`;
  }

  function _renderResults() {
    const container = document.getElementById('resultsList');
    if (!container) return;
    if (!_res.docs.length) {
      container.innerHTML = _res.loading ? _skResults(6) : `
        <p style="grid-column:1/-1;text-align:center;padding:2rem;
                  color:var(--text-3);font-size:var(--text-sm);">No results yet.</p>`;
      const pg0 = document.getElementById('resultsPager'); if (pg0) pg0.innerHTML = '';
      return;
    }
    container.innerHTML = _res.docs.map(_resultCardHTML).join('');
    let pg = document.getElementById('resultsPager');
    if (!pg) {
      pg = document.createElement('div');
      pg.id = 'resultsPager';
      container.after(pg);
    }
    pg.className = 'vtx-pager';
    pg.innerHTML = `
      <span class="vtx-pager-count">Showing ${_res.docs.length}${_res.done ? '' : '+'} result${_res.docs.length === 1 ? '' : 's'}</span>
      ${_res.done ? '' : `<button type="button" id="resultsMoreBtn" class="vtx-pager-btn" ${_res.loading ? 'disabled' : ''}>
        ${_res.loading ? 'Loading…' : 'Show more'}</button>`}`;
    const more = document.getElementById('resultsMoreBtn');
    if (more) more.onclick = () => _fetchResultsPage(false);
  }

  async function _fetchResultsPage(reset) {
    if (_res.loading) return;
    if (reset) { _res.cursor = null; _res.done = false; }
    _res.loading = true;
    if (!reset) _renderResults();
    try {
      let q = Db().collection('results').orderBy('timestamp', 'desc').limit(RES_PAGE);
      if (_res.cursor) q = q.startAfter(_res.cursor);
      const snap = await q.get();
      const fresh = snap.docs.map(_slimResult);
      _res.docs = reset ? fresh : _res.docs.concat(fresh);
      if (snap.docs.length) _res.cursor = snap.docs[snap.docs.length - 1];
      _res.done = snap.docs.length < RES_PAGE;
      _res.fetchedAt = Date.now();
      if (reset) _idb.set('results:first', { at: _res.fetchedAt, docs: fresh });
    } catch (err) {
      console.error('[teacher] Error loading results:', err);
      if (!_res.docs.length) {
        const c = document.getElementById('resultsList');
        if (c) c.innerHTML = `
          <p style="grid-column:1/-1;text-align:center;color:var(--danger);font-size:var(--text-sm);">
            Error loading results.</p>`;
      } else if (window.UI) UI.toast('Could not load more results.', 'error');
    } finally {
      _res.loading = false;
      if (document.getElementById('resultsList') && (_res.docs.length || !document.querySelector('#resultsList p'))) _renderResults();
    }
  }

  async function _loadResults(force) {
    const container = document.getElementById('resultsList');
    if (!container) return;
    // Already loaded this session and still fresh: show it, no network.
    if (!force && _res.docs.length && Date.now() - _res.fetchedAt < RES_TTL) { _renderResults(); return; }
    if (!_res.docs.length) {
      container.innerHTML = _skResults(6);
      const cached = await _idb.get('results:first');
      if (cached && cached.docs && cached.docs.length) {
        _res.docs = cached.docs; _res.fetchedAt = 0; _res.done = false; _res.cursor = null;
        _renderResults();
      }
    }
    await _fetchResultsPage(true);   // quiet refresh behind the cached view
  }

  document.addEventListener('click', async e => {
    const deleteBtn = e.target.closest('.teacher-delete-result');
    if (deleteBtn) { e.stopPropagation(); await deleteResult(deleteBtn.dataset.id); return; }
    const exportBtn = e.target.closest('.teacher-export-result');
    if (exportBtn) { e.stopPropagation(); await exportResultPDF(exportBtn.dataset.id); return; }
    const card = e.target.closest('.teacher-result-card');
    if (card && card.dataset.resultId) { await _openReviewModal(card.dataset.resultId); }
    const taskBtn = e.target.closest('.teacher-delete-task');
    if (taskBtn) { e.stopPropagation(); await deleteTask(taskBtn.dataset.taskId); }
  });

  async function deleteResult(id) {
    if (!id) return;
    const ok = await UI.confirmAction('Delete this result permanently?');
    if (!ok) return;
    try {
      await Db().collection('results').doc(id).delete();
      _res.docs = _res.docs.filter(d => d.id !== id);
      _renderResults();
      _fetchResultsPage(true);
      UI.toast('Result deleted.', 'success');
    } catch (err) {
      console.error('[teacher] deleteResult error:', err);
      UI.toast('Failed to delete result.', 'error');
    }
  }

  async function _openReviewModal(resultId) {
    const existing = document.getElementById('teacherReviewModal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'teacherReviewModal';
    overlay.innerHTML = `
      <div class="review-panel" style="text-align:center;padding:3rem 1.5rem;">
        <div style="font-size:var(--text-base);color:var(--text-3);">Loading attempt…</div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    overlay.addEventListener('keydown', e => { if (e.key === 'Escape') overlay.remove(); });

    let r;
    try {
      const snap = await Db().collection('results').doc(resultId).get();
      if (!snap.exists) {
        overlay.querySelector('.review-panel').innerHTML = `
          <p style="color:var(--danger);font-size:var(--text-base);">Result not found.</p>
          <button onclick="document.getElementById('teacherReviewModal').remove()"
                  class="btn bg-gray-500" style="margin-top:1rem;">Close</button>`;
        return;
      }
      r = snap.data();
    } catch (err) {
      overlay.querySelector('.review-panel').innerHTML = `
        <p style="color:var(--danger);font-size:var(--text-base);">Failed to load result.</p>
        <button onclick="document.getElementById('teacherReviewModal').remove()"
                class="btn bg-gray-500" style="margin-top:1rem;">Close</button>`;
      return;
    }

    const gradeColor = r.grade === 'A' ? 'var(--success)'
                     : r.grade === 'B' ? 'var(--info)'
                     : r.grade === 'C' ? 'var(--warning)'
                     : r.grade === 'D' ? 'var(--warning)'
                     : 'var(--danger)';
    const ts = r.timestamp
      ? new Date(r.timestamp.toDate ? r.timestamp.toDate() : r.timestamp)
          .toLocaleString('en-GB', { dateStyle:'medium', timeStyle:'short' })
      : '—';

    if (!r.questionSnapshots) {
      overlay.querySelector('.review-panel').innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem;gap:.75rem;">
          <div style="min-width:0;text-align:left;">
            <h2 style="font-size:1.125rem;font-weight:700;color:var(--text-1);">${_esc(r.name || '')}</h2>
            <p style="font-size:var(--text-sm);color:var(--text-3);margin-top:2px;">
              ${_esc(r.class || '')} · ${_esc(r.school || '')} · ${ts}</p>
            <div style="margin-top:6px;">${_periodChipHTML(r, true)}</div>
          </div>
          <div style="display:flex;gap:.5rem;flex-shrink:0;">
            <button onclick="Teacher.exportResultPDF('${_esc(resultId)}')"
                    class="btn bg-blue-600 hover:bg-blue-700" style="font-size:var(--text-sm);white-space:nowrap;">
              <i class="ph ph-file-pdf" style="margin-right:4px;vertical-align:-2px;"></i>Export PDF
            </button>
            <button onclick="document.getElementById('teacherReviewModal').remove()"
                    class="btn bg-gray-500" style="font-size:var(--text-sm);">Close</button>
          </div>
        </div>
        <div style="padding:2rem;text-align:center;background:var(--bg-subtle);
                    border-radius:8px;border:1px solid var(--border);">
          <p style="font-size:2rem;color:var(--text-3);"><i class="ph ph-clipboard-text"></i></p>
          <p style="font-size:var(--text-base);font-weight:600;color:var(--text-1);margin-top:.5rem;">
            Detailed attempt data not available</p>
          <p style="font-size:var(--text-sm);color:var(--text-3);margin-top:.375rem;line-height:1.6;">
            This result was submitted before per-question tracking was introduced.</p>
        </div>`;
      return;
    }

    const subjectBlocks = (r.subjects || []).map(subj => {
      const qs = r.questionSnapshots[subj] || [];
      const correctCount = r.correctCounts?.[subj] ?? qs.filter(q => q.chosen === q.ans).length;
      const pct = r.scores?.[subj] ?? 0;
      const questionsHtml = qs.map((q, i) => {
        const isSkipped = q.chosen === null || q.chosen === undefined;
        const isCorrect = !isSkipped && q.chosen === q.ans;
        const cardClass = isCorrect ? 'review-q-card--correct' : isSkipped ? 'review-q-card--skipped' : 'review-q-card--wrong';
        const chosenColor = isCorrect ? 'var(--success)' : isSkipped ? 'var(--text-4)' : 'var(--danger)';
        const chosenText  = isSkipped ? 'Not answered' : _escQ(q.opts?.[q.chosen] ?? '—');
        const correctText = _escQ(q.opts?.[q.ans] ?? '—');
        return `
          <div class="review-q-card ${cardClass}">
            <p style="font-size:var(--text-base);font-weight:600;margin-bottom:.75rem;line-height:1.6;">
              ${i + 1}. <span style="white-space:pre-line;">${_escQ(q.q)}</span></p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:.75rem;font-size:var(--text-sm);margin-bottom:.75rem;">
              <div>
                <span style="font-weight:600;color:var(--text-3);">Student answered:</span>
                <span style="display:block;margin-top:2px;font-weight:500;color:${chosenColor};">${chosenText}</span>
              </div>
              <div>
                <span style="font-weight:600;color:var(--text-3);">Correct answer:</span>
                <span style="display:block;margin-top:2px;font-weight:500;color:var(--success);">${correctText}</span>
              </div>
            </div>
            ${q.exp ? `
              <div style="background:var(--bg-subtle);border:1px solid var(--border);
                          border-radius:6px;padding:.5625rem .875rem;font-size:var(--text-sm);
                          color:var(--text-2);line-height:1.6;">
                <span style="font-weight:600;">Explanation:</span> ${_escQ(q.exp)}
              </div>` : ''}
          </div>`;
      }).join('');
      return `
        <details style="border:1px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:.75rem;">
          <summary style="padding:.875rem 1.125rem;font-size:var(--text-base);font-weight:700;cursor:pointer;
                          background:var(--bg-subtle);display:flex;align-items:center;
                          justify-content:space-between;list-style:none;user-select:none;">
            <span>${_esc(subj)}</span>
            <span style="font-size:var(--text-sm);font-weight:600;
                         color:${pct >= 50 ? 'var(--success)' : 'var(--danger)'};">
              ${correctCount}/${qs.length} correct · ${pct}%</span>
          </summary>
          <div style="padding:1rem;display:flex;flex-direction:column;gap:.75rem;">
            ${questionsHtml || '<p style="font-size:var(--text-sm);color:var(--text-3);">No questions found.</p>'}
          </div>
        </details>`;
    }).join('');

    overlay.querySelector('.review-panel').innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;
                  margin-bottom:1.25rem;padding-bottom:1rem;border-bottom:1px solid var(--border);">
        <div style="min-width:0;text-align:left;">
          <h2 style="font-size:1.125rem;font-weight:700;color:var(--text-1);">${_esc(r.name || '')}</h2>
          <p style="font-size:var(--text-sm);color:var(--text-3);margin-top:3px;">
            ${_esc(r.class || '')} · ${_esc(r.school || '')}</p>
          <p style="font-size:var(--text-xs);color:var(--text-4);margin-top:2px;">${ts}</p>
          <div style="margin-top:6px;">${_periodChipHTML(r, true)}</div>
        </div>
        <div style="display:flex;gap:.5rem;flex-shrink:0;">
          <button onclick="Teacher.exportResultPDF('${_esc(resultId)}')"
                  class="btn bg-blue-600 hover:bg-blue-700" style="font-size:var(--text-sm);white-space:nowrap;">
            <i class="ph ph-file-pdf" style="margin-right:4px;vertical-align:-2px;"></i>Export PDF
          </button>
          <button onclick="document.getElementById('teacherReviewModal').remove()"
                  class="btn bg-gray-500" style="font-size:var(--text-sm);">Close</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;
                  background:var(--bg-subtle);border:1px solid var(--border);
                  border-radius:8px;padding:.875rem 1.125rem;margin-bottom:1.25rem;">
        <div style="text-align:center;min-width:60px;">
          <div style="font-size:2rem;font-weight:800;color:${gradeColor};line-height:1;">${r.percentage || 0}%</div>
          <div style="font-size:var(--text-sm);font-weight:700;color:${gradeColor};">Grade ${_esc(r.grade || '?')}</div>
        </div>
        <div style="flex:1;display:flex;flex-wrap:wrap;gap:.375rem;">
          ${(r.subjects || []).map(s => `
            <div style="background:var(--bg-base);border:1px solid var(--border);border-radius:6px;
                        padding:.375rem .75rem;text-align:center;min-width:80px;">
              <div style="font-size:var(--text-xs);color:var(--text-3);font-weight:500;">${_esc(s)}</div>
              <div style="font-size:var(--text-base);font-weight:700;color:var(--text-1);">${r.scores?.[s] || 0}%</div>
              <div style="font-size:var(--text-xs);color:var(--text-4);">
                ${r.correctCounts?.[s] ?? '?'}/${(r.questionSnapshots?.[s] || []).length}</div>
            </div>`).join('')}
        </div>
      </div>
      <div>${subjectBlocks || '<p style="font-size:var(--text-sm);color:var(--text-3);">No subjects found.</p>'}</div>`;

    if (window._katexAutoRenderReady && window.renderMathInElement) {
      requestAnimationFrame(() => {
        try {
          renderMathInElement(overlay, {
            delimiters: [
              { left:'$$', right:'$$', display:true  },
              { left:'$',  right:'$',  display:false },
              { left:'\\(', right:'\\)', display:false },
              { left:'\\[', right:'\\]', display:true  },
            ],
            throwOnError: false,
          });
        } catch (e) { /* non-fatal */ }
      });
    }
  }

  function _escQ(str) {
    if (str == null) return '';
    const processed = (window.Exam && window.Exam.preprocessLatex)
      ? window.Exam.preprocessLatex(str) : str;
    return String(processed)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _loadSchools() {
    const container = document.getElementById('schoolsList');
    if (!container) return;
    container.innerHTML = _skSchools(5);
    _cancel('schools');
    const unsub = Db().collection('schools').orderBy('name').onSnapshot(
      snap => {
        if (snap.empty) {
          container.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);">No schools added yet.</p>`;
          return;
        }
        container.innerHTML = snap.docs.map(doc => `
          <div style="display:flex;align-items:center;justify-content:space-between;
                      background:var(--bg-base);border:1px solid var(--border);
                      border-radius:8px;padding:.625rem 1rem;">
            <p style="font-size:var(--text-base);font-weight:500;color:var(--text-1);">${_esc(doc.data().name)}</p>
            <div style="display:flex;gap:.375rem;align-items:center;">
              <button class="teacher-rename-school btn bg-blue-600"
                      data-id="${_esc(doc.id)}" data-name="${_esc(doc.data().name)}"
                      style="font-size:var(--text-xs);padding:.3125rem .75rem;">Rename</button>
              <button class="teacher-delete-school" data-id="${_esc(doc.id)}" data-name="${_esc(doc.data().name)}"
                      style="background:none;border:none;cursor:pointer;font-size:1rem;
                             line-height:1;padding:2px 4px;color:var(--text-4);"
                      onmouseenter="this.style.color='var(--danger)'"
                      onmouseleave="this.style.color='var(--text-4)'">×</button>
            </div>
          </div>`).join('');
      },
      err => {
        console.error('[teacher] Error loading schools:', err);
        container.innerHTML = `<p style="color:var(--danger);font-size:var(--text-sm);">Error loading schools.</p>`;
      }
    );
    _reg('schools', unsub);
  }

  document.addEventListener('click', async e => {
    const renameBtn = e.target.closest('.teacher-rename-school');
    if (renameBtn) { await renameSchool(renameBtn.dataset.id, renameBtn.dataset.name); return; }
    const deleteBtn = e.target.closest('.teacher-delete-school');
    if (deleteBtn) { await deleteSchool(deleteBtn.dataset.id, deleteBtn.dataset.name); }
  });

  async function addSchool() {
  const input = document.getElementById('newSchoolName');
  const name  = input ? input.value.trim() : '';
  if (!name) { UI.toast('Please enter a school name.', 'warning'); return; }

  const btn = document.querySelector('#teacher-schools button[onclick="Teacher.addSchool()"]');
  UI.setLoading(btn, true);
  try {
    const snap = await Db().collection('schools').where('name', '==', name).get();
    if (!snap.empty) {
      UI.toast('This school name already exists.', 'warning');
      UI.setLoading(btn, false);
      return;
    }
    await Db().collection('schools').add({ name });
    if (input) input.value = '';
    UI.toast(`School "${name}" added.`, 'success');
  } catch (err) {
    console.error('[teacher] addSchool error:', err);
    UI.toast('Failed to add school.', 'error');
  } finally {
    UI.setLoading(btn, false);
  }
}

  async function renameSchool(id, currentName) {
    const newName = window.prompt('Enter new school name:', currentName);
    if (!newName || newName.trim() === currentName) return;
    const trimmed = newName.trim();
    try {
      const snap = await Db().collection('schools').where('name', '==', trimmed).get();
      if (!snap.empty) { UI.toast('This name already exists.', 'warning'); return; }
      const ok = await UI.confirmAction(
        `Rename "${currentName}" to "${trimmed}"?\nExisting students keep their current school name.`
      );
      if (!ok) return;
      await Db().collection('schools').doc(id).update({ name: trimmed });
      UI.toast('School renamed.', 'success');
    } catch (err) {
      console.error('[teacher] renameSchool error:', err);
      UI.toast('Failed to rename school.', 'error');
    }
  }

  async function deleteSchool(id, schoolName) {
    const ok = await UI.confirmAction(
      `Delete "${schoolName}" from the list?\n\nStudents already registered keep their school name.`
    );
    if (!ok) return;
    try {
      await Db().collection('schools').doc(id).delete();
      UI.toast('School deleted.', 'success');
    } catch (err) {
      console.error('[teacher] deleteSchool error:', err);
      UI.toast('Failed to delete school.', 'error');
    }
  }

  let _taskScope   = 'once';
  let _assignScope = 'all';

  function _setTaskScope(scope) {
  _taskScope = scope;

  const btnOnce   = document.getElementById('taskScopeAll');
  const btnWeekly = document.getElementById('taskScopeWeekly');
  const btnRange  = document.getElementById('taskScopeRange');

  [btnOnce, btnWeekly, btnRange].forEach(b => {
    if (!b) return;
    b.style.background = 'transparent';
    b.style.color      = 'var(--text-3)';
    b.style.boxShadow  = 'none';
  });

  const active = scope === 'weekly' ? btnWeekly : scope === 'range' ? btnRange : btnOnce;
  if (active) {
    active.style.background = 'var(--bg-base)';
    active.style.color      = 'var(--text-1)';
    active.style.boxShadow  = 'var(--shadow-xs)';
  }

  const hint = document.getElementById('taskRecurrenceHint');
  if (hint) {
    if (scope === 'weekly') {
      hint.style.display = '';
      hint.innerHTML = '<strong>Weekly</strong>: runs every week between Start Date and End Date. Pick which days of the week are active.';
    } else if (scope === 'range') {
      hint.style.display = '';
      hint.innerHTML = '<strong>Date Range</strong>: runs every selected weekday between Start Date and End Date.';
    } else {
      hint.style.display = 'none';
      hint.innerHTML = '';
    }
  }

  _renderDateConfigArea();
  _renderRecurringSubjectPicker();
  _clearTaskFormDates();
}

  function _renderDateConfigArea() {
    const area = document.getElementById('taskDateConfigArea');
    if (!area) return;

    if (_taskScope === 'once') {
      area.innerHTML = `
        <div style="margin-bottom:.875rem;">
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.375rem;">
            Task Dates &amp; Subjects
          </label>
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-bottom:.5rem;line-height:1.5;">
            Add each specific date, then choose which subjects are required for that day.
            Leave all unchecked = no subject restriction.
          </p>
          <div style="display:flex;gap:.5rem;align-items:center;margin-bottom:.5rem;">
            <input type="date" id="newTaskDate" style="flex:1;" />
            <button onclick="Teacher.addTaskDate()" class="btn"
                    style="white-space:nowrap;padding:.5rem .875rem;font-size:var(--text-sm);">+ Add</button>
          </div>
          <div id="tasksDates" class="space-y-1"></div>
        </div>`;

    } else {
      const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
      const rangeLabel = _taskScope === 'range' ? 'Active weekdays' : 'Days of week';

      area.innerHTML = `
        <div style="margin-bottom:.875rem;">
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.375rem;">Start Date <span style="color:var(--danger);">*</span></label>
          <input type="date" id="taskStartDate" style="width:100%;" />
        </div>
        <div style="margin-bottom:.875rem;">
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.375rem;">
            End Date
            <span style="font-weight:400;color:var(--text-3);">— leave blank for open-ended</span>
          </label>
          <input type="date" id="taskEndDate" style="width:100%;" />
        </div>
        <div style="margin-bottom:.875rem;">
          <label style="display:block;font-size:var(--text-xs);font-weight:600;
                        color:var(--text-2);margin-bottom:.375rem;">${_esc(rangeLabel)}</label>
          <div style="display:flex;flex-wrap:wrap;gap:.375rem;">
            ${dayNames.map(day => `
              <label style="display:flex;align-items:center;gap:.375rem;font-size:var(--text-sm);
                            cursor:pointer;padding:.3125rem .625rem;border-radius:6px;
                            border:1px solid var(--border);background:var(--bg-base);">
                <input type="checkbox" class="task-day-cb" value="${day}"
                       style="width:.875rem;height:.875rem;accent-color:var(--accent);cursor:pointer;" />
                ${day.slice(0,3)}
              </label>`).join('')}
          </div>
          ${_taskScope === 'range'
            ? `<p style="font-size:var(--text-xs);color:var(--text-3);margin-top:.375rem;line-height:1.4;">
                 Leave all unchecked to run every calendar day in the range.
               </p>`
            : ''}
        </div>`;
    }

    const rswWrap = document.getElementById('taskRecurringSubjectsWrap');
    if (rswWrap) rswWrap.style.display = _taskScope !== 'once' ? '' : 'none';
  }

  function _renderRecurringSubjectPicker() {
    const wrap = document.getElementById('taskRecurringSubjectsList');
    if (!wrap) return;
    if (_taskScope === 'once') { wrap.innerHTML = ''; return; }

    const subjects = _getSubjectsForCurrentScope();

    // Remember what is already ticked so re-drawing does not wipe it.
    const keep = {};
    wrap.querySelectorAll('.recurring-day-subj-cb:checked').forEach(cb => {
      (keep[cb.dataset.day] = keep[cb.dataset.day] || []).push(cb.value);
    });

    if (subjects.length === 0) {
      wrap.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);font-style:italic;">
        Select a target first to see available subjects.</p>`;
      return;
    }

    const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    wrap.innerHTML = dayNames.map(day => `
      <details style="border:1px solid var(--border);border-radius:8px;
                      overflow:hidden;margin-bottom:.375rem;">
        <summary style="padding:.4375rem .75rem;font-size:var(--text-sm);font-weight:600;cursor:pointer;
                        background:var(--bg-subtle);display:flex;align-items:center;
                        justify-content:space-between;list-style:none;user-select:none;">
          <span>${day}</span>
          <span class="recurring-day-count-${day}" style="font-size:var(--text-xs);color:var(--text-3);">
            (all subjects)
          </span>
        </summary>
        <div style="padding:.5rem .75rem;">
          <div style="display:flex;gap:.5rem;margin-bottom:.375rem;">
            <button onclick="Teacher._selectAllDaySubjects('${day}')"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--accent);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">All</button>
            <span style="color:var(--border-strong);">·</span>
            <button onclick="Teacher._clearDaySubjects('${day}')"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">None</button>
          </div>
          ${subjects.map(subj => `
            <label style="display:flex;align-items:center;gap:.5rem;padding:.25rem 0;
                          font-size:var(--text-sm);cursor:pointer;">
              <input type="checkbox" class="recurring-day-subj-cb" data-day="${day}" value="${_esc(subj)}"
                     onchange="Teacher._updateDaySubjCount('${day}')"
                     style="width:.875rem;height:.875rem;accent-color:var(--accent);cursor:pointer;" />
              ${_esc(subj)}
            </label>`).join('')}
        </div>
      </details>`).join('');

    dayNames.forEach(day => {
      const wanted = keep[day] || [];
      if (wanted.length === 0) return;
      wrap.querySelectorAll(`.recurring-day-subj-cb[data-day="${day}"]`).forEach(cb => {
        if (wanted.includes(cb.value)) cb.checked = true;
      });
      _updateDaySubjCount(day);
    });
  }

  function _selectAllDaySubjects(day) {
    document.querySelectorAll(`.recurring-day-subj-cb[data-day="${day}"]`)
      .forEach(cb => { cb.checked = true; });
    _updateDaySubjCount(day);
  }

  function _clearDaySubjects(day) {
    document.querySelectorAll(`.recurring-day-subj-cb[data-day="${day}"]`)
      .forEach(cb => { cb.checked = false; });
    _updateDaySubjCount(day);
  }

  function _updateDaySubjCount(day) {
    const count = document.querySelectorAll(`.recurring-day-subj-cb[data-day="${day}"]:checked`).length;
    const label = document.querySelector(`.recurring-day-count-${day}`);
    if (!label) return;
    label.textContent = count === 0 ? '(all subjects)' : `(${count} restricted)`;
    label.style.color = count === 0 ? 'var(--text-3)' : 'var(--accent)';
  }

  function _setAssignScope(scope) {
  _assignScope = scope;

  const btnAll     = document.getElementById('taskAssignAll');
  const btnClass   = document.getElementById('taskAssignClass');
  const btnStudent = document.getElementById('taskAssignStudent');
  const classWrap  = document.getElementById('taskTargetClassWrap');
  const studWrap   = document.getElementById('taskTargetStudentWrap');

  [btnAll, btnClass, btnStudent].forEach(b => {
    if (!b) return;
    b.style.background = 'transparent';
    b.style.color      = 'var(--text-3)';
    b.style.boxShadow  = 'none';
  });

  const active = scope === 'class' ? btnClass : scope === 'student' ? btnStudent : btnAll;
  if (active) {
    active.style.background = 'var(--bg-base)';
    active.style.color      = 'var(--text-1)';
    active.style.boxShadow  = 'var(--shadow-xs)';
  }

  if (classWrap) classWrap.style.display = scope === 'class'   ? '' : 'none';
  if (studWrap)  studWrap.style.display  = scope === 'student' ? '' : 'none';

  _renderRecurringSubjectPicker();
  _onTaskTargetChange();
}

  // ── Task session / term ─────────────────────────────────
  function _livePeriod() {
    try { if (window.QuestionLoader) return QuestionLoader.getActivePeriod(); } catch (e) {}
    return { session: '', term: 1 };
  }
  function _populateTaskPeriod(session, term) {
    const sEl = document.getElementById('taskSession');
    const tEl = document.getElementById('taskTerm');
    if (!sEl || !tEl) return;
    const live = _livePeriod();
    const start = parseInt(live.session, 10) || new Date().getFullYear();
    const seen = {};
    const years = [];
    const add = s => { if (s && !seen[s]) { seen[s] = 1; years.push(s); } };
    for (let y = start + 1; y >= start - 3; y--) add(y + '/' + (y + 1));
    add(session);
    sEl.innerHTML = '<option value="">Default (' + _esc(live.session) + ')</option>' +
      years.map(s => '<option value="' + _esc(s) + '">' + _esc(s) + '</option>').join('');
    tEl.innerHTML = '<option value="">Default (Term ' + _esc(live.term) + ')</option>' +
      [1, 2, 3].map(n => '<option value="' + n + '">Term ' + n + '</option>').join('');
    sEl.value = session || '';
    tEl.value = term ? String(term) : '';
    _onTaskPeriodChange();
  }
  // Effective period of the form: a blank field follows the Questions-tab default.
  function _taskPeriodFromForm() {
    const live = _livePeriod();
    const s = document.getElementById('taskSession')?.value || '';
    const t = document.getElementById('taskTerm')?.value || '';
    if (!s && !t) return { custom: false, session: live.session, term: live.term };
    return { custom: true, session: s || live.session, term: parseInt(t || live.term, 10) };
  }
  function _onTaskPeriodChange() {
    const hint = document.getElementById('taskPeriodHint');
    if (!hint) return;
    const live = _livePeriod();
    const p = _taskPeriodFromForm();
    const label = p.session + ' · Term ' + p.term;
    if (!p.custom) {
      hint.style.color = 'var(--text-4)';
      hint.textContent = 'Follows the default set in the Questions tab (' + label + '). It changes automatically if you change that default.';
    } else if (p.session === live.session && Number(p.term) === Number(live.term)) {
      hint.style.color = 'var(--text-4)';
      hint.textContent = 'Fixed to ' + label + ' (same as the current default, but it will not move if the default changes).';
    } else {
      hint.style.color = 'var(--warning, #b45309)';
      hint.textContent = 'Students get ' + label + ' questions on task days, even though the default is ' + live.session + ' · Term ' + live.term + '.';
    }

    // The class whose questions the task uses may have nothing in this period yet.
    try {
      const QL  = window.QuestionLoader;
      const src = _taskSourceClassKey();
      const isLive = p.session === live.session && Number(p.term) === Number(live.term);
      if (p.custom && !isLive && src && QL && QL.classHasPeriod && !QL.classHasPeriod(src, p)) {
        hint.style.color = 'var(--danger)';
        hint.textContent += ' ' + _xcLabel(src) + ' has no questions for ' + label + ' yet, so students would get the default period instead.';
      }
    } catch (e) { /* hint only */ }

    // The subject lists depend on the period, so redraw them when it changes them.
    if (_taskSubjSig !== null && _getSubjectsForCurrentScope().join('|') !== _taskSubjSig) _onTaskTargetChange();
  }

  function _clearTaskFormDates() {
    const datesEl = document.getElementById('tasksDates');
    if (datesEl) datesEl.innerHTML = '';
  }

  function _clearTaskForm() {
    const activeEl    = document.getElementById('tasksActive');
    const titleEl     = document.getElementById('tasksTitle');
    const messageEl   = document.getElementById('tasksMessage');
    const startEl     = document.getElementById('taskStartDate');
    const endEl       = document.getElementById('taskEndDate');
    const durationEl  = document.getElementById('taskDurationMs');
    if (activeEl)   activeEl.checked  = false;
    if (titleEl)    titleEl.value     = '';
    if (messageEl)  messageEl.value   = '';
    if (startEl)    startEl.value     = '';
    if (endEl)      endEl.value       = '';
    if (durationEl) durationEl.value  = '';
    const pmEl = document.getElementById('taskProctorMode'); if (pmEl) { pmEl.value = 'off'; pmEl.onchange && pmEl.onchange(); }
    const smEl = document.getElementById('taskScreenMode'); if (smEl) { smEl.value = 'off'; smEl.onchange && smEl.onchange(); }
    const siEl = document.getElementById('taskScreenInterval'); if (siEl) siEl.value = '30';
    const suEl = document.getElementById('taskScreenUnsupported'); if (suEl) suEl.value = 'block';
    document.querySelectorAll('.task-day-cb').forEach(cb => { cb.checked = false; });
    document.querySelectorAll('.recurring-day-subj-cb').forEach(cb => { cb.checked = false; });
    _clearTaskFormDates();
    _editingExamClass = null;
    const xcEl = document.getElementById('taskExamClass'); if (xcEl) xcEl.value = '';
    _populateTaskPeriod('', '');
    _onTaskTargetChange();
  }

  function _currentTaskDocId() {
    const prefix = _taskScope !== 'once' ? 'weekly' : '';

    if (_assignScope === 'all') return prefix || 'global';

    if (_assignScope === 'class') {
      const sel = document.getElementById('taskTargetClass');
      const cls = sel ? sel.value.trim() : '';
      if (!cls) return null;
      const key = 'class_' + cls.replace(/\s+/g,'').toLowerCase();
      return prefix ? prefix + '_' + key : key;
    }

    if (_assignScope === 'student') {
      const sel = document.getElementById('taskTargetStudent');
      const uid = sel ? sel.value.trim() : '';
      if (!uid) return null;
      const key = 'student_' + uid;
      return prefix ? prefix + '_' + key : key;
    }

    return null;
  }

  function _onTaskTargetChange() {
    _refreshTaskExamClass();
    _taskSubjSig = _getSubjectsForCurrentScope().join('|');
    _onTaskPeriodHintOnly();
    if (_taskScope !== 'once') {
      _renderRecurringSubjectPicker();
      return;
    }

    const datesEl = document.getElementById('tasksDates');
    if (!datesEl) return;
    // Re-draw each date row for the new target's subject list, keeping every
    // subject the teacher had already ticked that still exists for that target.
    const data = Array.from(datesEl.querySelectorAll('.task-date-row')).map(r => ({
      date: r.dataset.date,
      checked: Array.from(r.querySelectorAll('.date-subj-cb:checked')).map(cb => cb.value),
    }));
    datesEl.innerHTML = '';
    data.forEach(row => _appendDateItem(row.date, row.checked));
  }

  // ── Task questions from another class ───────────────────
  // A class (A) can be opened to another class (B) in the Questions tab. A task for
  // B can then use A's questions: B's students take A's exams that day, for the
  // subjects, session and term the task names.
  let _taskSubjSig       = null;   // subject list the form was last drawn with
  let _editingExamClass  = null;   // exam class of the task being edited (may no longer be open)

  function _classKeyOf(str) { return String(str == null ? '' : str).replace(/\s+/g, '').toLowerCase(); }

  function _xcLabel(key) {
    return String(key || '').replace(/^([a-z]+)(\d+)$/i, function (m, a, b) { return a.toUpperCase() + ' ' + b; }).toUpperCase();
  }

  // Key of the class the task is FOR (the class itself, or the chosen student's class).
  function _taskTargetClassKey() {
    if (_assignScope === 'class') {
      const sel = document.getElementById('taskTargetClass');
      return _classKeyOf(sel ? sel.value : '');
    }
    if (_assignScope === 'student') {
      const sel = document.getElementById('taskTargetStudent');
      const uid = sel ? sel.value.trim() : '';
      const student = uid ? _msgStudentCache.find(s => s.id === uid) : null;
      return _classKeyOf(student ? student.cls : '');
    }
    return '';
  }

  // Class whose questions were picked in the form, or '' for the target's own class.
  function _taskExamClassFromForm() {
    if (_assignScope === 'all') return '';
    const el  = document.getElementById('taskExamClass');
    const v   = el ? _classKeyOf(el.value) : '';
    return (v && v !== _taskTargetClassKey()) ? v : '';
  }

  // The class whose question bank the task really reads.
  function _taskSourceClassKey() {
    return _taskExamClassFromForm() || _taskTargetClassKey();
  }

  function _refreshTaskExamClass() {
    const wrap = document.getElementById('taskExamClassWrap');
    const sel  = document.getElementById('taskExamClass');
    if (!wrap || !sel) return;
    const own  = _taskTargetClassKey();
    const QL   = window.QuestionLoader;
    const open = (own && _assignScope !== 'all' && QL && QL.openClassesFor) ? QL.openClassesFor(own) : [];
    const prev = _classKeyOf(sel.value);

    // A task being edited may point at a class that has since been closed. Keep it
    // visible (and flagged) so the teacher can see and fix it instead of losing it silently.
    const stale = (_editingExamClass && own && _editingExamClass !== own && open.indexOf(_editingExamClass) < 0)
      ? _editingExamClass : '';

    if (!open.length && !stale) {
      sel.innerHTML = '<option value="">Own class</option>';
      wrap.style.display = 'none';
      return;
    }

    let html = '<option value="">Own class (' + _esc(_xcLabel(own)) + ')</option>';
    open.forEach(k => { html += '<option value="' + _esc(k) + '">' + _esc(_xcLabel(k)) + ' exams</option>'; });
    if (stale) html += '<option value="' + _esc(stale) + '">' + _esc(_xcLabel(stale)) + ' exams (no longer open)</option>';
    sel.innerHTML = html;
    sel.value = (prev && (open.indexOf(prev) >= 0 || prev === stale)) ? prev : '';
    wrap.style.display = '';

    const hint = document.getElementById('taskExamClassHint');
    if (hint) {
      const cur = _classKeyOf(sel.value);
      if (!cur || cur === own) {
        hint.style.color = 'var(--text-4)';
        hint.textContent = 'Students use their own class questions. Pick a class here to set this task on that class\u2019s exams instead.';
      } else if (cur === stale) {
        hint.style.color = 'var(--danger)';
        hint.textContent = _xcLabel(cur) + ' exams are no longer open to ' + _xcLabel(own) + '. Open them again in the Questions tab, or switch back to the own class, before saving.';
      } else {
        hint.style.color = 'var(--text-4)';
        hint.textContent = _xcLabel(own) + ' students will take ' + _xcLabel(cur) + ' questions on task days. The subjects below come from ' + _xcLabel(cur) + '.';
      }
    }
  }

  // Keeps the period hint (which names the class that is short of questions) current.
  function _onTaskPeriodHintOnly() {
    try {
      const hint = document.getElementById('taskPeriodHint');
      if (!hint) return;
      const saved = _taskSubjSig;
      _taskSubjSig = null;            // stops _onTaskPeriodChange from redrawing the lists again
      _onTaskPeriodChange();
      _taskSubjSig = saved;
    } catch (e) { /* hint only */ }
  }

  function _getSubjectsForCurrentScope() {
    const QL     = window.QuestionLoader;
    const period = _taskPeriodFromForm();

    // Subjects of a class in a session/term. A period that has no questions for the class
    // is served the default period's questions to students, so list those subjects too.
    function fromBank(clsKey) {
      if (QL && QL.subjectsFor) {
        let list = QL.subjectsFor(clsKey, period);
        if (!list.length && period.custom) list = QL.subjectsFor(clsKey, _livePeriod());
        return list;
      }
      const qBank = window.questions || {};
      if (!clsKey) {
        const all = new Set();
        Object.values(qBank).forEach(cls => Object.keys(cls).forEach(s => all.add(s)));
        return [...all].sort();
      }
      return Object.keys(qBank[clsKey] || {}).sort();
    }

    if (_assignScope === 'all') return fromBank('');

    const target = _taskTargetClassKey();
    if (!target) return [];
    return fromBank(_taskExamClassFromForm() || target);
  }

  function addTaskDate() {
    const container = document.getElementById('tasksDates');
    if (!container) return;
    const dateInput = document.getElementById('newTaskDate');
    const val = dateInput ? dateInput.value.trim() : '';
    if (!val) { UI.toast('Please select a date first.', 'warning'); return; }
    const existing = Array.from(container.querySelectorAll('.task-date-row')).map(r => r.dataset.date);
    if (existing.includes(val)) { UI.toast('This date is already in the list.', 'warning'); return; }
    _appendDateItem(val, []);
    if (dateInput) dateInput.value = '';
  }

  function _appendDateItem(dateStr, preselected) {
    const container = document.getElementById('tasksDates');
    if (!container) return;
    preselected = preselected || [];

    const subjects = _getSubjectsForCurrentScope();
    const parts    = dateStr.split('-');
    const label    = new Date(+parts[0], +parts[1] - 1, +parts[2])
      .toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric' });

    const subjectCheckboxesHtml = subjects.length > 0
      ? subjects.map(subj => `
          <label style="display:flex;align-items:center;gap:.5rem;padding:.3125rem .625rem;cursor:pointer;
                        border-bottom:1px solid var(--border);"
                 onmouseenter="this.style.background='var(--accent-subtle)'"
                 onmouseleave="this.style.background=''">
            <input type="checkbox" class="date-subj-cb" value="${_esc(subj)}"
                   ${preselected.includes(subj) ? 'checked' : ''}
                   style="width:.875rem;height:.875rem;accent-color:var(--accent);cursor:pointer;" />
            <span style="font-size:var(--text-sm);color:var(--text-1);">${_esc(subj)}</span>
          </label>`).join('')
      : `<p style="font-size:var(--text-sm);color:var(--text-3);padding:.5rem .75rem;font-style:italic;">
           No subjects available.</p>`;

    const div = document.createElement('div');
    div.className    = 'task-date-row';
    div.dataset.date = dateStr;
    div.style.cssText = `border:1.5px solid var(--accent-border);border-radius:8px;
      overflow:hidden;margin-bottom:.5rem;background:var(--bg-base);`;

    div.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;
                  padding:.5rem .75rem;background:var(--accent-subtle);cursor:pointer;"
           onclick="this.nextElementSibling.style.display =
                    this.nextElementSibling.style.display === 'none' ? '' : 'none'">
        <div style="display:flex;align-items:center;gap:.5rem;">
          <span style="font-size:var(--text-sm);font-weight:700;color:var(--accent-text);">${_esc(label)}</span>
          <span class="date-subj-count" style="font-size:var(--text-xs);font-weight:600;color:var(--text-3);">
            (all subjects)</span>
        </div>
        <div style="display:flex;align-items:center;gap:.375rem;">
          <span style="font-size:var(--text-xs);color:var(--accent);">▾ subjects</span>
          <button onclick="event.stopPropagation();this.closest('.task-date-row').remove()"
                  style="background:none;border:none;cursor:pointer;font-size:1rem;
                         line-height:1;padding:2px 4px;color:var(--danger);">×</button>
        </div>
      </div>
      <div style="border-top:1px solid var(--border);">
        <div style="display:flex;align-items:center;justify-content:space-between;
                    padding:.375rem .75rem;background:var(--bg-subtle);
                    border-bottom:1px solid var(--border);">
          <span style="font-size:var(--text-xs);font-weight:600;color:var(--text-3);">
            Subjects <span style="font-weight:400;">(leave all unchecked = no restriction)</span>
          </span>
          <div style="display:flex;gap:.375rem;">
            <button onclick="Teacher._selectAllDateSubjects(this)"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--accent);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">All</button>
            <span style="color:var(--border-strong);">·</span>
            <button onclick="Teacher._clearDateSubjects(this)"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">None</button>
          </div>
        </div>
        <div class="date-subj-list" style="max-height:130px;overflow-y:auto;">
          ${subjectCheckboxesHtml}
        </div>
      </div>`;

    container.appendChild(div);
    div.querySelectorAll('.date-subj-cb').forEach(cb => {
      cb.addEventListener('change', () => _updateDateSubjCount(div));
    });
    _updateDateSubjCount(div);
  }

  function _updateDateSubjCount(rowEl) {
    const checked = rowEl.querySelectorAll('.date-subj-cb:checked').length;
    const label   = rowEl.querySelector('.date-subj-count');
    if (!label) return;
    label.textContent = checked === 0 ? '(all subjects)' : `(${checked} subject${checked !== 1 ? 's' : ''} required)`;
    label.style.color = checked === 0 ? 'var(--text-3)' : 'var(--accent)';
  }

  function _selectAllDateSubjects(btn) {
    const row = btn.closest('.task-date-row');
    if (!row) return;
    row.querySelectorAll('.date-subj-cb').forEach(cb => { cb.checked = true; });
    _updateDateSubjCount(row);
  }

  function _clearDateSubjects(btn) {
    const row = btn.closest('.task-date-row');
    if (!row) return;
    row.querySelectorAll('.date-subj-cb').forEach(cb => { cb.checked = false; });
    _updateDateSubjCount(row);
  }

  // ── Editing an existing task ─────────────────────────────
  // While editing, the recurrence type and the target (everyone / class /
  // student) are locked, because together they decide which Firestore document
  // the task lives in. To move a task to a different target, delete it and
  // create a new one.
  let _editingTaskId = null;

  function _setTaskIdentityLocked(locked) {
    ['taskScopeAll', 'taskScopeWeekly', 'taskScopeRange',
     'taskAssignAll', 'taskAssignClass', 'taskAssignStudent',
     'taskTargetClass', 'taskTargetStudent'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.disabled      = !!locked;
      el.style.opacity = locked ? '0.55' : '';
      el.style.cursor  = locked ? 'not-allowed' : '';
    });
  }

  function _exitTaskEditMode() {
    if (!_editingTaskId) return;
    _editingTaskId = null;
    _setTaskIdentityLocked(false);
    const banner = document.getElementById('taskEditBanner');
    if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
    const cancel = document.getElementById('cancelTaskEditBtn');
    if (cancel) cancel.style.display = 'none';
    const save = document.getElementById('saveTasksBtn');
    if (save) save.innerHTML = 'Save &amp; Apply';
    _clearTaskForm();
  }

  function cancelTaskEdit() {
    _exitTaskEditMode();
  }

  function _selectHas(sel, value) {
    return Array.from(sel.options).some(o => o.value === String(value));
  }

  async function editTask(docId) {
    if (!docId) return;

    // `docId` is a task id; several tasks can share one document.
    const taskId = docId;
    docId = Tasks.targetId(taskId);
    let d;
    try {
      d = await _readTask(taskId);
      if (!d) { UI.toast('That task no longer exists.', 'warning'); return; }
    } catch (err) {
      console.error('[teacher] editTask load error:', err);
      UI.toast('Could not load the task.', 'error');
      return;
    }

    // Leave any edit already in progress, then start from a clean form.
    if (_editingTaskId) { _editingTaskId = null; _setTaskIdentityLocked(false); }
    _clearTaskForm();

    const wd  = Array.isArray(d.weeklyDays) ? d.weeklyDays : [];
    const rec = d.recurrence || (wd.length > 0 ? 'weekly' : 'once');

    // Who the task is for comes from the document id (that is what the
    // students' apps listen to).
    let scope = 'all';
    if (/^(weekly_)?class_/.test(docId))        scope = 'class';
    else if (/^(weekly_)?student_/.test(docId)) scope = 'student';

    _setTaskScope(rec);
    _setAssignScope(scope);

    if (scope === 'class') {
      const sel = document.getElementById('taskTargetClass');
      const cls = d.className || '';
      if (sel && cls) {
        if (!_selectHas(sel, cls)) sel.insertAdjacentHTML('beforeend', '<option value="' + _esc(cls) + '">' + _esc(cls) + '</option>');
        sel.value = cls;
      }
    } else if (scope === 'student') {
      const sel = document.getElementById('taskTargetStudent');
      const uid = d.studentUid || docId.replace(/^(weekly_)?student_/, '');
      if (sel && uid) {
        if (!_selectHas(sel, uid)) sel.insertAdjacentHTML('beforeend', '<option value="' + _esc(uid) + '">' + _esc(d.studentName || uid) + '</option>');
        sel.value = uid;
      }
    }

    // The class whose questions the task uses (blank = the target's own class).
    _editingExamClass = d.examClass ? _classKeyOf(d.examClass) : null;

    // The target is now known, so the subject lists can be built.
    _onTaskTargetChange();
    if (_editingExamClass) {
      const xs = document.getElementById('taskExamClass');
      if (xs && _selectHas(xs, _editingExamClass)) xs.value = _editingExamClass;
      // Rebuild the subject lists from that class's bank.
      _onTaskTargetChange();
    }

    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined && v !== null) el.value = v; };
    const activeEl = document.getElementById('tasksActive');
    if (activeEl) activeEl.checked = d.active === true;
    setVal('tasksTitle', d.title || '');
    setVal('tasksMessage', d.message || '');
    _populateTaskPeriod(d.session || '', d.term || '');

    const durEl = document.getElementById('taskDurationMs');
    if (durEl) {
      const ms = d.durationMs ? String(d.durationMs) : '';
      if (ms && !_selectHas(durEl, ms)) {
        durEl.insertAdjacentHTML('beforeend', '<option value="' + ms + '">' + Math.round(+ms / 60000) + ' minutes</option>');
      }
      durEl.value = ms;
    }

    const pm = document.getElementById('taskProctorMode');
    if (pm) { pm.value = d.proctorMode || 'off'; pm.onchange && pm.onchange(); }
    const pi = document.getElementById('taskProctorInterval');
    if (pi && d.proctorIntervalSec && _selectHas(pi, d.proctorIntervalSec)) pi.value = String(d.proctorIntervalSec);
    const sm = document.getElementById('taskScreenMode');
    if (sm) { sm.value = d.screenMode || 'off'; sm.onchange && sm.onchange(); }
    const si = document.getElementById('taskScreenInterval');
    if (si && d.screenIntervalSec && _selectHas(si, d.screenIntervalSec)) si.value = String(d.screenIntervalSec);
    setVal('taskScreenUnsupported', d.screenUnsupported === 'camera' ? 'camera' : 'block');

    if (rec === 'once') {
      const dates = Array.from(new Set(Array.isArray(d.dates) ? d.dates : [])).sort();
      const ds    = d.dateSubjects || {};
      dates.forEach(dt => _appendDateItem(dt, Array.isArray(ds[dt]) ? ds[dt] : []));
    } else {
      setVal('taskStartDate', d.startDate || '');
      setVal('taskEndDate', d.endDate || '');
      document.querySelectorAll('.task-day-cb').forEach(cb => { cb.checked = wd.indexOf(cb.value) !== -1; });
      _renderRecurringSubjectPicker();
      const ds = d.dateSubjects || {};
      Object.keys(ds).forEach(day => {
        (Array.isArray(ds[day]) ? ds[day] : []).forEach(subj => {
          document.querySelectorAll('.recurring-day-subj-cb[data-day="' + day + '"]').forEach(cb => {
            if (cb.value === subj) cb.checked = true;
          });
        });
        _updateDaySubjCount(day);
      });
    }

    _editingTaskId = taskId;
    _setTaskIdentityLocked(true);

    const banner = document.getElementById('taskEditBanner');
    if (banner) {
      banner.style.display = '';
      banner.innerHTML = '<strong>Editing: ' + _esc(d.title || 'Untitled task') + '</strong><br>' +
        'The recurrence type and who it is assigned to cannot change while editing. ' +
        'To move a task to someone else, delete it and create a new one.';
    }
    const cancel = document.getElementById('cancelTaskEditBtn');
    if (cancel) cancel.style.display = '';
    const save = document.getElementById('saveTasksBtn');
    if (save) save.innerHTML = 'Save changes';
    if (banner && banner.scrollIntoView) banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function saveTasksConfig() {
    const editingId = _editingTaskId;
    const docId = editingId ? Tasks.targetId(editingId) : _currentTaskDocId();
    if (!docId) {
      if (_assignScope === 'class')   { UI.toast('Please select a class.',   'warning'); return; }
      if (_assignScope === 'student') { UI.toast('Please select a student.', 'warning'); return; }
      UI.toast('No valid target selected.', 'warning');
      return;
    }

    const active  = !!document.getElementById('tasksActive')?.checked;
    const title   = document.getElementById('tasksTitle')?.value.trim()   || '';
    const message = document.getElementById('tasksMessage')?.value.trim() || '';

    const durationRaw = document.getElementById('taskDurationMs')?.value;
    const durationMs  = durationRaw ? parseInt(durationRaw, 10) : null;

    if (!title) { UI.toast('Please enter a task title.', 'warning'); return; }
    const proctorMode = document.getElementById('taskProctorMode')?.value || 'off';
    const proctorIntervalSec = parseInt(document.getElementById('taskProctorInterval')?.value || '60', 10);
    const screenMode = document.getElementById('taskScreenMode')?.value || 'off';
    const screenIntervalSec = parseInt(document.getElementById('taskScreenInterval')?.value || '30', 10);
    const screenUnsupported = document.getElementById('taskScreenUnsupported')?.value === 'camera' ? 'camera' : 'block';

    let payload;

    if (_taskScope === 'once') {
      const dateRows = Array.from(document.querySelectorAll('.task-date-row'));
      if (dateRows.length === 0) { UI.toast('Please add at least one date.', 'warning'); return; }

      let dates          = Array.from(new Set(dateRows.map(r => r.dataset.date).filter(Boolean))).sort();
      const _todayChk    = (window.Tasks && Tasks._localDateStr) ? Tasks._localDateStr() : '';
      if (dates.length === 0) { UI.toast('Please add at least one date.', 'warning'); return; }
      if (!_editingTaskId && _todayChk && dates.every(d => d < _todayChk)) {
        UI.toast('Every date is in the past, so students would never see this task. Pick today or a later date.', 'warning', 6000);
        return;
      }
      const dateSubjects = {};
      dateRows.forEach(row => {
        dateSubjects[row.dataset.date] =
          [...row.querySelectorAll('.date-subj-cb:checked')].map(cb => cb.value);
      });

      // A new task cannot be done on a day that has already gone.
      if (!_editingTaskId && _todayChk) {
        const kept = dates.filter(d => d >= _todayChk);
        if (kept.length < dates.length) {
          UI.toast('Past dates were left out, because students can no longer do them.', 'warning', 5000);
          Object.keys(dateSubjects).forEach(d => { if (d < _todayChk) delete dateSubjects[d]; });
          dates = kept;
        }
      }

      payload = {
        recurrence:  'once',
        active, title,
        message:     message || 'Complete the required exams on the scheduled dates.',
        dates,
        dateSubjects,
        durationMs:  durationMs || null,
        proctorMode, proctorIntervalSec,
        screenMode, screenIntervalSec, screenUnsupported,
        assignScope: _assignScope,
        updatedAt:   firebase.firestore.FieldValue.serverTimestamp(),
      };

      if (_assignScope === 'class') {
        const sel = document.getElementById('taskTargetClass');
        if (sel) payload.className = sel.value;
      }
      if (_assignScope === 'student') {
        const sel = document.getElementById('taskTargetStudent');
        const opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
        if (sel)  payload.studentUid  = sel.value;
        if (opt)  payload.studentName = opt.text;
      }

    } else {
      const startDate = document.getElementById('taskStartDate')?.value.trim() || '';
      const endDate   = document.getElementById('taskEndDate')?.value.trim()   || null;

      if (!startDate) { UI.toast('Please set a start date.', 'warning'); return; }
      if (endDate && endDate < startDate) {
        UI.toast('End date must be after start date.', 'warning'); return;
      }

      const checkedDays = [...document.querySelectorAll('.task-day-cb:checked')].map(cb => cb.value);
      if (_taskScope === 'weekly' && checkedDays.length === 0) {
        UI.toast('Please select at least one day of the week.', 'warning'); return;
      }

      const dateSubjects = {};
      const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
      dayNames.forEach(day => {
        const selected = [...document.querySelectorAll(`.recurring-day-subj-cb[data-day="${day}"]:checked`)]
          .map(cb => cb.value);
        if (selected.length > 0) dateSubjects[day] = selected;
      });

      payload = {
        recurrence:  _taskScope,
        active, title,
        message:     message || 'Complete the required exams on the scheduled dates.',
        startDate,
        endDate:     endDate || null,
        weeklyDays:  checkedDays,
        dateSubjects,
        durationMs:  durationMs || null,
        proctorMode, proctorIntervalSec,
        screenMode, screenIntervalSec, screenUnsupported,
        assignScope: _assignScope,
        updatedAt:   firebase.firestore.FieldValue.serverTimestamp(),
      };

      if (_assignScope === 'class') {
        const sel = document.getElementById('taskTargetClass');
        if (sel) payload.className = sel.value;
      }
      if (_assignScope === 'student') {
        const sel = document.getElementById('taskTargetStudent');
        const opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
        if (sel)  payload.studentUid  = sel.value;
        if (opt)  payload.studentName = opt.text;
      }
    }

    // Questions from another class: only a class that is open to the target class.
    const _xc = _taskExamClassFromForm();
    if (_xc) {
      const _ownKey = _taskTargetClassKey();
      const _openNow = (window.QuestionLoader && QuestionLoader.openClassesFor) ? QuestionLoader.openClassesFor(_ownKey) : [];
      if (_openNow.indexOf(_xc) < 0) {
        UI.toast(_xcLabel(_xc) + ' exams are not open to ' + _xcLabel(_ownKey) + '. Open them in the Questions tab first, or pick the own class.', 'warning', 7000);
        return;
      }
      payload.examClass = _xc;
    } else {
      payload.examClass = null;
    }

    // Session/term: blank fields follow the Questions-tab default; otherwise pinned.
    const _pp = _taskPeriodFromForm();
    if (_pp.custom) {
      payload.session = _pp.session;
      payload.term    = _pp.term;
      payload.periodKey = (window.QuestionLoader && QuestionLoader.periodKey(_pp.session, _pp.term)) || '';
      if (!payload.periodKey) { UI.toast('Pick a valid session and term.', 'warning'); return; }
    } else {
      payload.session = null; payload.term = null; payload.periodKey = null;
    }
    // Warn when the chosen period has no questions for the target class.
    try {
      const QL = window.QuestionLoader;
      const _srcKey = _taskSourceClassKey();
      if (_pp.custom && QL && QL.classHasPeriod && _srcKey &&
          !QL.classHasPeriod(_srcKey, _pp) &&
          !(_pp.session === _livePeriod().session && Number(_pp.term) === Number(_livePeriod().term))) {
        const okP = await UI.confirmAction('There are no questions for ' + _xcLabel(_srcKey) + ' in ' + _pp.session + ' · Term ' + _pp.term +
          ' yet. Until you add some, students will get the default period instead. Save anyway?');
        if (!okP) return;
      }
    } catch (pe) { console.warn('[teacher] period check failed:', pe); }

    // The stored copy of the task being edited (null for a new task).
    let prevData = null;
    if (editingId) {
      try { prevData = await _readTask(editingId); }
      catch (checkErr) {
        console.warn('[teacher] saveTasksConfig could not read the task:', checkErr);
        UI.toast('Could not load the task. Check your connection and try again.', 'error');
        return;
      }
      if (!prevData) { UI.toast('That task was deleted while you were editing it.', 'warning'); _exitTaskEditMode(); return; }
    }

    // When the task was first created; it never counts for days before that.
    const todayLocal = Tasks._localDateStr();
    if (prevData) {
      if (prevData.createdOn) payload.createdOn = prevData.createdOn;
      if (prevData.createdMs) payload.createdMs = prevData.createdMs;
    } else {
      payload.createdOn = todayLocal;
      payload.createdMs = Date.now();
    }

    // A recurring task whose date window contains none of the chosen weekdays
    // would save fine and then never show up for anyone.
    if (payload.recurrence !== 'once' && Tasks._resolveTaskDates(payload).length === 0) {
      UI.toast('None of the selected days fall between the start and end dates (from today on, for a new task). Adjust the dates or days.', 'warning', 6000);
      return;
    }

    // Tasks on the same day are combined into one exam. The exception is a task
    // that needs a different question set, so only that case is worth asking about.
    // Not asked again for a title/message-only edit of an already active task.
    const scheduleChanged = !prevData || prevData.active !== true ||
      _taskReqFingerprint(prevData) !== _taskReqFingerprint(payload);
    if (payload.active && scheduleChanged) {
      let clash = null;
      try { clash = await _findClash(docId, editingId, payload); }
      catch (e) { console.warn('[teacher] overlap check failed:', e); }
      if (clash) {
        const okClash = await UI.confirmAction(
          '"' + clash.title + '" falls on ' + clash.days + ' too, but uses a different session, term ' +
          'or class\u2019s questions, so the two cannot be one exam. Students will take two parts on those days. Save anyway?'
        );
        if (!okClash) return;
      }
    }

    if (prevData && prevData.active === true &&
        _taskReqFingerprint(prevData) !== _taskReqFingerprint(payload)) {
      const okEdit = await UI.confirmAction(
        'These changes alter what students must do (dates, subjects, time limit or monitoring). ' +
        'Students who already completed the current session will need to do it again. Save anyway?'
      );
      if (!okEdit) return;
    }

    // Stamp the task version. A new task and any change to what students must
    // do gets a new `rev`, so earlier completions do not carry over. A
    // title/message-only edit keeps it.
    if (prevData && _taskReqFingerprint(prevData) === _taskReqFingerprint(payload)) {
      if (prevData.rev) payload.rev = prevData.rev;
    } else {
      payload.rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    const btn = document.getElementById('saveTasksBtn');
    UI.setLoading(btn, true);
    try {
      await _writeTask(docId, editingId, () => payload);
      const wasEditing = !!_editingTaskId;
      if (active) {
        UI.toast(wasEditing ? 'Task updated.' : 'Task saved.', 'success');
      } else {
        UI.toast('Task saved but it is INACTIVE, so students cannot see it yet. Use Activate in the list below.', 'warning', 7000);
      }
      if (wasEditing) _exitTaskEditMode(); else _clearTaskForm();
    } catch (err) {
      console.error('[teacher] saveTasksConfig error:', err);
      UI.toast('Failed to save task' + (err?.code ? ' (' + err.code + ')' : '') + '.', 'error');
    } finally {
      UI.setLoading(btn, false);
    }
  }
  
  // ── Reading and writing single tasks ─────────────────────
  async function _readTask(taskId) {
    const docId = Tasks.targetId(taskId);
    const snap  = await Db().collection('coachingTasks').doc(docId).get();
    if (!snap.exists) return null;
    const found = Tasks.tasksInDoc(docId, snap.data()).find(t => t.id === taskId);
    return found ? found.data : null;
  }

  // Changes ONE task inside its document, in a transaction so the other tasks
  // there are never lost. `taskId` null adds a new task. `change` gets the
  // current task and returns the new one, or null to delete it.
  async function _writeTask(docId, taskId, change) {
    const ref = Db().collection('coachingTasks').doc(docId);
    await Db().runTransaction(async tx => {
      const snap    = await tx.get(ref);
      const current = snap.exists ? (snap.data() || {}) : {};
      const tasks   = Tasks.tasksInDoc(docId, current);
      let key, old = null;
      if (taskId) {
        const found = tasks.find(t => t.id === taskId);
        if (!found) throw Object.assign(new Error('task gone'), { code: 'not-found' });
        key = Tasks.parseTaskId(taskId).key;
        old = found.data;
      } else {
        key = tasks.some(t => t.id === docId)
          ? 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
          : '';
      }
      const next = Tasks.docWithTask(current, key, change(old));
      if (next) tx.set(ref, next); else tx.delete(ref);
    });
  }

  // First active task for the same target (one-time or recurring) that shares
  // an upcoming day with `payload`.
  async function _findClash(docId, ownTaskId, payload) {
    const base   = docId.replace(/^weekly_/, '');
    const docIds = (base === 'global' || base === 'weekly') ? ['global', 'weekly'] : [base, 'weekly_' + base];
    const today  = Tasks._localDateStr();
    const mine   = new Set(Tasks._resolveTaskDates(payload, { fromDate: today }));
    for (const id of docIds) {
      const snap = await Db().collection('coachingTasks').doc(id).get();
      if (!snap.exists) continue;
      for (const t of Tasks.tasksInDoc(id, snap.data())) {
        if (t.id === ownTaskId || t.data.active !== true) continue;
        const own = _taskTargetClassKey();
        if (Tasks.sourceKey(t.data, own) === Tasks.sourceKey(payload, own)) continue;
        const shared = Tasks._resolveTaskDates(t.data, { fromDate: today }).filter(d => mine.has(d));
        if (!shared.length) continue;
        const days = shared.slice(0, 3).map(d => {
          const p = d.split('-');
          return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        }).join(', ') + (shared.length > 3 ? ' and ' + (shared.length - 3) + ' more day(s)' : '');
        return { title: t.data.title || 'Untitled task', days };
      }
    }
    return null;
  }

  function _startGlobalStudentCache() {
  _cancel('msgStudents');
  _msgStudentCache = [];
  const unsub = Db().collection('students').orderBy('name').onSnapshot(snap => {
    _msgStudentCache = [];
    snap.forEach(doc => {
      const s = doc.data();
      _msgStudentCache.push({
        id:                doc.id,
        name:              s.name           || '',
        cls:               s.class          || '',
        timetableGroup:    s.timetableGroup || '',
        coachingCompleted: s.coachingCompleted || {},
        coachingCompletedDocs: s.coachingCompletedDocs || {},
      });
    });
    _populateMsgSingleSelect();
    _populateMsgCheckboxList();
    _populateTaskStudentSelect();

    // If group member list is visible, refresh it to reflect latest state
    if (_ttSelectedScope === 'group' && (_ttSelectedGroupName || '').trim()) {
      _ttRenderGroupMembers();
    }

    const existingTasksList = document.getElementById('existingTasksList');
    if (existingTasksList) {
      Db().collection('coachingTasks').get().then(snap => {
        _renderExistingTasksList(snap.docs);
      }).catch(() => {});
    }
  });
  _reg('msgStudents', unsub);
}

  function _loadTasksManager() {
  _exitTaskEditMode();
  _cancel('tasksManager');
  _taskScope   = 'once';
  _assignScope = 'all';
  _populateTaskPeriod('', '');

  _cancel('taskClassList');
  const unsubClasses = Db().collection('students').onSnapshot(snap => {
    const classes = new Set();
    snap.forEach(doc => { const c = doc.data().class; if (c) classes.add(c); });
    const sel = document.getElementById('taskTargetClass');
    if (sel) {
      const previous = sel.value;
      let html = '<option value="">Select a class...</option>';
      [...classes].sort().forEach(c => { html += `<option value="${_esc(c)}">${_esc(c)}</option>`; });
      sel.innerHTML = html;
      // The list is rebuilt whenever ANY student document changes; do not
      // throw away what the teacher already picked.
      if (previous && classes.has(previous)) sel.value = previous;
    }
  });
  _reg('taskClassList', unsubClasses);

  _cancel('tasksList');
  let _tasksBox = document.getElementById('existingTasksList');
  if (!_tasksBox) {
    const panel = document.getElementById('teacher-tasks');
    if (panel) {
      const inner = panel.querySelector('[style*="padding:1.25rem 1.5rem"]') || panel;
      _tasksBox = document.createElement('div');
      _tasksBox.id = 'existingTasksList';
      _tasksBox.style.cssText = 'margin-top:1rem;';
      inner.appendChild(_tasksBox);
    }
  }
  if (_tasksBox) _tasksBox.innerHTML = _skTasks(3);
  const unsubTasks = Db().collection('coachingTasks').onSnapshot(snap => {
    _renderExistingTasksList(snap.docs);
  }, err => {
    console.error('[teacher] Error loading tasks:', err);
    if (_tasksBox) _tasksBox.innerHTML = '<p style="font-size:var(--text-sm);color:var(--danger);">Error loading tasks.</p>';
  });
  _reg('tasksList', unsubTasks);

  // Re-populate form dropdowns from the already-live global cache
  _populateMsgSingleSelect();
  _populateMsgCheckboxList();
  _populateTaskStudentSelect();

  _setTaskScope('once');
}

  function _populateTaskStudentSelect() {
    const sel = document.getElementById('taskTargetStudent');
    if (!sel) return;
    const previous = sel.value;
    let html = '<option value="">Select a student...</option>';
    _msgStudentCache.forEach(s => {
      html += `<option value="${_esc(s.id)}">${_esc(s.name)} (${_esc(s.cls)})</option>`;
    });
    sel.innerHTML = html;
    if (previous && _msgStudentCache.some(s => s.id === previous)) sel.value = previous;
  }

function _renderExistingTasksList(docs) {
    let container = document.getElementById('existingTasksList');
    if (!container) {
      const panel = document.getElementById('teacher-tasks');
      if (!panel) return;
      const inner = panel.querySelector('[style*="padding:1.25rem 1.5rem"]') || panel;
      container = document.createElement('div');
      container.id = 'existingTasksList';
      container.style.cssText = 'margin-top:1rem;';
      inner.appendChild(container);
    }

    // One entry per task (a document can hold several). Skips the legacy
    // 'current' doc and empty {studentName}-only placeholder documents.
    const tasks = [];
    docs.forEach(d => {
      if (d.id === 'current') return;
      Tasks.tasksInDoc(d.id, d.data() || {}).forEach(t => tasks.push({ id: t.id, data: () => t.data }));
    });
    if (tasks.length === 0) { container.innerHTML = ''; _renderStudentProgress([]); return; }

    function scopeLabel(docId) {
      if (docId === 'global')
        return { label:'All Students', color:'var(--accent-text)', bg:'var(--accent-subtle)', border:'var(--accent-border)' };
      if (docId === 'weekly')
        return { label:'Recurring · All', color:'var(--accent-text)', bg:'var(--accent-subtle)', border:'var(--accent-border)' };
      if (docId.startsWith('weekly_class_'))
        return { label:'Recurring · Class: ' + docId.replace('weekly_class_','').toUpperCase(), color:'var(--accent-text)', bg:'var(--accent-subtle)', border:'var(--accent-border)' };
      if (docId.startsWith('weekly_student_'))
        return { label:'Recurring · Student', color:'var(--accent-text)', bg:'var(--accent-subtle)', border:'var(--accent-border)' };
      if (docId.startsWith('class_'))
        return { label:'Class: ' + docId.replace('class_','').toUpperCase(), color:'var(--warning-text)', bg:'var(--warning-subtle)', border:'var(--warning-border)' };
      if (docId.startsWith('student_'))
        return { label:'Student', color:'var(--success-text)', bg:'var(--success-subtle)', border:'var(--success-border)' };
      return { label:docId, color:'var(--text-3)', bg:'var(--bg-subtle)', border:'var(--border)' };
    }

    function resolveStudentName(taskId) {
      const docId = Tasks.targetId(taskId);
      const prefix = docId.startsWith('weekly_student_') ? 'weekly_student_'
                   : docId.startsWith('student_')        ? 'student_'
                   : null;
      if (!prefix) return null;
      const uid   = docId.replace(prefix,'');
      const found = _msgStudentCache.find(s => s.id === uid);
      return found ? found.name + ' (' + found.cls + ')' : uid;
    }

    function isRecurringTask(doc) {
      const d = doc.data();
      return d.recurrence === 'weekly' ||
             d.recurrence === 'range'  ||
             doc.id === 'weekly'       ||
             doc.id.startsWith('weekly_');
    }

    // Finished tasks are kept (for history and reports) but folded away.
    const current  = tasks.filter(t => !_isTaskFinished(t.data()));
    const finished = tasks.filter(t => _isTaskFinished(t.data()));
    const oldWasOpen = !!container.querySelector('.vtx-old-tasks[open]');

    const card = doc => {
        const d           = doc.data();
        const scope       = scopeLabel(Tasks.targetId(doc.id));
        const studentName = resolveStudentName(doc.id);
        const scopeDisp   = studentName
          ? (doc.id.startsWith('weekly_') ? 'Recurring · Student: ' : 'Student: ') + studentName
          : scope.label;

        const recurring = isRecurringTask(doc);

        let datesDisplay;
        if (recurring) {
          const dayList = (d.weeklyDays && d.weeklyDays.length > 0)
          ? d.weeklyDays.join(', ')
          : (d.recurrence === 'range' ? 'All days in range' : '—');
          const start   = d.startDate || '?';
          const end     = d.endDate   || 'open-ended';
          datesDisplay  = `${d.recurrence || 'recurring'} · ${dayList} · ${start} → ${end}`;
        } else {
          datesDisplay = (d.dates || []).join(', ') || '—';
        }

        return '<div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:.5rem .75rem;' +
          'background:var(--bg-base);border:1px solid var(--border);border-radius:8px;padding:.5rem .875rem;">' +
          '<div style="min-width:0;flex:1 1 11rem;">' +
          '<div style="display:flex;align-items:center;gap:.375rem;flex-wrap:wrap;margin-bottom:2px;">' +
          `<span style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);">${_esc(d.title || '—')}</span>` +
          `<span style="font-size:var(--text-xs);font-weight:600;padding:1px 7px;border-radius:99px;` +
          `background:${scope.bg};color:${scope.color};border:1px solid ${scope.border};">${_esc(scopeDisp)}</span>` +
          `<span style="font-size:var(--text-xs);font-weight:600;padding:1px 7px;border-radius:99px;` +
          (d.active
            ? 'background:var(--success-subtle);color:var(--success-text);border:1px solid var(--success-border);'
            : 'background:var(--bg-subtle);color:var(--text-4);border:1px solid var(--border);') +
          '">' + (d.active ? 'Active' : 'Inactive') + '</span>' +
          `<span style="font-size:var(--text-xs);font-weight:600;padding:1px 7px;border-radius:99px;background:var(--bg-subtle);color:var(--text-3);border:1px solid var(--border);">` +
          (d.session ? _esc(d.session + ' · T' + d.term) : 'Default period') + '</span>' +
          (d.examClass
            ? `<span style="font-size:var(--text-xs);font-weight:600;padding:1px 7px;border-radius:99px;background:var(--warning-subtle);color:var(--warning-text);border:1px solid var(--warning-border);">` +
              _esc(_xcLabel(_classKeyOf(d.examClass))) + ' questions</span>'
            : '') +
          '</div>' +
          `<p style="font-size:var(--text-xs);color:var(--text-4);word-break:break-all;">${_esc(datesDisplay)}</p>` +
          '</div>' +
          '<div style="display:flex;gap:.375rem;align-items:center;flex-wrap:wrap;margin-top:1px;">' +
          `<button onclick="Teacher.exportTaskReportPDF('${_esc(doc.id)}')"` +
          ` style="background:var(--accent);color:var(--text-inverse);border:none;cursor:pointer;` +
          `font-size:var(--text-xs);font-weight:700;padding:3px 9px;border-radius:4px;` +
          `white-space:nowrap;font-family:inherit;line-height:1.5;` +
          `transition:background .12s;" ` +
          `onmouseenter="this.style.background='var(--accent-hover)'" onmouseleave="this.style.background='var(--accent)'"` +
          `title="Export attendance & progress report as PDF"><i class="ph ph-file-pdf" style="margin-right:3px;vertical-align:-1px;"></i>PDF</button>` +
          `<button onclick="Teacher.editTask('${_esc(doc.id)}')"` +
          ` style="background:var(--accent);color:var(--text-inverse);border:none;cursor:pointer;` +
          `font-size:var(--text-xs);font-weight:700;padding:3px 9px;border-radius:4px;` +
          `white-space:nowrap;font-family:inherit;line-height:1.5;">Edit</button>` +
          `<button onclick="Teacher.toggleTaskActive('${_esc(doc.id)}', ${d.active ? 'false' : 'true'})"` +
          ` style="background:var(--bg-subtle);color:var(--text-2);border:1px solid var(--border);cursor:pointer;` +
          `font-size:var(--text-xs);font-weight:700;padding:3px 9px;border-radius:4px;` +
          `white-space:nowrap;font-family:inherit;line-height:1.5;">${d.active ? 'Deactivate' : 'Activate'}</button>` +
          `<button class="teacher-delete-task" data-task-id="${_esc(doc.id)}"` +
          ` style="background:none;border:none;cursor:pointer;font-size:1rem;line-height:1;` +
          `padding:2px 4px;color:var(--text-4);"` +
          ` onmouseenter="this.style.color='var(--danger)'"` +
          ` onmouseleave="this.style.color='var(--text-4)'">&times;</button>` +
          '</div>' +
          '</div>';
    };

    container.innerHTML =
      '<div style="border-top:1px solid var(--border);padding-top:1rem;margin-top:.25rem;">' +
      '<h3 style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);margin-bottom:.625rem;">Existing Tasks</h3>' +
      '<div style="display:flex;flex-direction:column;gap:.375rem;">' +
      (current.map(card).join('') || '<p style="font-size:var(--text-xs);color:var(--text-3);">No current tasks.</p>') +
      '</div>' +
      (finished.length
        ? '<details class="vtx-old-tasks"' + (oldWasOpen ? ' open' : '') + '><summary>Finished tasks (' + finished.length + ')</summary><div>' +
          finished.map(card).join('') + '</div></details>'
        : '') +
      '</div>';

    _renderStudentProgress(current.concat(finished));
  }

  // True when a task has no session left from today on.
  function _isTaskFinished(d) {
    const today = Tasks._localDateStr();
    if (d.recurrence && d.recurrence !== 'once') return !!d.endDate && d.endDate < today;
    const dates = Array.isArray(d.dates) ? d.dates : [];
    if (d.weeklyDays && d.weeklyDays.length && !d.recurrence) return !!d.endDate && d.endDate < today;
    return dates.length > 0 && dates.every(x => x < today);
  }

  function _renderStudentProgress(taskDocs) {
    let container = document.getElementById('taskProgressPanel');
    if (!container) {
      const parent = document.getElementById('existingTasksList');
      if (!parent) return;
      container = document.createElement('div');
      container.id = 'taskProgressPanel';
      container.style.cssText = 'margin-top:1.25rem;';
      parent.parentNode.insertBefore(container, parent.nextSibling);
    }

    if (_msgStudentCache.length === 0) { container.innerHTML = ''; return; }

    const activeTasks = taskDocs.filter(doc => doc.data().active);

    if (activeTasks.length === 0) { container.innerHTML = ''; return; }

    function _localDate(d) {
      const dt = d || new Date();
      return dt.getFullYear() + '-' +
        String(dt.getMonth() + 1).padStart(2, '0') + '-' +
        String(dt.getDate()).padStart(2, '0');
    }

    const todayStr = (window.Tasks && Tasks._localDateStr) ? Tasks._localDateStr() : _localDate();

    function getTaskDates(doc) {
      const d = doc.data();
      return (window.Tasks && Tasks._resolveTaskDates)
        ? Tasks._resolveTaskDates(d, { upToDate: todayStr })
        : [];
    }

    function getStudentsForTask(doc) {
      const id = Tasks.targetId(doc.id);
      if (id === 'global' || id === 'weekly') return _msgStudentCache;
      if (id.startsWith('weekly_class_')) {
        const cls = id.replace('weekly_class_', '');
        return _msgStudentCache.filter(s => s.cls.replace(/\s+/g, '').toLowerCase() === cls);
      }
      if (id.startsWith('weekly_student_')) {
        const uid = id.replace('weekly_student_', '');
        return _msgStudentCache.filter(s => s.id === uid);
      }
      if (id.startsWith('class_')) {
        const cls = id.replace('class_', '');
        return _msgStudentCache.filter(s => s.cls.replace(/\s+/g, '').toLowerCase() === cls);
      }
      if (id.startsWith('student_')) {
        const uid = id.replace('student_', '');
        return _msgStudentCache.filter(s => s.id === uid);
      }
      return [];
    }

    function groupByWeek(dates) {
      const weeks = {};
      dates.forEach(dateStr => {
        const parts  = dateStr.split('-');
        const date   = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        const dow    = date.getDay();
        const diff   = dow === 0 ? -6 : 1 - dow;
        const monday = new Date(date);
        monday.setDate(date.getDate() + diff);
        const weekKey = _localDate(monday);
        if (!weeks[weekKey]) weeks[weekKey] = [];
        weeks[weekKey].push(dateStr);
      });
      return Object.keys(weeks).sort().reverse().map(weekKey => ({
        weekKey,
        dates: weeks[weekKey].sort(),
      }));
    }

    function weekLabel(weekKey) {
      const parts  = weekKey.split('-');
      const monday = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const opts = { day: 'numeric', month: 'short' };
      return monday.toLocaleDateString('en-GB', opts) + ' – ' + sunday.toLocaleDateString('en-GB', opts);
    }

    function isRecurringDoc(doc) {
      const d = doc.data();
      return d.recurrence === 'weekly' || d.recurrence === 'range' ||
             doc.id === 'weekly' || doc.id.startsWith('weekly_');
    }

    const progressBlock = doc => {
      const d        = doc.data();
      const title    = d.title || doc.id;
      const allDates = getTaskDates(doc);
      const students = getStudentsForTask(doc);

      if (allDates.length === 0 || students.length === 0) return '';

      const recurring = isRecurringDoc(doc);
      const weeks     = groupByWeek(allDates);
      if (weeks.length === 0) return '';

      const weeksHTML = weeks.map((weekObj, wIdx) => {
        const { weekKey, dates: weekDates } = weekObj;

        const pastWeekDates = weekDates.filter(dt => dt <= todayStr);
        const allStudentsDone = pastWeekDates.length > 0 && students.every(student => {
          const comp = _compForTask(student, doc.id, pastWeekDates, (doc.data() || {}).rev);
          return pastWeekDates.every(dt => !!comp[dt]);
        });

        const studentRows = students.map(student => {
          const completed   = _compForTask(student, doc.id, weekDates, (doc.data() || {}).rev);
          const doneDates   = weekDates.filter(dt => !!completed[dt]);
          const missedDates = weekDates.filter(dt => dt < todayStr && !completed[dt]);
          const doneCount   = doneDates.length;
          const missedCount = missedDates.length;
          const totalPast   = weekDates.filter(dt => dt <= todayStr).length;

          const statusColor = missedCount > 0
            ? 'var(--danger)'
            : doneCount === totalPast && totalPast > 0
              ? 'var(--success)'
              : 'var(--text-3)';

          const dayDots = weekDates.map(dt => {
            const isDone   = !!completed[dt];
            const isPast   = dt < todayStr;
            const isToday  = dt === todayStr;
            const isMissed = isPast && !isDone;
            const icon     = isDone ? '✓' : isMissed ? '✗' : isToday ? '○' : '–';
            const color    = isDone    ? 'var(--success)'
                           : isMissed  ? 'var(--danger)'
                           : isToday   ? 'var(--warning)'
                           : 'var(--border-strong)';
            const parts2   = dt.split('-');
            const dayLabel = new Date(+parts2[0], +parts2[1] - 1, +parts2[2])
              .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
            return `<div style="text-align:center;min-width:60px;">` +
              `<div style="font-size:var(--text-xs);color:var(--text-4);">${_esc(dayLabel)}</div>` +
              `<div style="font-size:1rem;font-weight:700;color:${color};">${icon}</div>` +
              `</div>`;
          }).join('');

          return `<tr style="border-bottom:1px solid var(--border);">
            <td style="padding:.375rem .75rem;white-space:nowrap;border-right:1px solid var(--border);">
              <div style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);">${_esc(student.name)}</div>
              <div style="font-size:var(--text-xs);color:var(--text-3);">${_esc(student.cls)}</div>
            </td>
            <td style="padding:.375rem .75rem;text-align:center;border-right:1px solid var(--border);">
              <span style="font-size:var(--text-sm);font-weight:700;color:${statusColor};">${doneCount}/${totalPast}</span>
              ${missedCount > 0
                ? `<div style="font-size:var(--text-xs);color:var(--danger);">${missedCount} missed</div>` : ''}
            </td>
            <td style="padding:.375rem .75rem;">
              <div style="display:flex;gap:.625rem;flex-wrap:wrap;">${dayDots}</div>
            </td>
          </tr>`;
        }).join('');

        const wLabel = weekLabel(weekKey);

        return `<details class="progress-week-row" ${wIdx === 0 ? 'open' : ''} style="margin-bottom:.375rem;">
          <summary style="padding:.5rem .875rem;border-radius:8px;
                          background:${allStudentsDone ? 'var(--success-subtle)' : 'var(--bg-subtle)'};
                          border:1px solid ${allStudentsDone ? 'var(--success-border)' : 'var(--border)'};
                          display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:.5rem;">
              <span style="font-size:var(--text-xs);color:var(--text-3);"><i class="ph ph-caret-right"></i></span>
              <span style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);">${_esc(wLabel)}</span>
              <span style="font-size:var(--text-xs);font-weight:600;padding:1px 6px;border-radius:4px;
                           background:var(--bg-muted);color:var(--text-3);">
                ${weekDates.length} session${weekDates.length !== 1 ? 's' : ''}
              </span>
            </div>
            ${allStudentsDone
              ? `<span style="font-size:var(--text-xs);font-weight:700;color:var(--success-text);">All done ✓</span>`
              : ''}
          </summary>
          <div style="overflow-x:auto;border:1px solid var(--border);
                      border-radius:0 0 8px 8px;border-top:none;margin-top:-1px;">
            <table class="vtx-prog" style="width:100%;border-collapse:collapse;min-width:360px;">
              <thead>
                <tr style="border-bottom:1.5px solid var(--border);background:var(--bg-subtle);">
                  <th style="text-align:left;padding:.375rem .75rem;border-right:1px solid var(--border);
                             font-size:var(--text-xs);font-weight:700;color:var(--text-2);">Student</th>
                  <th style="text-align:center;padding:.375rem .75rem;border-right:1px solid var(--border);
                             font-size:var(--text-xs);font-weight:700;color:var(--text-2);">Done</th>
                  <th style="text-align:left;padding:.375rem .75rem;
                             font-size:var(--text-xs);font-weight:700;color:var(--text-2);">Days</th>
                </tr>
              </thead>
              <tbody>${studentRows}</tbody>
            </table>
          </div>
        </details>`;
      }).join('');

      const totalSessions = allDates.length;
      const totalDone     = students.reduce((sum, s) =>
        sum + allDates.filter(dt => !!_compForTask(s, doc.id, allDates, (doc.data() || {}).rev)[dt]).length, 0);
      const possibleTotal = students.length * totalSessions;

      const recurrenceLabel = d.recurrence
        ? d.recurrence.charAt(0).toUpperCase() + d.recurrence.slice(1)
        : 'Recurring';

      return `<div style="margin-bottom:1.5rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.625rem;">
          <div>
            <h4 style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);">
              <i class="ph ph-chart-bar" style="margin-right:4px;vertical-align:-2px;"></i>${_esc(title)}
              ${recurring
                ? `<span style="font-size:var(--text-xs);font-weight:600;padding:1px 7px;border-radius:99px;
                               background:var(--accent-subtle);color:var(--accent-text);border:1px solid var(--accent-border);margin-left:.375rem;">
                     <i class="ph ph-arrows-clockwise" style="margin-right:3px;vertical-align:-1px;"></i>${_esc(recurrenceLabel)}
                   </span>`
                : ''}
            </h4>
            <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:1px;">
              ${students.length} student${students.length !== 1 ? 's' : ''} ·
              ${totalSessions} session${totalSessions !== 1 ? 's' : ''} to date ·
              ${totalDone}/${possibleTotal} completions all-time
            </p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:.25rem;">
          ${weeksHTML || '<p style="font-size:var(--text-sm);color:var(--text-3);">No sessions yet.</p>'}
        </div>
      </div>`;
    };

    const live = activeTasks.filter(t => !_isTaskFinished(t.data())).map(progressBlock).join('');
    const past = activeTasks.filter(t => _isTaskFinished(t.data())).map(progressBlock).join('');
    const pastWasOpen = !!container.querySelector('.vtx-old-tasks[open]');
    container.innerHTML = live + (past
      ? '<details class="vtx-old-tasks"' + (pastWasOpen ? ' open' : '') + '><summary>Progress on finished tasks</summary><div>' + past + '</div></details>'
      : '');
  }

  // Completion map {date: true} for ONE task. Completions are recorded per
  // task version (see Tasks.layerIdOf), so pass the task's `rev` when it has one.
  function _compForTask(student, docId, dates, rev) {
    const layerId = (window.Tasks && Tasks.layerIdOf) ? Tasks.layerIdOf(docId, { rev: rev }) : docId;
    const out = {};
    (dates || Object.keys(student.coachingCompleted || {})).forEach(dt => {
      out[dt] = (window.Tasks && Tasks.layerDone)
        ? Tasks.layerDone(student, dt, layerId)
        : !!(student.coachingCompleted || {})[dt];
    });
    return out;
  }

  // Everything a student has to act on, from today onward. If this changes
  // when a task is re-saved, students must do it again; if only the title or
  // message changed, their completions are kept.
  function _taskReqFingerprint(p) {
    const today = (window.Tasks && Tasks._localDateStr) ? Tasks._localDateStr() : '';
    const wd    = Array.isArray(p.weeklyDays) ? p.weeklyDays : [];
    const rec   = p.recurrence || (wd.length > 0 ? 'weekly' : 'once');
    const once  = rec === 'once';
    const ds    = {};
    Object.keys(p.dateSubjects || {}).sort().forEach(k => {
      if (once && k < today) return;
      ds[k] = (p.dateSubjects[k] || []).slice().sort();
    });
    return JSON.stringify([
      rec,
      once ? (p.dates || []).filter(d => d >= today).sort() : [],
      ds,
      once ? [] : wd.slice().sort(),
      once ? '' : (p.startDate || ''),
      once ? '' : (p.endDate || ''),
      p.durationMs || 0,
      p.proctorMode || 'off',
      p.screenMode || 'off',
      p.session ? p.session + '|' + p.term : '',
      p.examClass ? _classKeyOf(p.examClass) : '',
    ]);
  }

  async function toggleTaskActive(docId, makeActive) {
    if (!docId) return;
    try {
      await _writeTask(Tasks.targetId(docId), docId, old => Object.assign({}, old, {
        active: !!makeActive,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      }));
      UI.toast(makeActive ? 'Task activated. Students can see it now.' : 'Task deactivated. Students no longer see it.', 'success');
    } catch (err) {
      console.error('[teacher] toggleTaskActive error:', err);
      UI.toast('Could not update the task.', 'error');
    }
  }

  async function deleteTask(docId) {
    if (!docId) return;
    const ok = await UI.confirmAction('Delete this task? Students will stop seeing it immediately, and its progress report goes with it. Other tasks are not affected.');
    if (!ok) return;
    try {
      await _writeTask(Tasks.targetId(docId), docId, () => null);
      if (_editingTaskId === docId) _exitTaskEditMode();
      UI.toast('Task deleted.', 'success');
    } catch (err) {
      console.error('[teacher] deleteTask error:', err);
      UI.toast('Failed to delete task.', 'error');
    }
  }

  async function deleteAllTasks() {
    const ok = await UI.confirmAction('Delete ALL tasks?');
    if (!ok) return;
    try {
      const snap = await Db().collection('coachingTasks').get();
      if (!snap.empty) {
        const batch = Db().batch();
        snap.forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      UI.toast('All tasks deleted.', 'success');
      if (_editingTaskId) _exitTaskEditMode(); else _clearTaskForm();
    } catch (err) {
      console.error('[teacher] deleteAllTasks error:', err);
      UI.toast('Failed to delete tasks.', 'error');
    }
  }

  let _msgStudentCache = [];
  let _msgMode = 'single';

  function _setMsgMode(mode) {
  _msgMode = mode;

  const singleWrap = document.getElementById('msgSingleWrap');
  const multiWrap  = document.getElementById('msgMultiWrap');
  const singleBtn  = document.getElementById('msgModeSingle');
  const multiBtn   = document.getElementById('msgModeMulti');

  if (!singleWrap || !multiWrap) return;

  if (mode === 'single') {
    singleWrap.style.display = '';
    multiWrap.style.display  = 'none';
    if (singleBtn) {
      singleBtn.style.background = 'var(--bg-base)';
      singleBtn.style.color      = 'var(--text-1)';
      singleBtn.style.boxShadow  = 'var(--shadow-xs)';
    }
    if (multiBtn) {
      multiBtn.style.background = 'transparent';
      multiBtn.style.color      = 'var(--text-3)';
    }
  } else {
    singleWrap.style.display = 'none';
    multiWrap.style.display  = '';
    if (multiBtn) {
      multiBtn.style.background = 'var(--bg-base)';
      multiBtn.style.color      = 'var(--text-1)';
      multiBtn.style.boxShadow  = 'var(--shadow-xs)';
    }
    if (singleBtn) {
      singleBtn.style.background = 'transparent';
      singleBtn.style.color      = 'var(--text-3)';
    }
    _populateMsgCheckboxList();
  }
}

  function _populateMsgSingleSelect() {
    const sel = document.getElementById('msgStudent');
    if (!sel) return;
    let html = '<option value="">Select a student...</option>';
    _msgStudentCache.forEach(s => {
      html += `<option value="${_esc(s.id)}">${_esc(s.name)} (${_esc(s.cls)})</option>`;
    });
    sel.innerHTML = html;
  }

  function _populateMsgCheckboxList(filter) {
    const container = document.getElementById('msgStudentList');
    if (!container) return;
    const q = (filter || document.getElementById('msgStudentSearch')?.value || '').toLowerCase();
    const filtered = q
      ? _msgStudentCache.filter(s => s.name.toLowerCase().includes(q) || s.cls.toLowerCase().includes(q))
      : _msgStudentCache;
    if (filtered.length === 0) {
      container.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);padding:.5rem .75rem;">No students found.</p>`;
      return;
    }
    container.innerHTML = filtered.map(s => `
      <label style="display:flex;align-items:center;gap:.625rem;padding:.4375rem .75rem;
                    cursor:pointer;border-bottom:1px solid var(--border);"
             onmouseenter="this.style.background='var(--accent-subtle)'"
             onmouseleave="this.style.background=''">
        <input type="checkbox" class="msg-student-cb" value="${_esc(s.id)}"
               onchange="Teacher._updateMsgSelectedCount()"
               style="width:.9375rem;height:.9375rem;accent-color:var(--accent);flex-shrink:0;cursor:pointer;" />
        <span style="font-size:var(--text-sm);color:var(--text-1);flex:1;
                     white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${_esc(s.name)}
          <span style="color:var(--text-3);font-size:var(--text-xs);"> — ${_esc(s.cls)}</span>
        </span>
      </label>`).join('');
    _updateMsgSelectedCount();
  }

  function _filterMsgStudents() {
    const checked = new Set([...document.querySelectorAll('.msg-student-cb:checked')].map(cb => cb.value));
    _populateMsgCheckboxList();
    document.querySelectorAll('.msg-student-cb').forEach(cb => {
      if (checked.has(cb.value)) cb.checked = true;
    });
    _updateMsgSelectedCount();
  }

  function _updateMsgSelectedCount() {
    const count = document.querySelectorAll('.msg-student-cb:checked').length;
    const el    = document.getElementById('msgSelectedCount');
    if (el) el.textContent = `${count} selected`;
  }

  function _selectAllMsgStudents() {
    document.querySelectorAll('.msg-student-cb').forEach(cb => { cb.checked = true; });
    _updateMsgSelectedCount();
  }

  function _clearMsgStudents() {
    document.querySelectorAll('.msg-student-cb').forEach(cb => { cb.checked = false; });
    _updateMsgSelectedCount();
  }

  async function sendPrivateMessage() {
    const text     = document.getElementById('msgText')?.value.trim();
    const duration = parseInt(document.getElementById('msgDuration')?.value || '86400000', 10);
    if (!text) { UI.toast('Please write a message.', 'warning'); return; }

    let recipientIds = [];
    if (_msgMode === 'single') {
      const val = document.getElementById('msgStudent')?.value;
      if (!val) { UI.toast('Please select a student.', 'warning'); return; }
      recipientIds = [val];
    } else {
      recipientIds = [...document.querySelectorAll('.msg-student-cb:checked')].map(cb => cb.value);
      if (recipientIds.length === 0) { UI.toast('Please select at least one student.', 'warning'); return; }
    }

    const btn = document.getElementById('sendMsgBtn');
    UI.setLoading(btn, true);
    try {
      const expiresAt = new Date(Date.now() + duration);
      const sentAt    = firebase.firestore.FieldValue.serverTimestamp();
      const batch     = Db().batch();
      recipientIds.forEach(id => {
        batch.set(Db().collection('privateMessages').doc(), {
          recipientId: id, message: text, sentAt, expiresAt, sentBy: 'Master Timothy',
        });
      });
      await batch.commit();
      const msgEl = document.getElementById('msgText');
      if (msgEl) msgEl.value = '';
      _clearMsgStudents();
      const singleSel = document.getElementById('msgStudent');
      if (singleSel) singleSel.value = '';
      UI.toast(`Message sent to ${recipientIds.length === 1 ? '1 student' : recipientIds.length + ' students'}.`, 'success');
    } catch (err) {
      console.error('[teacher] sendPrivateMessage error:', err);
      UI.toast('Failed to send message.', 'error');
    } finally {
      UI.setLoading(btn, false);
    }
  }

  function cancelListeners() {
    if (typeof _ttUnsubAll === 'function') { _ttUnsubAll(); _ttUnsubAll = null; }
    _cancelAll();
  }

  async function logout() {
  cancelListeners();
  AppState.isTeacher = false;
  await App.logout();
}

  // ═══════════════════════════════════════════════════════════
  //  WEEKLY TIMETABLE MANAGER
  // ═══════════════════════════════════════════════════════════

  // Returns "YYYY-Www" ISO week key for a given Date (or today)
  function _isoWeekKey(date) {
  const d = date ? new Date(date) : new Date();
  const thursday = new Date(d);
  thursday.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const yearStart = new Date(thursday.getFullYear(), 0, 4);
  const weekNum   = Math.round(((thursday - yearStart) / 86400000 + 1) / 7);
  return thursday.getFullYear() + '-W' + String(weekNum).padStart(2, '0');
}

  // Returns the Monday of the ISO week that contains a given date
  function _weekMonday(date) {
    const d   = date ? new Date(date) : new Date();
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  // Formats a Monday date for display: "Mon 2 Jun – Sun 8 Jun 2025"
  function _weekRangeLabel(mondayDate) {
    const sunday = new Date(mondayDate);
    sunday.setDate(mondayDate.getDate() + 6);
    const opts = { day: 'numeric', month: 'short' };
    return mondayDate.toLocaleDateString('en-GB', opts) +
           ' – ' +
           sunday.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Returns the class key (same as used in questions.js) from a class name string
  function _classKeyFromStr(classStr) {
    return (classStr || '').replace(/\s+/g, '').toLowerCase();
  }

  // Collect all unique class names from the student cache
  function _getAllClasses() {
    const seen = new Set();
    _msgStudentCache.forEach(s => { if (s.cls) seen.add(s.cls); });
    return [...seen].sort();
  }

  // Collect subjects for a given class from the question bank
  function _getSubjectsForClass(classStr) {
    const key   = _classKeyFromStr(classStr);
    const qBank = window.questions || {};
    return Object.keys(qBank[key] || {}).sort();
  }

  // State for the timetable manager
  let _ttSelectedClass      = '';
  let _ttSelectedWeek       = '';
  let _ttSelectedScope      = 'class';   // 'class' | 'student' | 'group'
  let _ttSelectedStudentUid = '';
  let _ttSelectedGroupName  = '';
  let _ttUnsubAll           = null;

  let _ttWeekMondayMap = {};

  // Returns the Firestore collection and doc ID for the current timetable target
  function _ttCurrentTarget() {
    if (_ttSelectedScope === 'student') {
      return { col: 'weeklyTimetable_custom', docId: 'student_' + _ttSelectedStudentUid };
    }
    if (_ttSelectedScope === 'group') {
      const safeName = (_ttSelectedGroupName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
      return { col: 'weeklyTimetable_custom', docId: 'group_' + safeName };
    }
    // class (default)
    return { col: 'weeklyTimetable', docId: _classKeyFromStr(_ttSelectedClass) };
  }

  // ── Local draft autosave (survives refresh/reload) ──
  let _ttDraftSaveTimer = null;

  function _ttDraftStorageKey() {
    const { col, docId } = _ttCurrentTarget();
    return 'vtx_tt_draft::' + col + '::' + docId + '::' + _ttSelectedWeek;
  }

  function _ttSaveDraft() {
    clearTimeout(_ttDraftSaveTimer);
    _ttDraftSaveTimer = setTimeout(function () {
      try {
        const periods = _ttReadPeriodsFromDOM();
        const note    = (document.getElementById('ttNoteInput')?.value || '');
        const key     = _ttDraftStorageKey();
        localStorage.setItem(key, JSON.stringify({ periods, note, savedAt: Date.now() }));
        _ttShowDraftIndicator(true);
      } catch (e) {
        console.warn('[timetable] could not save draft to localStorage:', e);
      }
    }, 400);
  }

  function _ttLoadDraft() {
    try {
      const raw = localStorage.getItem(_ttDraftStorageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.periods) || parsed.periods.length === 0) return null;
      return parsed;
    } catch (e) {
      console.warn('[timetable] could not read draft from localStorage:', e);
      return null;
    }
  }

  function _ttClearDraft(key) {
    try {
      localStorage.removeItem(key || _ttDraftStorageKey());
    } catch (e) { /* ignore */ }
  }

  function _ttShowDraftIndicator(saved) {
    const el = document.getElementById('ttDraftStatus');
    if (!el) return;
    if (saved) {
      const now = new Date();
      el.textContent = 'Draft autosaved ' + now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    } else {
      el.textContent = '';
    }
  }

  function _ttDiscardDraft() {
    _ttClearDraft();
    _ttRenderEditor();
  }

  function _setTTScope(scope) {
  _ttSelectedScope = scope;

  const btnClass   = document.getElementById('ttScopeClass');
  const btnStudent = document.getElementById('ttScopeStudent');
  const btnGroup   = document.getElementById('ttScopeGroup');
  [btnClass, btnStudent, btnGroup].forEach(b => {
    if (!b) return;
    b.style.background = 'transparent';
    b.style.color      = 'var(--text-3)';
    b.style.boxShadow  = 'none';
  });
  const active = scope === 'student' ? btnStudent : scope === 'group' ? btnGroup : btnClass;
  if (active) {
    active.style.background = 'var(--bg-base)';
    active.style.color      = 'var(--text-1)';
    active.style.boxShadow  = 'var(--shadow-xs)';
  }

  const classWrap   = document.getElementById('ttClassWrap');
  const studentWrap = document.getElementById('ttStudentWrap');
  const groupWrap   = document.getElementById('ttGroupWrap');
  if (classWrap)   classWrap.style.display   = scope === 'class'   ? '' : 'none';
  if (studentWrap) studentWrap.style.display  = scope === 'student' ? '' : 'none';
  if (groupWrap)   groupWrap.style.display    = scope === 'group'   ? '' : 'none';

  _ttRenderEditor();
  _ttListenAll();

  if (scope === 'group') {
    _ttRenderGroupMembers();
  } else {
    const memberWrap = document.getElementById('ttGroupMembersWrap');
    if (memberWrap) memberWrap.innerHTML = '';
  }
}

  function _onTTStudentChange() {
    const sel = document.getElementById('ttStudentSelect');
    if (sel) _ttSelectedStudentUid = sel.value;
    _ttRenderEditor();
    _ttListenAll();
  }

  function _onTTGroupNameChange() {
  const inp = document.getElementById('ttGroupNameInput');
  if (inp) _ttSelectedGroupName = inp.value;
  clearTimeout(_onTTGroupNameChange._t);
  _onTTGroupNameChange._t = setTimeout(function () {
    _ttRenderEditor();
    _ttListenAll();
    _ttRenderGroupMembers();
  }, 600);
}

async function _ttRenderGroupMembers() {
  let wrap = document.getElementById('ttGroupMembersWrap');
  if (!wrap) return;

  const groupName = (_ttSelectedGroupName || '').trim();
  if (!groupName) {
    wrap.innerHTML = '';
    return;
  }

  // Build a set of student UIDs currently in this group
  const inGroup = new Set(
    _msgStudentCache
      .filter(s => (s.timetableGroup || '').trim().toLowerCase() === groupName.toLowerCase())
      .map(s => s.id)
  );

  const safeName = groupName.toLowerCase().replace(/[^a-z0-9]/g, '_');

  wrap.innerHTML = `
    <div style="margin-top:1rem;border:1px solid var(--accent-border);border-radius:10px;
                overflow:hidden;background:var(--bg-base);">
      <div style="padding:.625rem 1rem;background:var(--accent-subtle);
                  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;">
        <div>
          <p style="font-size:var(--text-sm);font-weight:700;color:var(--accent-text);">
            Group Members — <em>${_esc(groupName)}</em>
          </p>
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:1px;">
            Tick students to add them to this group. Untick to remove.
          </p>
        </div>
        <div style="display:flex;gap:.375rem;align-items:center;">
          <button onclick="Teacher._ttSelectAllGroupMembers()"
                  style="font-size:var(--text-xs);font-weight:600;color:var(--accent);
                         background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">
            All
          </button>
          <span style="color:var(--border-strong);">·</span>
          <button onclick="Teacher._ttClearGroupMembers()"
                  style="font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                         background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">
            None
          </button>
        </div>
      </div>

      ${_msgStudentCache.length === 0
        ? `<p style="padding:.75rem 1rem;font-size:var(--text-sm);color:var(--text-3);font-style:italic;">
             No students registered yet.</p>`
        : `<div style="max-height:220px;overflow-y:auto;">
             ${_msgStudentCache
               .slice()
               .sort((a, b) => a.name.localeCompare(b.name))
               .map(s => `
                 <label style="display:flex;align-items:center;gap:.625rem;
                               padding:.4375rem 1rem;cursor:pointer;
                               border-bottom:1px solid var(--border);"
                        onmouseenter="this.style.background='var(--accent-subtle)'"
                        onmouseleave="this.style.background=''">
                   <input type="checkbox" class="tt-group-member-cb"
                          value="${_esc(s.id)}"
                          data-current-group="${_esc(s.timetableGroup || '')}"
                          ${inGroup.has(s.id) ? 'checked' : ''}
                          style="width:.9375rem;height:.9375rem;accent-color:var(--accent);
                                 flex-shrink:0;cursor:pointer;" />
                   <span style="font-size:var(--text-sm);color:var(--text-1);flex:1;
                                white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                     ${_esc(s.name)}
                     <span style="color:var(--text-3);font-size:var(--text-xs);"> — ${_esc(s.cls)}</span>
                   </span>
                   ${(s.timetableGroup && s.timetableGroup.trim().toLowerCase() !== groupName.toLowerCase())
                     ? `<span style="font-size:var(--text-xs);color:var(--warning-text);
                                    background:var(--warning-subtle);border:1px solid var(--warning-border);
                                    border-radius:4px;padding:1px 6px;white-space:nowrap;flex-shrink:0;">
                          In: ${_esc(s.timetableGroup)}
                        </span>`
                     : ''}
                 </label>`).join('')}
           </div>`}

      <div style="padding:.625rem 1rem;border-top:1px solid var(--border);
                  display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;">
        <span id="ttGroupMemberCount" style="font-size:var(--text-xs);color:var(--text-3);">
          ${inGroup.size} member${inGroup.size !== 1 ? 's' : ''}
        </span>
        <button id="ttSaveGroupBtn" onclick="Teacher._ttSaveGroupMembers()"
                class="btn bg-green-600" style="font-size:var(--text-sm);">
          Save Group Members
        </button>
      </div>
    </div>`;

  // Wire checkbox count update
  wrap.querySelectorAll('.tt-group-member-cb').forEach(cb => {
    cb.addEventListener('change', function () {
      const count = wrap.querySelectorAll('.tt-group-member-cb:checked').length;
      const countEl = document.getElementById('ttGroupMemberCount');
      if (countEl) countEl.textContent = count + ' member' + (count !== 1 ? 's' : '');
    });
  });
}

function _ttSelectAllGroupMembers() {
  document.querySelectorAll('.tt-group-member-cb').forEach(cb => { cb.checked = true; });
  const count = document.querySelectorAll('.tt-group-member-cb').length;
  const el = document.getElementById('ttGroupMemberCount');
  if (el) el.textContent = count + ' member' + (count !== 1 ? 's' : '');
}

function _ttClearGroupMembers() {
  document.querySelectorAll('.tt-group-member-cb').forEach(cb => { cb.checked = false; });
  const el = document.getElementById('ttGroupMemberCount');
  if (el) el.textContent = '0 members';
}

async function _ttSaveGroupMembers() {
  const groupName = (_ttSelectedGroupName || '').trim();
  if (!groupName) { UI.toast('Enter a group name first.', 'warning'); return; }

  const btn = document.getElementById('ttSaveGroupBtn');
  UI.setLoading(btn, true);

  try {
    // Collect checked and unchecked states
    const checkboxes = document.querySelectorAll('.tt-group-member-cb');
    if (checkboxes.length === 0) {
      UI.toast('No students available.', 'warning');
      UI.setLoading(btn, false);
      return;
    }

    const batch = Db().batch();
    let changeCount = 0;

    checkboxes.forEach(cb => {
      const uid          = cb.value;
      const isChecked    = cb.checked;
      const currentGroup = (cb.dataset.currentGroup || '').trim();
      const alreadyInThis = currentGroup.toLowerCase() === groupName.toLowerCase();

      if (isChecked && !alreadyInThis) {
        // Add to this group
        batch.update(Db().collection('students').doc(uid), { timetableGroup: groupName });
        changeCount++;
      } else if (!isChecked && alreadyInThis) {
        // Remove from this group (only if they were in THIS group, not another)
        batch.update(Db().collection('students').doc(uid), { timetableGroup: null });
        changeCount++;
      }
      // If checked and already in this group, or unchecked and in a different group: no change
    });

    if (changeCount === 0) {
      UI.toast('No changes to save.', 'info');
      UI.setLoading(btn, false);
      return;
    }

    await batch.commit();

    const checked = document.querySelectorAll('.tt-group-member-cb:checked').length;
    UI.toast(
      `Group "${groupName}" saved — ${checked} member${checked !== 1 ? 's' : ''}.`,
      'success'
    );

    // Re-render the member list to reflect saved state
    _ttRenderGroupMembers();

  } catch (err) {
    console.error('[timetable] _ttSaveGroupMembers error:', err);
    UI.toast('Failed to save group members.', 'error');
  } finally {
    UI.setLoading(btn, false);
  }
}

function _getMondayForWeek(weekKey) {
  if (_ttWeekMondayMap[weekKey]) return _ttWeekMondayMap[weekKey];
  const year = +weekKey.split('-W')[0];
  for (let i = -5; i <= 60; i++) {
    const d = new Date(year, 0, 4 + i * 7);
    if (_isoWeekKey(d) === weekKey) {
      const m = _weekMonday(d);
      _ttWeekMondayMap[weekKey] = m;
      return m;
    }
  }
  return _weekMonday(new Date());
}

function _loadTimetableManager() {
  const container = document.getElementById('teacher-timetable');
  if (!container) return;

  const classes  = _getAllClasses();
  const thisWeek = _isoWeekKey();

  _ttSelectedWeek  = thisWeek;
  _ttSelectedScope = 'class';
  if (!_ttSelectedClass && classes.length > 0) _ttSelectedClass = classes[0];
  _ttSelectedStudentUid   = '';
  _ttSelectedGroupName    = '';

  _ttWeekMondayMap = {};
  const weekOptions = [];
  for (let i = 0; i <= 12; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i * 7);
    const key    = _isoWeekKey(d);
    const monday = _weekMonday(d);
    const label  = _weekRangeLabel(monday);
    if (!weekOptions.find(w => w.key === key)) {
      weekOptions.push({ key, label });
      _ttWeekMondayMap[key] = new Date(monday);
    }
  }
  weekOptions.sort((a, b) => a.key.localeCompare(b.key));

  const studentOptions = _msgStudentCache
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(s => `<option value="${_esc(s.id)}">${_esc(s.name)} (${_esc(s.cls)})</option>`)
    .join('');

  container.innerHTML = `
    <div style="margin-bottom:1rem;">
      <h2 style="font-size:var(--text-md);font-weight:600;color:var(--text-1);letter-spacing:-0.015em;">
        Class Timetable
      </h2>
      <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">
        Build a period-by-period timetable for each class, individual student, or a custom group.
        Students see it as a proper school timetable grid on their dashboard.
        Set a timetable as <strong>Permanent</strong> so it never expires.
        <strong>Student and group timetables override the class timetable for those students.</strong>
      </p>
    </div>

    <div style="display:flex;gap:.75rem;flex-wrap:wrap;margin-bottom:1rem;align-items:flex-end;">
      <div style="flex:1;min-width:160px;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">Assign To</label>
        <div style="display:flex;background:var(--bg-muted);border:1px solid var(--border);
                    border-radius:var(--r-md);padding:3px;gap:3px;">
          <button id="ttScopeClass" onclick="Teacher._setTTScope('class')"
                  style="flex:1;padding:.35rem .25rem;font-size:var(--text-xs);font-weight:500;
                         cursor:pointer;border:none;border-radius:5px;font-family:inherit;
                         background:var(--bg-base);color:var(--text-1);box-shadow:var(--shadow-xs);
                         transition:background var(--t-fast),color var(--t-fast);">Class</button>
          <button id="ttScopeStudent" onclick="Teacher._setTTScope('student')"
                  style="flex:1;padding:.35rem .25rem;font-size:var(--text-xs);font-weight:500;
                         cursor:pointer;border:none;border-radius:5px;font-family:inherit;
                         background:transparent;color:var(--text-3);
                         transition:background var(--t-fast),color var(--t-fast);">Student</button>
          <button id="ttScopeGroup" onclick="Teacher._setTTScope('group')"
                  style="flex:1;padding:.35rem .25rem;font-size:var(--text-xs);font-weight:500;
                         cursor:pointer;border:none;border-radius:5px;font-family:inherit;
                         background:transparent;color:var(--text-3);
                         transition:background var(--t-fast),color var(--t-fast);">Group</button>
        </div>
      </div>
    </div>

    <div id="ttTargetRow" style="display:flex;gap:.75rem;flex-wrap:wrap;margin-bottom:1.25rem;align-items:flex-end;">
      <div id="ttClassWrap" style="flex:1;min-width:160px;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">Class</label>
        <select id="ttClassSelect" onchange="Teacher._onTTClassChange()" style="width:100%;">
          ${classes.length === 0
            ? '<option value="">No classes found — register students first</option>'
            : classes.map(c => `<option value="${_esc(c)}" ${c === _ttSelectedClass ? 'selected' : ''}>${_esc(c)}</option>`).join('')}
        </select>
      </div>
      <div id="ttStudentWrap" style="flex:1;min-width:160px;display:none;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">Student</label>
        <select id="ttStudentSelect" onchange="Teacher._onTTStudentChange()" style="width:100%;">
          <option value="">Select a student...</option>
          ${studentOptions}
        </select>
      </div>
      <div id="ttGroupWrap" style="flex:1;min-width:200px;display:none;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">Group Name</label>
        <input type="text" id="ttGroupNameInput" placeholder="e.g. Holiday Group A"
               oninput="Teacher._onTTGroupNameChange()"
               style="width:100%;box-sizing:border-box;" />
        <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:.25rem;line-height:1.5;">
          Type a group name, then add members below. Students in the group will see this timetable.
        </p>
      </div>
      <div style="flex:1;min-width:200px;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">Week</label>
        <select id="ttWeekSelect" onchange="Teacher._onTTWeekChange()" style="width:100%;">
          <option value="permanent" ${_ttSelectedWeek === 'permanent' ? 'selected' : ''}>
            Permanent Timetable (active until changed)
          </option>
          <optgroup label="─ Week-specific ─">
            ${weekOptions.map(w => `
              <option value="${_esc(w.key)}" ${w.key === _ttSelectedWeek ? 'selected' : ''}>
                ${w.key === thisWeek ? '★ This week: ' : ''}${_esc(w.label)} (${_esc(w.key)})
              </option>`).join('')}
          </optgroup>
        </select>
      </div>
    </div>

    <!-- Group member manager renders here when scope = group -->
    <div id="ttGroupMembersWrap"></div>

    <div id="ttEditorWrap" style="margin-top:.75rem;">
      ${_skTimetableEditor()}
    </div>

    <div style="margin-top:2rem;padding-top:1.25rem;border-top:1px solid var(--border);">
      <h3 style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);margin-bottom:.75rem;">
        Saved Timetables
      </h3>
      <div id="ttAllList" style="display:flex;flex-direction:column;gap:.5rem;"></div>
    </div>`;

  _ttRenderEditor();
  _ttListenAll();
}

async function _ttRenderEditor() {
  const wrap = document.getElementById('ttEditorWrap');
  if (!wrap) return;

  const scope = _ttSelectedScope;

  // Guard: make sure a valid target is selected
  if (scope === 'class' && !_ttSelectedClass) {
    wrap.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);">Select a class above.</p>`;
    return;
  }
  if (scope === 'student' && !_ttSelectedStudentUid) {
    wrap.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);">Select a student above.</p>`;
    return;
  }
  if (scope === 'group' && !(_ttSelectedGroupName || '').trim()) {
    wrap.innerHTML = `<p style="font-size:var(--text-sm);color:var(--text-3);">Enter a group name above.</p>`;
    return;
  }

  const isPermanent = _ttSelectedWeek === 'permanent';
  const thisWeek    = _isoWeekKey();
  const isThisWk    = _ttSelectedWeek === thisWeek;

  const { col, docId } = _ttCurrentTarget();

  // Human-readable label for what we are editing
  let targetLabel = '';
  if (scope === 'class') {
    targetLabel = _ttSelectedClass;
  } else if (scope === 'student') {
    const found = _msgStudentCache.find(s => s.id === _ttSelectedStudentUid);
    targetLabel = found ? found.name + ' (' + found.cls + ')' : _ttSelectedStudentUid;
  } else {
    targetLabel = (_ttSelectedGroupName || '').trim() + ' (group)';
  }

  const targetMon = isPermanent ? _weekMonday(new Date()) : _getMondayForWeek(_ttSelectedWeek);
  const weekLabel = isPermanent ? 'Permanent Timetable' : _weekRangeLabel(targetMon);

  // Scope badge colour
  const scopeBadgeStyle = scope === 'student'
    ? 'background:var(--success);color:#fff;'
    : scope === 'group'
    ? 'background:var(--purple,#7c3aed);color:#fff;'
    : 'background:var(--accent);color:#fff;';

  // Load existing data
  let periods  = _ttDefaultPeriods();
  let note     = '';
  let hasSaved = false;
  try {
    const snap = await Db().collection(col).doc(docId).get();
    if (snap.exists) {
      const allTimetables = (snap.data() || {}).timetables || {};
      const saved = allTimetables[_ttSelectedWeek];
      if (saved && Array.isArray(saved.periods) && saved.periods.length > 0) {
        periods  = saved.periods;
        note     = saved.note || '';
        hasSaved = true;
      }
    }
  } catch (e) { console.warn('[timetable] load error:', e); }

  // Check for an unsaved local draft for this exact target + week.
  // If one exists, it takes priority over the saved Firestore version
  // so the teacher's in-progress edits survive a refresh/reload.
  let draftRestored = false;
  const localDraft = _ttLoadDraft();
  if (localDraft) {
    periods = localDraft.periods;
    note    = localDraft.note || '';
    draftRestored = true;
  }

  const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAY_KEYS  = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const dayDates = DAY_KEYS.map((_, i) => {
    const dt = new Date(targetMon);
    dt.setDate(targetMon.getDate() + i);
    return dt.getDate() + ' ' + dt.toLocaleDateString('en-GB', { month: 'short' });
  });

  const bodyHtml = periods.map(p => _ttBuildPeriodRowHtml(p)).join('');

  const headerCells = DAY_SHORT.map((ds, i) =>
    `<th style="padding:.4375rem .5rem;border:1px solid rgba(255,255,255,.18);
                font-size:var(--text-xs);font-weight:700;color:#fff;text-align:center;
                min-width:100px;">
      ${_esc(ds)}<br>
      <span style="font-weight:400;font-size:.625rem;opacity:.8;">${isPermanent ? '—' : _esc(dayDates[i])}</span>
    </th>`
  ).join('');

  const badgeHtml = isPermanent
    ? `<span style="font-size:var(--text-xs);font-weight:700;padding:2px 9px;
                    border-radius:99px;background:var(--warning);color:#fff;">Permanent</span>`
    : isThisWk
    ? `<span style="font-size:var(--text-xs);font-weight:700;padding:2px 9px;
                    border-radius:99px;background:var(--accent);color:#fff;">Current Week</span>`
    : '';

  const subLabel = isPermanent
    ? 'This timetable is active every ' + (scope === 'class' ? 'week for this class' : 'week for this target') + ' until you change or delete it.'
    : isThisWk
    ? '★ Students see this timetable right now.'
    : `${_esc(_ttSelectedWeek)} — not yet current.`;

  const overrideNote = (scope === 'student' || scope === 'group')
    ? `<div style="display:flex;align-items:flex-start;gap:.625rem;margin-bottom:1rem;padding:.625rem .875rem;
          background:var(--success-subtle);border:1px solid var(--success-border);
          border-radius:var(--r-md);font-size:var(--text-xs);color:var(--success-text);line-height:1.6;">
        <i class="ph ph-star" style="flex-shrink:0;font-size:1rem;margin-top:1px;"></i>
        <div>
          <strong>Override timetable:</strong>
          This timetable will be shown to
          <strong>${_esc(targetLabel)}</strong>
          instead of the class timetable.
          The class timetable remains unchanged.
        </div>
      </div>`
    : '';

  const draftBannerHtml = draftRestored
    ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:.75rem;
          margin-bottom:1rem;padding:.625rem .875rem;flex-wrap:wrap;
          background:var(--warning-subtle);border:1px solid var(--warning-border);
          border-radius:var(--r-md);font-size:var(--text-xs);color:var(--warning-text);line-height:1.6;">
        <span>
          <strong>Unsaved changes restored</strong> — these edits were kept on this device
          and were not yet saved. Click <strong>${isPermanent ? 'Save Permanent Timetable' : 'Save Timetable'}</strong>
          below to store them, or discard them.
        </span>
        <button onclick="Teacher._ttDiscardDraft()" class="btn bg-gray-500"
                style="font-size:var(--text-xs);white-space:nowrap;">
          Discard local draft
        </button>
      </div>`
    : '';

  wrap.innerHTML = `
    <div class="glass-dark" style="padding:1.25rem;border-radius:var(--r-lg);overflow:hidden;">

      <div style="display:flex;align-items:center;justify-content:space-between;
                  margin-bottom:1rem;padding-bottom:.75rem;border-bottom:1px solid var(--border);
                  flex-wrap:wrap;gap:.5rem;">
        <div>
          <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:2px;">
            <h3 style="font-size:var(--text-base);font-weight:700;color:var(--text-1);">
              ${_esc(targetLabel)} — ${_esc(weekLabel)}
            </h3>
            <span style="font-size:var(--text-xs);font-weight:700;padding:2px 8px;
                         border-radius:99px;${scopeBadgeStyle}">
              ${_esc(scope.charAt(0).toUpperCase() + scope.slice(1))}
            </span>
          </div>
          <p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">${subLabel}</p>
        </div>
        ${badgeHtml}
      </div>

      ${draftBannerHtml}

      ${overrideNote}

      ${isPermanent ? `
        <div style="display:flex;align-items:flex-start;gap:.625rem;margin-bottom:1rem;padding:.625rem .875rem;
            background:var(--warning-subtle);border:1px solid var(--warning-border);
            border-radius:var(--r-md);font-size:var(--text-xs);color:var(--warning-text);line-height:1.6;">
            <i class="ph ph-infinity" style="flex-shrink:0;font-size:1rem;margin-top:1px;"></i>
          <div>
            <strong>Permanent timetable:</strong> Students will see this every week, regardless of the date,
            unless a week-specific timetable exists for that week (week-specific always takes priority).
          </div>
        </div>` : ''}

      <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;margin-bottom:1rem;
                  border:1px solid var(--border);border-radius:var(--r-md);">
        <table style="border-collapse:collapse;width:100%;min-width:780px;">
          <thead>
            <tr style="background:var(--accent);">
              <th style="padding:.4375rem .625rem;border:1px solid rgba(255,255,255,.18);
                         font-size:var(--text-xs);font-weight:700;color:#fff;
                         text-align:center;min-width:98px;white-space:nowrap;">
                Time / Period
              </th>
              ${headerCells}
              <th style="padding:.4375rem .375rem;border:1px solid rgba(255,255,255,.18);
                         font-size:var(--text-xs);color:#fff;width:28px;"></th>
            </tr>
          </thead>
          <tbody id="ttPeriodBody">
            ${bodyHtml}
          </tbody>
        </table>
      </div>

      <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-bottom:1rem;">
        <button onclick="Teacher._ttAddEmptyPeriodRow()" class="btn bg-gray-500"
                style="font-size:var(--text-sm);">+ Add Period</button>
        <button onclick="Teacher._ttAddBreakRow()" class="btn bg-gray-500"
                style="font-size:var(--text-sm);">+ Add Break</button>
        <button onclick="Teacher._ttAddLunchRow()" class="btn bg-gray-500"
                style="font-size:var(--text-sm);">+ Add Lunch</button>
      </div>

      <div style="margin-bottom:1rem;">
        <label style="display:block;font-size:var(--text-xs);font-weight:600;color:var(--text-3);
                      margin-bottom:.375rem;text-transform:uppercase;letter-spacing:.04em;">
          Optional Note
          <span style="font-weight:400;text-transform:none;color:var(--text-4);">
            — displayed below the timetable on the student dashboard
          </span>
        </label>
        <input type="text" id="ttNoteInput" value="${_esc(note)}"
               placeholder="e.g. Assembly at 7:45 on Mondays. Bring PE kit on Wednesdays."
               style="width:100%;box-sizing:border-box;" />
      </div>

      <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;
                  padding-top:.875rem;border-top:1px solid var(--border);">
        <button id="ttSaveBtn" onclick="Teacher._saveTimetable()"
                class="btn bg-green-600" style="font-size:var(--text-sm);">
          ${isPermanent ? 'Save Permanent Timetable' : 'Save Timetable'}
        </button>
        <button onclick="Teacher._clearTimetableInputs()" class="btn bg-gray-500"
                style="font-size:var(--text-sm);">
          Reset to Defaults
        </button>
        ${hasSaved
          ? `<button onclick="Teacher._deleteTimetable('${_esc(_ttSelectedWeek)}')"
                     class="btn" style="background:var(--danger-subtle);color:var(--danger);
                                        border:1px solid var(--danger-border);font-size:var(--text-sm);">
               ${isPermanent ? 'Delete Permanent' : 'Delete This Week'}
             </button>`
          : ''}
        <span id="ttDraftStatus" style="font-size:var(--text-xs);color:var(--text-3);margin-left:.25rem;"></span>
      </div>

    </div>`;

  // Wire up autosave: any typing in the grid or note field, or removing a row,
  // saves a draft copy to this browser's local storage (debounced).
  const periodBodyEl = document.getElementById('ttPeriodBody');
  const noteInputEl  = document.getElementById('ttNoteInput');
  const _ttAutosaveHandler = function () { _ttSaveDraft(); };
  if (periodBodyEl) {
    periodBodyEl.addEventListener('input',  _ttAutosaveHandler);
    periodBodyEl.addEventListener('change', _ttAutosaveHandler);
  }
  if (noteInputEl) {
    noteInputEl.addEventListener('input', _ttAutosaveHandler);
  }
  wrap.addEventListener('click', function (e) {
    if (e.target.closest('.tt-remove-period-btn')) _ttAutosaveHandler();
  });
  if (draftRestored) _ttShowDraftIndicator(true);
}

function _ttRenderAllList(docData) {
  const container = document.getElementById('ttAllList');
  if (!container) return;

  const DAY_KEYS   = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const thisWeek   = _isoWeekKey();
  const timetables = (docData && docData.timetables) ? docData.timetables : {};
  const allKeys    = Object.keys(timetables);

  /* Separate permanent from weekly */
  const hasPermanent  = allKeys.includes('permanent');
  const weekKeys      = allKeys.filter(k => k !== 'permanent').sort().reverse();
  const orderedKeys   = hasPermanent ? ['permanent', ...weekKeys] : weekKeys;

  if (orderedKeys.length === 0) {
    container.innerHTML =
      `<p style="font-size:var(--text-sm);color:var(--text-3);font-style:italic;">
         No timetables saved for ${_esc(_ttSelectedClass || _ttSelectedGroupName || 'this target')}.
       </p>`;
    return;
  }

  container.innerHTML = orderedKeys.map(wk => {
    const tt          = timetables[wk] || {};
    const isPermanent = wk === 'permanent';
    const isThisWeek  = wk === thisWeek;
    const periods     = Array.isArray(tt.periods) ? tt.periods : [];
    const mon         = isPermanent ? _weekMonday(new Date()) : _getMondayForWeek(wk);
    const rangeLabel  = isPermanent ? 'Permanent Timetable' : _weekRangeLabel(mon);

    const lessonCount = periods.filter(p =>
      !DAY_KEYS.every(dk => ['BREAK','LUNCH',''].includes((p[dk]||'').trim().toUpperCase()))
    ).length;

    /* Mini preview: first 4 rows */
    const previewRows = periods.slice(0, 4).map(p => {
      const vals       = DAY_KEYS.map(dk => (p[dk]||'').trim());
      const firstUp    = vals[0].toUpperCase();
      const allSame    = firstUp !== '' && vals.every(v => v.toUpperCase() === firstUp);
      const isSpecial  = allSame && (firstUp === 'BREAK' || firstUp === 'LUNCH');
      const timeLabel  = _esc(p.time || '—');
      const subjLabel  = isSpecial
        ? `<em style="color:var(--text-4);">${_esc(vals[0])}</em>`
        : `<span style="color:var(--text-1);font-weight:500;">${_esc(vals[0])}</span>` +
          (vals[1] ? ` <span style="color:var(--text-3);">/ ${_esc(vals[1])}</span>` : '');
      return `<div style="font-size:var(--text-xs);padding:1px 0;display:flex;gap:.375rem;">
        <span style="color:var(--text-3);font-family:var(--font-mono);min-width:72px;flex-shrink:0;">${timeLabel}</span>
        ${subjLabel}
      </div>`;
    }).join('');

    /* Badge styling */
    const headerBg      = isPermanent ? 'var(--warning-subtle)' : isThisWeek ? 'var(--accent-subtle)' : 'var(--bg-subtle)';
    const borderColor   = isPermanent ? 'var(--warning-border)' : isThisWeek ? 'var(--accent-border)' : 'var(--border)';
    const labelColor    = isPermanent ? 'var(--warning-text)'   : isThisWeek ? 'var(--accent-text)'   : 'var(--text-1)';
    const badgeHtml     = isPermanent
      ? `<span style="font-size:var(--text-xs);font-weight:700;padding:1px 7px;border-radius:99px;
                      background:var(--warning);color:#fff;">Permanent</span>`
      : isThisWeek
      ? `<span style="font-size:var(--text-xs);font-weight:700;padding:1px 7px;border-radius:99px;
                      background:var(--accent);color:#fff;">★ Current</span>`
      : `<span style="font-size:var(--text-xs);color:var(--text-4);">${_esc(wk)}</span>`;

    return `
      <div style="border:1px solid ${borderColor};
                  border-radius:8px;overflow:hidden;background:var(--bg-base);">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:.5rem .875rem;
                    background:${headerBg};">
          <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;">
            <span style="font-size:var(--text-sm);font-weight:700;color:${labelColor};">
              ${_esc(rangeLabel)}
            </span>
            ${badgeHtml}
            <span style="font-size:var(--text-xs);color:var(--text-3);">
              ${lessonCount} lesson period${lessonCount !== 1 ? 's' : ''}
              · ${periods.length} rows
            </span>
          </div>
          <div style="display:flex;gap:.375rem;align-items:center;flex-shrink:0;">
            <button onclick="Teacher._editTimetableWeek('${_esc(wk)}')"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--accent);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">
              Edit
            </button>
            <span style="color:var(--border-strong);">·</span>
            <button onclick="Teacher._deleteTimetable('${_esc(wk)}')"
                    style="font-size:var(--text-xs);font-weight:600;color:var(--danger);
                           background:none;border:none;cursor:pointer;text-decoration:underline;padding:0;">
              Delete
            </button>
          </div>
        </div>
        ${tt.note
          ? `<div style="padding:.3125rem .875rem;font-size:var(--text-xs);color:var(--text-3);
                         font-style:italic;border-bottom:1px solid var(--border);">
                ${_esc(tt.note)}
             </div>`
          : ''}
        <div style="padding:.5rem .875rem;">
          ${previewRows}
          ${periods.length > 4
            ? `<div style="font-size:var(--text-xs);color:var(--text-4);margin-top:2px;">
                 + ${periods.length - 4} more rows…
               </div>`
            : ''}
        </div>
      </div>`;
  }).join('');
}

function _editTimetableWeek(weekKey) {
  _ttSelectedWeek = weekKey;
  const sel = document.getElementById('ttWeekSelect');
  if (sel) {
    let found = false;
    for (let i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === weekKey) { sel.selectedIndex = i; found = true; break; }
    }
    if (!found && weekKey !== 'permanent') {
      const opt   = document.createElement('option');
      opt.value   = weekKey;
      opt.text    = weekKey;
      const optgroup = sel.querySelector('optgroup');
      if (optgroup) optgroup.insertBefore(opt, optgroup.firstChild);
      else sel.appendChild(opt);
      sel.value = weekKey;
    }
  }
  _ttRenderEditor();
  const wrap = document.getElementById('ttEditorWrap');
  if (wrap) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

  function _onTTClassChange() {
    const sel = document.getElementById('ttClassSelect');
    if (sel) _ttSelectedClass = sel.value;
    _ttRenderEditor();
    _ttListenAll();
  }

  function _onTTWeekChange() {
    const sel = document.getElementById('ttWeekSelect');
    if (sel) _ttSelectedWeek = sel.value;
    _ttRenderEditor();
  }

  function _ttListenAll() {
  if (typeof _ttUnsubAll === 'function') { _ttUnsubAll(); _ttUnsubAll = null; }

  const scope = _ttSelectedScope;
  if (scope === 'class' && !_ttSelectedClass) return;
  if (scope === 'student' && !_ttSelectedStudentUid) return;
  if (scope === 'group' && !(_ttSelectedGroupName || '').trim()) return;

  const { col, docId } = _ttCurrentTarget();
  if (!docId) return;

  const _ttListEl = document.getElementById('ttAllList');
  if (_ttListEl) _ttListEl.innerHTML = _skTimetableList(2);

  _ttUnsubAll = Db().collection(col).doc(docId).onSnapshot(
    function (snap) { _ttRenderAllList(snap.exists ? snap.data() : {}); },
    function (err)  {
      console.warn('[timetable] listen error:', err);
      if (_ttListEl) _ttListEl.innerHTML = '<p style="font-size:var(--text-sm);color:var(--danger);">Could not load saved timetables.</p>';
    }
  );
}

  function _clearTimetableInputs() {
    const tbody = document.getElementById('ttPeriodBody');
    if (tbody) {
      tbody.innerHTML = _ttDefaultPeriods().map(p => _ttBuildPeriodRowHtml(p)).join('');
    }
    const noteEl = document.getElementById('ttNoteInput');
    if (noteEl) noteEl.value = '';
    _ttSaveDraft();
  }

async function _saveTimetable() {
  const scope = _ttSelectedScope;
  if (!_ttSelectedWeek) { UI.toast('Please select a week.', 'warning'); return; }
  if (scope === 'class' && !_ttSelectedClass)          { UI.toast('Please select a class.', 'warning');   return; }
  if (scope === 'student' && !_ttSelectedStudentUid)   { UI.toast('Please select a student.', 'warning'); return; }
  if (scope === 'group' && !(_ttSelectedGroupName||'').trim()) { UI.toast('Please enter a group name.', 'warning'); return; }

  const periods = _ttReadPeriodsFromDOM();
  if (periods.length === 0) {
    UI.toast('Add at least one period before saving.', 'warning'); return;
  }

  const isPermanent = _ttSelectedWeek === 'permanent';
  const note        = (document.getElementById('ttNoteInput')?.value || '').trim();
  const { col, docId } = _ttCurrentTarget();
  const btn         = document.getElementById('ttSaveBtn');

  // Build a human-readable label to store so the list can display it
  let targetLabel = '';
  if (scope === 'class') {
    targetLabel = _ttSelectedClass;
  } else if (scope === 'student') {
    const found = _msgStudentCache.find(s => s.id === _ttSelectedStudentUid);
    targetLabel = found ? found.name + ' (' + found.cls + ')' : _ttSelectedStudentUid;
  } else {
    targetLabel = (_ttSelectedGroupName || '').trim();
  }

  UI.setLoading(btn, true);
  try {
    await Db().collection(col).doc(docId).set({
      targetScope: scope,
      targetLabel,
      targetId: docId,
      ...(scope === 'class'   ? { className: _ttSelectedClass } : {}),
      ...(scope === 'student' ? { studentUid: _ttSelectedStudentUid } : {}),
      ...(scope === 'group'   ? { groupName: (_ttSelectedGroupName || '').trim() } : {}),
      timetables: {
        [_ttSelectedWeek]: {
          periods,
          note,
          isPermanent: isPermanent || false,
          savedAt: firebase.firestore.FieldValue.serverTimestamp(),
        },
      },
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    const successMsg = isPermanent
      ? `Permanent timetable saved for ${targetLabel}.`
      : `Timetable saved for ${targetLabel} — ${_ttSelectedWeek}.`;
    UI.toast(successMsg, 'success');
    _ttClearDraft();
    _ttRenderEditor();
  } catch (err) {
    console.error('[timetable] save error:', err);
    UI.toast('Failed to save timetable.', 'error');
  } finally {
    UI.setLoading(btn, false);
  }
}

async function _deleteTimetable(weekKey) {
  const scope = _ttSelectedScope;
  if (!weekKey) return;

  const { col, docId } = _ttCurrentTarget();
  const isPermanent = weekKey === 'permanent';

  let targetLabel = _ttSelectedClass;
  if (scope === 'student') {
    const found = _msgStudentCache.find(s => s.id === _ttSelectedStudentUid);
    targetLabel = found ? found.name : _ttSelectedStudentUid;
  } else if (scope === 'group') {
    targetLabel = (_ttSelectedGroupName || '').trim();
  }

  const confirmMsg = isPermanent
    ? `Delete the permanent timetable for ${targetLabel}?`
    : `Delete timetable for ${targetLabel} — ${weekKey}? This cannot be undone.`;
  const ok = await UI.confirmAction(confirmMsg);
  if (!ok) return;

  try {
    await Db().collection(col).doc(docId).update({
      [`timetables.${weekKey}`]: firebase.firestore.FieldValue.delete(),
    });
    UI.toast(isPermanent ? 'Permanent timetable deleted.' : 'Timetable deleted.', 'success');
    if (weekKey === _ttSelectedWeek) _ttClearDraft();
    _ttRenderEditor();
  } catch (err) {
    console.error('[timetable] delete error:', err);
    UI.toast('Failed to delete timetable.', 'error');
  }
}

  // ═══════════════════════════════════════════════════════════
  //  END WEEKLY TIMETABLE MANAGER
  // ═══════════════════════════════════════════════════════════

  function _esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function Db() { return window.fbDb; }

  // ── jsPDF's built-in Helvetica only supports WinAnsi (Latin-1 plus a few
  // punctuation marks). Any other character (subscripts, arrows, Greek letters,
  // a true minus sign, etc.) corrupts how the whole string is encoded and measured,
  // so the line renders as garbage or letter-spaced text that runs off the page.
  // _toPdfSafe rewrites those characters into plain, readable equivalents.
  // Shared by every PDF export in this file.
  const _PDF_WIN_EXTRA = '\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D' +
                         '\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178';

  function _pdfSafeChar(ch) {
    const c = ch.charCodeAt(0);
    return (c >= 0x20 && c <= 0x7E) || (c >= 0xA0 && c <= 0xFF) || _PDF_WIN_EXTRA.indexOf(ch) !== -1;
  }

  const _PDF_CHAR_MAP = {
    // Spaces and invisible characters
    '\u2002': ' ', '\u2003': ' ', '\u2004': ' ', '\u2005': ' ', '\u2006': ' ', '\u2007': ' ',
    '\u2008': ' ', '\u2009': ' ', '\u200A': ' ', '\u202F': ' ', '\u205F': ' ', '\u3000': ' ',
    '\u200B': '', '\u200C': '', '\u200D': '', '\u2060': '', '\uFEFF': '',
    // Dashes, quotes, primes
    '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2015': '\u2014', '\u2212': '-',
    '\u02BC': "'", '\u2032': "'", '\u2033': '"', '\u201B': "'", '\u201F': '"',
    // Dots and bullets
    '\u2219': '\u00B7', '\u22C5': '\u00B7', '\u2027': '\u00B7', '\u2023': '\u2022', '\u25CF': '\u2022',
    // Arrows
    '\u2192': '->', '\u27F6': '->', '\u279C': '->', '\u2794': '->', '\u2190': '<-', '\u27F5': '<-',
    '\u2194': '<->', '\u21D2': '=>', '\u27F9': '=>', '\u21D0': '<=', '\u21D4': '<=>',
    '\u21CC': '<=>', '\u21C4': '<=>', '\u21C6': '<=>', '\u2191': '(up)', '\u2193': '(down)',
    // Maths and symbols
    '\u2264': '<=', '\u2265': '>=', '\u2260': '!=', '\u2248': '~', '\u223C': '~', '\u221D': 'prop. to',
    '\u221A': 'sqrt', '\u221E': 'infinity', '\u2211': 'sum', '\u222B': 'integral',
    '\u2234': 'therefore', '\u2235': 'because', '\u2208': 'in', '\u2206': 'Delta',
    '\u2044': '/', '\u2215': '/',
    '\u2713': '', '\u2714': '', '\u2717': '', '\u2718': '',
    // Greek letters
    '\u03B1': 'alpha', '\u03B2': 'beta', '\u03B3': 'gamma', '\u03B4': 'delta', '\u03B5': 'epsilon',
    '\u03B6': 'zeta', '\u03B7': 'eta', '\u03B8': 'theta', '\u03B9': 'iota', '\u03BA': 'kappa',
    '\u03BB': 'lambda', '\u03BD': 'nu', '\u03BE': 'xi', '\u03BF': 'o',
    '\u03C0': 'pi', '\u03C1': 'rho', '\u03C3': 'sigma', '\u03C2': 'sigma', '\u03C4': 'tau',
    '\u03C5': 'upsilon', '\u03C6': 'phi', '\u03D5': 'phi', '\u03C7': 'chi', '\u03C8': 'psi', '\u03C9': 'omega',
    '\u0393': 'Gamma', '\u0394': 'Delta', '\u0398': 'Theta', '\u039B': 'Lambda', '\u039E': 'Xi',
    '\u03A0': 'Pi', '\u03A3': 'Sigma', '\u03A6': 'Phi', '\u03A8': 'Psi', '\u03A9': 'Omega', '\u2126': 'ohm'
  };

  const _PDF_SUP = {
    '\u2070': '0', '\u00B9': '1', '\u00B2': '2', '\u00B3': '3', '\u2074': '4', '\u2075': '5',
    '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9', '\u207A': '+', '\u207B': '-',
    '\u207C': '=', '\u207D': '(', '\u207E': ')', '\u207F': 'n', '\u2071': 'i'
  };

  const _PDF_SUB = {
    '\u2080': '0', '\u2081': '1', '\u2082': '2', '\u2083': '3', '\u2084': '4', '\u2085': '5',
    '\u2086': '6', '\u2087': '7', '\u2088': '8', '\u2089': '9', '\u208A': '+', '\u208B': '-',
    '\u208C': '=', '\u208D': '(', '\u208E': ')', '\u2090': 'a', '\u2091': 'e', '\u2092': 'o',
    '\u2093': 'x', '\u2095': 'h', '\u2096': 'k', '\u2097': 'l', '\u2098': 'm', '\u2099': 'n',
    '\u209A': 'p', '\u209B': 's', '\u209C': 't'
  };

  function _toPdfSafe(str) {
    let s = String(str);

    // Superscripts: if the text holds any that Helvetica cannot draw, convert every
    // superscript run in it so the notation stays consistent.
    //   Al³⁺ -> Al3+    e⁻ -> e-    2p⁶ -> 2p^6    10⁻⁷ -> 10^-7
    if (/[\u2070\u2074-\u207F\u2071]/.test(s)) {
      s = s.replace(/[\u2070\u00B9\u00B2\u00B3\u2074-\u207F\u2071]+/g, function (run) {
        const plain = run.split('').map(function (c) { return _PDF_SUP[c] || ''; }).join('');
        return /^\d*[+-]$/.test(plain) ? plain : '^' + plain;
      });
    }

    // Micro sign renders unreliably across PDF viewers: 5 µm -> 5 um, µ = 0.5 -> mu = 0.5
    s = s.replace(/[\u00B5\u03BC](?=[A-Za-z])/g, 'u').replace(/[\u00B5\u03BC]/g, 'mu');

    // Subscripts: CO₂ -> CO2, Fe₂O₃ -> Fe2O3
    s = s.replace(/[\u2080-\u209C]/g, function (c) {
      return _PDF_SUB[c] !== undefined ? _PDF_SUB[c] : c;
    });

    let out = '';
    for (const ch of s) {
      if (_pdfSafeChar(ch)) { out += ch; continue; }
      if (Object.prototype.hasOwnProperty.call(_PDF_CHAR_MAP, ch)) { out += _PDF_CHAR_MAP[ch]; continue; }
      // Fallback: decompose accents / compatibility forms and keep whatever is safe.
      // Anything still unsupported (emoji, CJK, etc.) is dropped rather than corrupting the line.
      const folded = ch.normalize('NFKD').replace(/\u2044/g, '/').replace(/[\u0300-\u036F]/g, '');
      for (const f of folded) {
        if (_pdfSafeChar(f)) out += f;
        else if (Object.prototype.hasOwnProperty.call(_PDF_CHAR_MAP, f)) out += _PDF_CHAR_MAP[f];
      }
    }
    return out;
  }

  // Cleans any user-supplied value for drawing in a jsPDF document.
  function _pdfClean(str) {
    if (str == null) return '';
    return _toPdfSafe(String(str)).replace(/\s+/g, ' ').trim();
  }

  // Like doc.splitTextToSize, but also hard-breaks any single token wider than the line.
  // Call after setting the font size/style the text will be drawn with.
  function _pdfWrapLines(doc, text, maxW) {
    const out = [];
    doc.splitTextToSize(text, maxW).forEach(function (line) {
      if (doc.getTextWidth(line) <= maxW) { out.push(line); return; }
      let cur = '';
      for (const ch of line) {
        if (cur && doc.getTextWidth(cur + ch) > maxW) { out.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) out.push(cur);
    });
    return out;
  }

  function _loadJsPDF() {
    return new Promise((resolve, reject) => {
      if (window.jspdf && window.jspdf.jsPDF) { resolve(window.jspdf.jsPDF); return; }

      function loadScript(src) {
        return new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = src; s.onload = res; s.onerror = rej;
          document.head.appendChild(s);
        });
      }

      loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
        .then(() => loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'))
        .then(() => resolve(window.jspdf.jsPDF))
        .catch(reject);
    });
  }

  // Loads the app logo (vertex.jpeg) and crops it to just the emblem, so it can sit
  // in the PDF header. The small "VERTEX / TUTORIAL CENTRE" wordmark in the file is
  // left out because it is unreadable at letterhead size; the name is typeset instead.
  // Resolves to { data, ratio } (ratio = width / height) or null if the image cannot load.
  function _loadPdfLogo() {
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () {
        try {
          const W = img.naturalWidth, H = img.naturalHeight;
          const sx = W * 0.064, sy = H * 0.123, sw = W * 0.536, sh = H * 0.754;
          const outH = 380, outW = Math.round(outH * sw / sh);
          const cv = document.createElement('canvas');
          cv.width = outW; cv.height = outH;
          const cx = cv.getContext('2d');
          cx.fillStyle = '#ffffff';
          cx.fillRect(0, 0, outW, outH);
          cx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          // Blank out the corner where the "VERTEX / TUTORIAL CENTRE" wordmark starts,
          // so no stray letters show beside the tail of the emblem.
          const k = outH / sh;
          cx.fillStyle = '#ffffff';
          cx.fillRect((W * 0.465 - sx) * k, (H * 0.67 - sy) * k, outW, outH);
          // JPEG leaves the "white" background slightly off-white, which shows as a faint
          // box on the page. Snap near-white pixels to pure white.
          const px = cx.getImageData(0, 0, outW, outH);
          for (let i = 0; i < px.data.length; i += 4) {
            if (px.data[i] > 236 && px.data[i + 1] > 236 && px.data[i + 2] > 236) {
              px.data[i] = px.data[i + 1] = px.data[i + 2] = 255;
            }
          }
          cx.putImageData(px, 0, 0);
          resolve({ data: cv.toDataURL('image/png'), ratio: outW / outH });
        } catch (e) {
          console.warn('[teacher] logo crop failed:', e);
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = 'vertex.jpeg';
    });
  }

  async function exportTaskReportPDF(docId) {
    if (!docId) return;

    UI.toast('Generating PDF report…', 'info', 3000);

    let jsPDF;
    try {
      jsPDF = await _loadJsPDF();
    } catch (e) {
      UI.toast('Could not load PDF library. Check your internet connection.', 'error');
      return;
    }

    let taskDoc;
    try {
      taskDoc = await _readTask(docId);
      if (!taskDoc) { UI.toast('Task not found.', 'error'); return; }
    } catch (e) {
      console.error('[teacher] exportTaskReportPDF fetch error:', e);
      UI.toast('Failed to fetch task data.', 'error');
      return;
    }

    const logo = await _loadPdfLogo();

    const todayStr = (window.Tasks && Tasks._localDateStr) ? Tasks._localDateStr() : (() => {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    })();

    const allDates = (window.Tasks && Tasks._resolveTaskDates)
      ? Tasks._resolveTaskDates(taskDoc, { upToDate: todayStr })
      : (taskDoc.dates || []).filter(d => d <= todayStr);

    function getStudentsForDocId(id) {
      if (id === 'global' || id === 'weekly') return _msgStudentCache;
      if (id.startsWith('weekly_class_')) {
        const cls = id.replace('weekly_class_', '');
        return _msgStudentCache.filter(s => s.cls.replace(/\s+/g,'').toLowerCase() === cls);
      }
      if (id.startsWith('weekly_student_')) {
        const uid = id.replace('weekly_student_', '');
        return _msgStudentCache.filter(s => s.id === uid);
      }
      if (id.startsWith('class_')) {
        const cls = id.replace('class_', '');
        return _msgStudentCache.filter(s => s.cls.replace(/\s+/g,'').toLowerCase() === cls);
      }
      if (id.startsWith('student_')) {
        const uid = id.replace('student_', '');
        return _msgStudentCache.filter(s => s.id === uid);
      }
      return [];
    }

    const students = getStudentsForDocId(Tasks.targetId(docId));

    function fmtDate(str) {
      if (!str) return '-';
      const p = str.split('-');
      return new Date(+p[0], +p[1]-1, +p[2]).toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
    }
    function fmtDateShort(str) {
      if (!str) return '-';
      const p = str.split('-');
      return new Date(+p[0], +p[1]-1, +p[2]).toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short' });
    }
    function fmtDuration(ms) {
      if (!ms) return 'Default (2 hrs)';
      const h = Math.floor(ms/3600000), m = Math.floor((ms%3600000)/60000);
      if (h===0) return m + ' min';
      if (m===0) return h + ' hr';
      return h + ' hr ' + m + ' min';
    }
    function scopeText(id) {
      if (id === 'global' || id === 'weekly') return 'All Students';
      if (id.startsWith('weekly_class_') || id.startsWith('class_')) {
        const cls = id.replace('weekly_class_','').replace('class_','');
        return 'Class: ' + cls.toUpperCase();
      }
      if (id.startsWith('weekly_student_') || id.startsWith('student_')) {
        const uid = id.replace('weekly_student_','').replace('student_','');
        const s = _msgStudentCache.find(x => x.id === uid);
        return 'Student: ' + (s ? s.name : uid);
      }
      return id;
    }
    function recurrenceText(d) {
      if (!d.recurrence || d.recurrence === 'once') return 'One-time';
      if (d.recurrence === 'weekly') return 'Weekly (recurring)';
      if (d.recurrence === 'range') return 'Date range';
      return d.recurrence;
    }

    const studentStats = students.map(s => {
      const comp = _compForTask(s, docId, allDates, taskDoc.rev);
      const done = allDates.filter(d => !!comp[d]).length;
      const pastOnly = allDates.filter(d => d < todayStr);
      const missed = pastOnly.filter(d => !comp[d]).length;
      const pct = allDates.length > 0 ? Math.round((done / allDates.length) * 100) : 0;
      return { ...s, name: _pdfClean(s.name), cls: _pdfClean(s.cls), done, missed, total: allDates.length, pct, comp };
    }).sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name));

    const cohortDone     = studentStats.reduce((n, s) => n + s.done, 0);
    const cohortPossible = studentStats.length * allDates.length;
    const cohortPct      = cohortPossible > 0 ? Math.round((cohortDone / cohortPossible) * 100) : 0;

    const byClass = {};
    studentStats.forEach(s => {
      if (!byClass[s.cls]) byClass[s.cls] = { done:0, total:0, count:0 };
      byClass[s.cls].done  += s.done;
      byClass[s.cls].total += s.total;
      byClass[s.cls].count++;
    });

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // ── Page geometry (mm) ─────────────────────────────────────────
    const PAGE_W    = 210;
    const PAGE_H    = 297;
    const MARGIN    = 16;
    const CONTENT_W = PAGE_W - MARGIN * 2;
    const TOP       = 36;              // first content line on every page (below the letterhead)
    const BOTTOM    = PAGE_H - 20;     // last usable line (above the footer)

    // ── Colours: one navy accent taken from the logo, plain ink for text ─
    const C = {
      accent:  [3, 75, 168],
      ink:     [24, 28, 38],
      muted:   [96, 103, 116],
      faint:   [150, 156, 168],
      rule:    [216, 220, 227],
      wash:    [246, 247, 249],
      good:    [22, 128, 70],
      bad:     [190, 38, 38],
      warn:    [170, 100, 0],
    };

    function pctColor(pct) {
      if (pct >= 80) return C.good;
      if (pct >= 50) return C.warn;
      return C.bad;
    }

    let y = TOP;

    const LH = function (size) { return size * 0.3528 * 1.3; };      // line height for a font size
    function put(txt, x, size, style, color, opts) {                  // draw one line with its top at y
      doc.setFont('helvetica', style || 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...(color || C.ink));
      doc.text(txt, x, y + size * 0.3528 * 0.92, opts);
    }
    function fit(txt, maxW, size, style) {                            // shorten with "..." to fit one line
      doc.setFont('helvetica', style || 'normal');
      doc.setFontSize(size);
      if (doc.getTextWidth(txt) <= maxW) return txt;
      let t = txt;
      while (t.length > 1 && doc.getTextWidth(t + '...') > maxW) t = t.slice(0, -1);
      return t.replace(/\s+$/, '') + '...';
    }
    function hline(ry, color, w, x1, x2) {
      doc.setDrawColor(...color);
      doc.setLineWidth(w);
      doc.line(x1 == null ? MARGIN : x1, ry, x2 == null ? PAGE_W - MARGIN : x2, ry);
    }
    function ensure(h) {
      if (y + h > BOTTOM) { doc.addPage(); y = TOP; }
    }
    function heading(text, keepRows) {
      // keepRows: for a table, reserve room for the heading plus that many rows,
      // so a table never starts at the very bottom of a page with a single row.
      ensure(keepRows ? Math.min(20 + keepRows * 8.5, BOTTOM - TOP - 4) : 24);                                  // keeps a heading from stranding at the bottom
      put(text.toUpperCase(), MARGIN, 8, 'bold', C.accent);
      y += 4.6;
      hline(y, C.rule, 0.25);
      y += 4;
    }
    function note(text, color) {
      const lines = _pdfWrapLines(doc, text, CONTENT_W);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      lines.forEach(function (l) { ensure(5); put(l, MARGIN, 8, 'normal', color || C.muted); y += 4.2; });
    }

    // A row of big figures with hairlines above and below, no boxes.
    function statRow(items) {
      ensure(22);
      hline(y, C.rule, 0.25);
      const cw = CONTENT_W / items.length;
      items.forEach(function (it, i) {
        const x0 = MARGIN + i * cw + (i > 0 ? 5 : 0);
        if (i > 0) { doc.setDrawColor(...C.rule); doc.setLineWidth(0.25); doc.line(MARGIN + i * cw, y + 3, MARGIN + i * cw, y + 15); }
        const saved = y;
        y = saved + 3;  put(String(it.value), x0, 17, 'bold', it.color || C.ink);
        y = saved + 11.2; put(it.label, x0, 7.5, 'normal', C.muted);
        y = saved;
      });
      y += 18;
      hline(y, C.rule, 0.25);
      y += 6;
    }

    // Label / value list with hairline separators; long values wrap instead of running off the page.
    const KV_LABEL_W = 38;
    function kvRow(label, value, accent) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      const lines = _pdfWrapLines(doc, _pdfClean(value) || '-', CONTENT_W - KV_LABEL_W - 2);
      const rowH = lines.length * LH(9) + 3.4;
      ensure(rowH);
      const saved = y;
      y = saved + 1.7;
      put(label, MARGIN, 8, 'normal', C.muted);
      lines.forEach(function (l) { put(l, MARGIN + KV_LABEL_W, 9, 'normal', accent || C.ink); y += LH(9); });
      y = saved + rowH;
      hline(y, C.rule, 0.15);
    }

    // Shared table look: no fills, ink rule under the header, hairlines between rows.
    function tableBase(extra) {
      return Object.assign({
        startY: y,
        margin: { left: MARGIN, right: MARGIN, top: TOP, bottom: PAGE_H - BOTTOM },
        theme: 'plain',
        rowPageBreak: 'avoid',
        styles: { font: 'helvetica', fontSize: 8, textColor: C.ink, cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 }, valign: 'middle', overflow: 'linebreak' },
        headStyles: { fontStyle: 'bold', fontSize: 7.5, textColor: C.muted, fillColor: [255, 255, 255], halign: 'left' },
        didDrawCell: function (d) {
          if (d.section === 'head') { hline(d.cell.y + d.cell.height, C.ink, 0.4, d.cell.x, d.cell.x + d.cell.width); }
          else if (d.section === 'body') { hline(d.cell.y + d.cell.height, C.rule, 0.15, d.cell.x, d.cell.x + d.cell.width); }
        },
      }, extra);
    }

    // ── PAGE 1: TITLE ──────────────────────────────────────────────
    put('COACHING TASK REPORT', MARGIN, 7.5, 'bold', C.accent);
    y += 6;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    let titleLines = _pdfWrapLines(doc, _pdfClean(taskDoc.title) || 'Untitled Task', CONTENT_W);
    if (titleLines.length > 4) {
      titleLines = titleLines.slice(0, 4);
      titleLines[3] = fit(titleLines[3] + '...', CONTENT_W, 20, 'bold');
    }
    titleLines.forEach(function (l) { put(l, MARGIN, 20, 'bold', C.ink); y += LH(20); });
    y += 2;

    // Status dot + plain meta line
    const isActive = !!taskDoc.active;
    doc.setFillColor(...(isActive ? C.good : C.faint));
    doc.circle(MARGIN + 1.3, y + 1.9, 1.2, 'F');
    const statusWord = isActive ? 'Active' : 'Inactive';
    put(statusWord, MARGIN + 4, 9, 'bold', isActive ? C.good : C.muted);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    const statusW = doc.getTextWidth(statusWord);
    const metaX = MARGIN + 4 + statusW + 3;
    const metaTxt = '|  ' + _pdfClean(scopeText(Tasks.targetId(docId)));
    put(fit(metaTxt, PAGE_W - MARGIN - metaX, 9, 'normal'), metaX, 9, 'normal', C.muted);
    y += 11;

    statRow([
      { label: 'Students',           value: students.length },
      { label: 'Sessions to date',   value: allDates.length },
      { label: 'Completions',        value: cohortDone,       color: C.good },
      { label: 'Cohort attendance',  value: cohortPct + '%',  color: cohortPossible > 0 ? pctColor(cohortPct) : C.ink },
    ]);

    // ── TASK DETAILS ───────────────────────────────────────────────
    heading('Task details');
    kvRow('Recurrence', recurrenceText(taskDoc));
    kvRow('Session / Term', taskDoc.session ? (taskDoc.session + ' - Term ' + taskDoc.term) : 'Default (follows Questions tab)');
    if (taskDoc.examClass) kvRow('Questions from', _xcLabel(_classKeyOf(taskDoc.examClass)) + ' exams (opened to the class)');
    kvRow('Duration',   fmtDuration(taskDoc.durationMs));
    kvRow('Visibility', isActive ? 'Visible to students' : 'Hidden from students', isActive ? C.good : C.muted);
    if (taskDoc.recurrence && taskDoc.recurrence !== 'once') {
      kvRow('Start date',  taskDoc.startDate ? fmtDate(taskDoc.startDate) : '-');
      kvRow('End date',    taskDoc.endDate   ? fmtDate(taskDoc.endDate)   : 'Open-ended');
      kvRow('Active days', (taskDoc.weeklyDays && taskDoc.weeklyDays.length > 0)
        ? taskDoc.weeklyDays.join(', ')
        : taskDoc.recurrence === 'range' ? 'All calendar days' : '-');
    }
    y += 8;

    // ── TASK MESSAGE ───────────────────────────────────────────────
    // Drawn line by line, so a long message flows onto the next page instead of running off the bottom.
    if (taskDoc.message) {
      const paras = String(taskDoc.message).split(/\r?\n+/).map(_pdfClean).filter(Boolean);
      if (paras.length) {
        heading('Task message');
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
        let barStart = y;
        const flushBar = function () {
          if (y > barStart) { doc.setDrawColor(...C.rule); doc.setLineWidth(0.8); doc.line(MARGIN, barStart, MARGIN, y); }
        };
        paras.forEach(function (p, pi) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
          _pdfWrapLines(doc, p, CONTENT_W - 6).forEach(function (l) {
            if (y + LH(9) > BOTTOM) { flushBar(); doc.addPage(); y = TOP; barStart = y; }
            put(l, MARGIN + 4, 9, 'normal', C.ink);
            y += LH(9);
          });
          if (pi < paras.length - 1) y += 2;
        });
        flushBar();
        y += 8;
      }
    }

    // ── SESSIONS GRID ──────────────────────────────────────────────
    heading('Sessions to date (' + allDates.length + ')');
    if (allDates.length === 0) {
      note('No sessions have taken place yet.');
      y += 4;
    } else {
      const COLS = 5;
      const colW = CONTENT_W / COLS;
      const rowH = 11.5;
      for (let i = 0; i < allDates.length; i += COLS) {
        ensure(rowH + 1);
        allDates.slice(i, i + COLS).forEach(function (dateStr, ci) {
          const cx = MARGIN + ci * colW;
          const isToday = dateStr === todayStr;
          const completed = studentStats.filter(s => !!s.comp[dateStr]).length;
          const allDone = studentStats.length > 0 && completed === studentStats.length;
          const bar = isToday ? C.warn : allDone ? C.good : C.rule;

          doc.setDrawColor(...C.rule); doc.setLineWidth(0.2);
          doc.rect(cx, y, colW, rowH);
          doc.setFillColor(...bar);
          doc.rect(cx, y, 1, rowH, 'F');

          const saved = y;
          y = saved + 2;   put(fmtDateShort(dateStr), cx + 3.2, 8.5, 'bold', C.ink);
          y = saved + 6.6; put(isToday ? 'Today' : (completed + ' of ' + studentStats.length + ' done'), cx + 3.2, 7.5, isToday ? 'bold' : 'normal', isToday ? C.warn : C.muted);
          y = saved;
        });
        y += rowH;
      }
      y += 3;
      note('Green edge: every student completed that session. Amber edge: today.');
      y += 5;
    }

    // ── SUBJECT RESTRICTIONS ───────────────────────────────────────
    const dsKeys = Object.keys(taskDoc.dateSubjects || {});
    if (dsKeys.length > 0) {
      heading('Subject restrictions', Math.min(dsKeys.length, 4));
      doc.autoTable(tableBase({
        head: [['Date / day', 'Required subjects']],
        body: dsKeys.map(k => [
          k.match(/^\d{4}-\d{2}-\d{2}$/) ? fmtDate(k) : _pdfClean(k),
          _pdfClean((taskDoc.dateSubjects[k] || []).join(', ')) || 'None'
        ]),
        columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' } },
        tableWidth: CONTENT_W,
      }));
      y = doc.lastAutoTable.finalY + 8;
    }

    // ── ATTENDANCE & PROGRESS ──────────────────────────────────────
    // Flows on after whatever came before; the heading carries the first few rows with it
    // so the table never starts alone at the bottom of a page.
    heading('Student attendance & progress', Math.min(studentStats.length, 6) + 1);

    if (studentStats.length === 0) {
      note('No students are assigned to this task.');
    } else {
      const MAX_DATE_COLS = 10;
      const displayDates  = allDates.slice(-MAX_DATE_COLS);
      const hasMore       = allDates.length > MAX_DATE_COLS;
      const DATE_W        = 7.2;
      const FIRST_DATE_COL = 6;

      const dateHeaders = displayDates.map(function (d) {
        const p  = d.split('-');
        const dt = new Date(+p[0], +p[1]-1, +p[2]);
        return dt.toLocaleDateString('en-GB', { weekday:'narrow' }) + '\n' + dt.getDate() + '/' + (dt.getMonth() + 1);
      });

      const columnStyles = {
        0: { cellWidth: 7,  halign: 'center', textColor: C.faint },
        1: { fontStyle: 'bold', minCellWidth: 28 },
        2: { cellWidth: 18 },
        3: { cellWidth: 12, halign: 'center' },
        4: { cellWidth: 14, halign: 'center' },
        5: { cellWidth: 24, halign: 'left' },
      };
      displayDates.forEach(function (_, i) {
        columnStyles[FIRST_DATE_COL + i] = { cellWidth: DATE_W, halign: 'center', cellPadding: { top: 2.2, bottom: 2.2, left: 0.3, right: 0.3 } };
      });

      doc.autoTable(tableBase({
        head: [['#', 'Student', 'Class', 'Done', 'Missed', 'Rate'].concat(dateHeaders)],
        body: studentStats.map(function (s, idx) {
          const marks = displayDates.map(function (d) {
            if (s.comp[d])      return 'Y';
            if (d < todayStr)   return 'N';
            if (d === todayStr) return 'O';
            return '-';
          });
          return [String(idx + 1), s.name, s.cls || '-', String(s.done), String(s.missed), s.pct + '%'].concat(marks);
        }),
        tableWidth: CONTENT_W,
        columnStyles: columnStyles,
        didParseCell: function (d) {
          const ci = d.column.index;
          if (d.section === 'head' && ci >= FIRST_DATE_COL) {
            d.cell.styles.fontSize = 5.6;
            d.cell.styles.halign = 'center';
            d.cell.styles.cellPadding = { top: 2, bottom: 2, left: 0.3, right: 0.3 };
          }
          if (d.section !== 'body') return;
          const raw = String(d.cell.raw);
          if (ci === 3 && +raw > 0) { d.cell.styles.textColor = C.good; d.cell.styles.fontStyle = 'bold'; }
          if (ci === 4 && +raw > 0) { d.cell.styles.textColor = C.bad;  d.cell.styles.fontStyle = 'bold'; }
          if (ci === 5) { d.cell.styles.textColor = pctColor(parseInt(raw, 10) || 0); d.cell.styles.fontStyle = 'bold'; d.cell.styles.cellPadding = { top: 2.2, bottom: 2.2, left: 2, right: 11 }; }
          if (ci >= FIRST_DATE_COL) d.cell.text = [''];     // the mark is drawn as a shape below
        },
        didDrawCell: function (d) {
          if (d.section === 'head') { hline(d.cell.y + d.cell.height, C.ink, 0.4, d.cell.x, d.cell.x + d.cell.width); return; }
          if (d.section !== 'body') return;
          hline(d.cell.y + d.cell.height, C.rule, 0.15, d.cell.x, d.cell.x + d.cell.width);
          const ci = d.column.index;
          const cx = d.cell.x + d.cell.width / 2;
          const cy = d.cell.y + d.cell.height / 2;

          if (ci === 5) {                                     // thin progress bar to the right of the % figure
            const pct = parseInt(d.cell.raw, 10) || 0;
            const bx = d.cell.x + 12, bw = d.cell.width - 14, bh = 1.8, by = cy - bh / 2;
            doc.setFillColor(...C.rule);
            doc.roundedRect(bx, by, bw, bh, bh / 2, bh / 2, 'F');
            if (pct > 0) {
              doc.setFillColor(...pctColor(pct));
              doc.roundedRect(bx, by, Math.max(bw * pct / 100, bh), bh, bh / 2, bh / 2, 'F');
            }
          }
          if (ci >= FIRST_DATE_COL) {
            const mark = String(d.cell.raw);
            if (mark === 'Y') {
              doc.setFillColor(...C.good); doc.circle(cx, cy, 1.35, 'F');
            } else if (mark === 'N') {
              doc.setDrawColor(...C.bad); doc.setLineWidth(0.5);
              doc.line(cx - 1.2, cy - 1.2, cx + 1.2, cy + 1.2);
              doc.line(cx - 1.2, cy + 1.2, cx + 1.2, cy - 1.2);
            } else if (mark === 'O') {
              doc.setDrawColor(...C.warn); doc.setLineWidth(0.5); doc.circle(cx, cy, 1.3, 'S');
            } else {
              doc.setDrawColor(...C.faint); doc.setLineWidth(0.3); doc.line(cx - 1, cy, cx + 1, cy);
            }
          }
        },
      }));
      y = doc.lastAutoTable.finalY + 5;

      // Legend (drawn with the same shapes as the table)
      ensure(14);
      let lx = MARGIN;
      doc.setFillColor(...C.good); doc.circle(lx + 1.4, y + 2, 1.35, 'F');
      put('Done', lx + 4, 7.5, 'normal', C.muted); lx += 17;
      doc.setDrawColor(...C.bad); doc.setLineWidth(0.5);
      doc.line(lx, y + 0.8, lx + 2.4, y + 3.2); doc.line(lx, y + 3.2, lx + 2.4, y + 0.8);
      put('Missed', lx + 4, 7.5, 'normal', C.muted); lx += 20;
      doc.setDrawColor(...C.warn); doc.setLineWidth(0.5); doc.circle(lx + 1.3, y + 2, 1.3, 'S');
      put('Today, not yet done', lx + 4, 7.5, 'normal', C.muted);
      y += 6;

      if (hasMore) {
        note('Date columns show the most recent ' + MAX_DATE_COLS + ' sessions. The ' + (allDates.length - MAX_DATE_COLS) + ' earlier session(s) are included in the totals.');
      }
      if (studentStats.length > 30 && allDates.length > 0) {
        note('Individual session logs are only included for cohorts of 30 students or fewer.');
      }
      y += 6;

      // ── CLASS BREAKDOWN ────────────────────────────────────────
      const classKeys = Object.keys(byClass);
      if (classKeys.length > 1) {
        heading('Class breakdown', classKeys.length);
        doc.autoTable(tableBase({
          head: [['Class', 'Students', 'Sessions', 'Completions', 'Attendance']],
          body: classKeys.sort().map(function (cls) {
            const b   = byClass[cls];
            const pct = b.total > 0 ? Math.round((b.done / b.total) * 100) : 0;
            return [cls || '-', String(b.count), String(Math.floor(b.total / b.count)), String(b.done), pct + '%'];
          }),
          tableWidth: CONTENT_W,
          columnStyles: {
            0: { fontStyle: 'bold' },
            1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' },
            4: { halign: 'right', fontStyle: 'bold' },
          },
          didParseCell: function (d) {
            if (d.section === 'head' && d.column.index > 0) d.cell.styles.halign = 'right';
            if (d.section === 'body' && d.column.index === 4) d.cell.styles.textColor = pctColor(parseInt(d.cell.raw, 10) || 0);
          },
        }));
        y = doc.lastAutoTable.finalY + 6;
      }
    }

    // ── PER-STUDENT DETAIL PAGES ───────────────────────────────────
    if (allDates.length > 0 && studentStats.length <= 30) {
      studentStats.forEach(function (s) {
        doc.addPage();
        y = TOP;

        put(fit(s.cls || '-', CONTENT_W, 8, 'normal'), MARGIN, 8, 'bold', C.accent);
        y += 5.5;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
        _pdfWrapLines(doc, s.name || 'Student', CONTENT_W).slice(0, 2).forEach(function (l) { put(l, MARGIN, 16, 'bold', C.ink); y += LH(16); });
        y += 4;

        statRow([
          { label: 'Completed',  value: s.done,   color: C.good },
          { label: 'Missed',     value: s.missed, color: s.missed > 0 ? C.bad : C.ink },
          { label: 'Sessions',   value: s.total },
          { label: 'Attendance', value: s.pct + '%', color: pctColor(s.pct) },
        ]);

        // Full-width progress bar
        const bh = 2.4;
        doc.setFillColor(...C.rule);
        doc.roundedRect(MARGIN, y, CONTENT_W, bh, bh / 2, bh / 2, 'F');
        if (s.pct > 0) {
          doc.setFillColor(...pctColor(s.pct));
          doc.roundedRect(MARGIN, y, Math.max(CONTENT_W * s.pct / 100, bh), bh, bh / 2, bh / 2, 'F');
        }
        y += bh + 9;

        heading('Session log');

        doc.autoTable(tableBase({
          head: [['#', 'Date', 'Required subjects', 'Status']],
          body: allDates.map(function (dateStr, i) {
            const done    = !!s.comp[dateStr];
            const isPast  = dateStr < todayStr;
            const isToday = dateStr === todayStr;
            const status  = done ? 'Done' : isToday ? 'Today' : isPast ? 'Missed' : 'Upcoming';
            const p2 = dateStr.split('-');
            const dayName = new Date(+p2[0], +p2[1]-1, +p2[2]).toLocaleDateString('en-GB', { weekday:'long' });
            const subjList = (taskDoc.dateSubjects || {})[dateStr] || (taskDoc.dateSubjects || {})[dayName] || [];
            return [String(i + 1), fmtDate(dateStr), _pdfClean(subjList.join(', ')) || 'No restriction', status];
          }),
          tableWidth: CONTENT_W,
          columnStyles: {
            0: { cellWidth: 11, halign: 'center', textColor: C.faint },
            1: { cellWidth: 40 },
            3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
          },
          didParseCell: function (d) {
            if (d.section === 'head' && d.column.index === 3) d.cell.styles.halign = 'right';
            if (d.section === 'head' && d.column.index === 0) d.cell.styles.halign = 'center';
            if (d.section === 'body' && d.column.index === 3) {
              const t = String(d.cell.raw);
              d.cell.styles.textColor = t === 'Done' ? C.good : t === 'Missed' ? C.bad : t === 'Today' ? C.warn : C.faint;
            }
            if (d.section === 'body' && d.column.index === 2 && String(d.cell.raw) === 'No restriction') d.cell.styles.textColor = C.faint;
          },
        }));
        y = doc.lastAutoTable.finalY + 6;
      });
    }

    // ── LETTERHEAD + FOOTER ON EVERY PAGE ──────────────────────────
    // Drawn last, once the real page count is known, so tables that spill onto extra
    // pages always get a header and footer and the footer can say "Page 2 of 5".
    const totalPages = doc.getNumberOfPages();
    const generated  = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    const headTitle  = _pdfClean(taskDoc.title) || 'Untitled Task';

    for (let pg = 1; pg <= totalPages; pg++) {
      doc.setPage(pg);

      let textX = MARGIN;
      if (logo) {
        const lh = 15, lw = lh * logo.ratio;
        doc.addImage(logo.data, 'PNG', MARGIN, 9.5, lw, lh);
        textX = MARGIN + lw + 4;
      }
      y = 11;  put('Vertex Tutorial CBT', textX, 11, 'bold', C.ink);
      y = 17.4; put('Coaching Task Report', textX, 8, 'normal', C.muted);

      const rightW = 78;
      y = 11;   put(fit(headTitle, rightW, 8.5, 'bold'), PAGE_W - MARGIN, 8.5, 'bold', C.ink, { align: 'right' });
      y = 17.4; put('Generated ' + generated, PAGE_W - MARGIN, 8, 'normal', C.muted, { align: 'right' });
      hline(27.5, C.accent, 0.6);

      hline(PAGE_H - 14, C.rule, 0.25);
      y = PAGE_H - 11.6;
      put('Vertex Tutorial CBT  |  Confidential report', MARGIN, 7.5, 'normal', C.muted);
      put('Page ' + pg + ' of ' + totalPages, PAGE_W - MARGIN, 7.5, 'normal', C.muted, { align: 'right' });
    }

    // ── SAVE ──────────────────────────────────────────────────────
    const safeName  = (taskDoc.title || 'task').replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 60);
    const dateStamp = todayStr.replace(/-/g,'');
    doc.save('vtx_report_' + safeName + '_' + dateStamp + '.pdf');
    UI.toast('PDF report downloaded.', 'success');
  }

async function exportResultPDF(resultId) {
    if (!resultId) return;

    UI.toast('Generating PDF report…', 'info', 3000);

    let jsPDF;
    try {
      jsPDF = await _loadJsPDF();
    } catch (e) {
      UI.toast('Could not load PDF library. Check your internet connection.', 'error');
      return;
    }

    let r;
    try {
      const snap = await Db().collection('results').doc(resultId).get();
      if (!snap.exists) { UI.toast('Result not found.', 'error'); return; }
      r = snap.data();
    } catch (e) {
      console.error('[teacher] exportResultPDF fetch error:', e);
      UI.toast('Failed to fetch result data.', 'error');
      return;
    }

    // ── Strip LaTeX/KaTeX math delimiters and convert to readable plain text ──
    function _stripLatex(str) {
      if (str == null) return '';
      return String(str)
        // Display math: $$...$$ or \[...\]
        .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => m.trim())
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => m.trim())
        // Inline math: $...$ or \(...\)
        .replace(/\$([\s\S]*?)\$/g, (_, m) => m.trim())
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => m.trim())
        // Common LaTeX commands to readable text
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
        .replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)')
        .replace(/\\sqrt\s/g, 'sqrt ')
        .replace(/\^2/g, '²')
        .replace(/\^3/g, '³')
        .replace(/\^\{([^}]*)\}/g, '^($1)')
        .replace(/\_\{([^}]*)\}/g, '_($1)')
        .replace(/\\times/g, '×')
        .replace(/\\div/g, '÷')
        .replace(/\\pm/g, '±')
        .replace(/\\leq/g, '≤')
        .replace(/\\geq/g, '≥')
        .replace(/\\neq/g, '≠')
        .replace(/\\approx/g, '≈')
        .replace(/\\cdot/g, '·')
        .replace(/\\pi/g, 'π')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\theta/g, 'θ')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\implies/g, '⟹')
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\mathbf\{([^}]*)\}/g, '$1')
        .replace(/\\mathrm\{([^}]*)\}/g, '$1')
        .replace(/\{|\}/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function _pdfText(str) {
      if (str == null) return '';
      return _toPdfSafe(_stripLatex(String(str))).replace(/\s+/g, ' ').trim();
    }

    // ── PascalCase file naming (no underscores or hyphens) ──
    function _toPascalCase(str) {
      return (str || '')
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
    }

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const PAGE_W    = 210;
    const PAGE_H    = 297;
    const MARGIN    = 16;
    const CONTENT_W = PAGE_W - MARGIN * 2;

    const C = {
      text:    [28, 28, 30],
      muted:   [110, 110, 115],
      faint:   [165, 165, 170],
      divider: [225, 225, 230],
      accent:  [0, 122, 255],
      success: [40, 160, 70],
      danger:  [214, 48, 40],
      warning: [200, 130, 10],
    };

    function pctColor(pct) {
      if (pct >= 75) return C.success;
      if (pct >= 50) return C.warning;
      return C.danger;
    }

    let y = 0;

    function _drawPageHeader() {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...C.muted);
      doc.text('VERTEX TUTORIAL CBT', MARGIN, 12);

      doc.setFont('helvetica', 'normal');
      doc.text('Exam Result Report', PAGE_W - MARGIN, 10, { align: 'right' });
      doc.setFontSize(6.5);
      doc.setTextColor(...C.faint);
      doc.text(
        'Generated ' + new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
        PAGE_W - MARGIN, 14, { align: 'right' }
      );

      doc.setDrawColor(...C.divider);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, 17, PAGE_W - MARGIN, 17);

      y = 25;
    }

    function _drawPageFooter() {
      doc.setDrawColor(...C.divider);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, PAGE_H - 12, PAGE_W - MARGIN, PAGE_H - 12);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...C.faint);
      doc.text('Vertex Tutorial CBT — Confidential', MARGIN, PAGE_H - 7);
      doc.text('Page ' + doc.internal.getNumberOfPages(), PAGE_W - MARGIN, PAGE_H - 7, { align: 'right' });
    }

    function checkPage(needed) {
      if (y + needed > PAGE_H - 16) {
        doc.addPage();
        _drawPageHeader();
        _drawPageFooter();
      }
    }

    function divider() {
      doc.setDrawColor(...C.divider);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y, PAGE_W - MARGIN, y);
      y += 5;
    }

    // Wraps text and hard-breaks over-long tokens so nothing leaves the page.
    function _wrap(text, maxW) { return _pdfWrapLines(doc, text, maxW); }

    // ── PAGE 1 ──────────────────────────────────────────────────
    _drawPageHeader();
    _drawPageFooter();

    // Student name
    doc.setFontSize(17);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...C.text);
    doc.text(_pdfText(r.name) || 'Unnamed Student', MARGIN, y);
    y += 7;

    // Meta line: class / school (left) — date (right)
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...C.muted);
    const metaLeft = [r.class, r.school].filter(Boolean).map(_pdfText).join('   ·   ');
    doc.text(metaLeft, MARGIN, y);

    const ts = r.timestamp
      ? new Date(r.timestamp.toDate ? r.timestamp.toDate() : r.timestamp)
          .toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
      : '—';
    doc.text(ts, PAGE_W - MARGIN, y, { align: 'right' });
    y += 6;

    // Session and term this test was taken in
    const _per = _periodOf(r);
    doc.setFontSize(9);
    doc.setFont('helvetica', _per.has ? 'bold' : 'italic');
    doc.setTextColor(...(_per.has ? C.text : C.muted));
    doc.text(_per.has ? 'Session: ' + _pdfText(_per.label) : 'Session: not recorded (older result)', MARGIN, y);
    y += 7;

    divider();

    // ── OVERALL SCORE + SUBJECT TABLE ─────────────────────────────
    const pct      = r.percentage || 0;
    const gradeClr = pctColor(pct);
    const subjects = r.subjects || [];
    const blockStartY = y;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...C.muted);
    doc.text('OVERALL SCORE', MARGIN, blockStartY);

    doc.setFontSize(30);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...gradeClr);
    doc.text(pct + '%', MARGIN, blockStartY + 17);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...C.text);
    doc.text('Grade ' + (_pdfText(r.grade) || '—'), MARGIN, blockStartY + 23);

    let rightBlockH = 0;
    if (subjects.length > 0) {
      const tblX = MARGIN + 55;
      const tblW = CONTENT_W - 55;
      let ty = blockStartY + 2;

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...C.muted);
      doc.text('SUBJECT', tblX, ty);
      doc.text('SCORE', tblX + tblW, ty, { align: 'right' });
      ty += 4;
      doc.setDrawColor(...C.divider);
      doc.setLineWidth(0.2);
      doc.line(tblX, ty, tblX + tblW, ty);
      ty += 5;

      subjects.forEach(subj => {
        const sp    = r.scores?.[subj] ?? 0;
        const cc    = r.correctCounts?.[subj];
        const total = (r.questionSnapshots?.[subj] || []).length;

        // Subject name — wrap if needed
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...C.text);
        const subjLabel = _pdfText(subj);
        const subjLines = _wrap(subjLabel, tblW - 40);
        doc.text(subjLines, tblX, ty);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...pctColor(sp));
        const scoreLabel = sp + '%' + (cc != null && total ? '  (' + cc + '/' + total + ')' : '');
        doc.text(scoreLabel, tblX + tblW, ty, { align: 'right' });
        ty += subjLines.length * 5.5;
      });

      rightBlockH = ty - blockStartY;
    }

    y = blockStartY + Math.max(28, rightBlockH) + 6;
    divider();

    // ── NO DETAILED DATA FALLBACK ─────────────────────────────────
    if (!r.questionSnapshots) {
      checkPage(20);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(...C.muted);
      const noteLines = doc.splitTextToSize(
        'A detailed question-by-question breakdown is not available for this result. ' +
        'It was submitted before per-question tracking was introduced.',
        CONTENT_W
      );
      doc.text(noteLines, MARGIN, y + 4);

      const safeName = _toPascalCase(r.name || 'Student');
      doc.save('VtxResult' + safeName + _periodFileTag(r) + '.pdf');
      UI.toast('PDF downloaded.', 'success');
      return;
    }

    // ── QUESTION BREAKDOWN ───────────────────────────────────────
    checkPage(12);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...C.muted);
    doc.text('QUESTION BREAKDOWN', MARGIN, y);
    y += 8;

    subjects.forEach(subj => {
      const qs = r.questionSnapshots[subj] || [];
      if (qs.length === 0) return;

      const correctCount = r.correctCounts?.[subj] ?? qs.filter(q => q.chosen === q.ans).length;
      const subjPct      = r.scores?.[subj] ?? 0;

      checkPage(14);
      doc.setFontSize(11.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...C.accent);
      doc.text(_pdfText(subj), MARGIN, y);

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...pctColor(subjPct));
      doc.text(correctCount + '/' + qs.length + ' correct   ·   ' + subjPct + '%', PAGE_W - MARGIN, y, { align: 'right' });
      y += 3;
      doc.setDrawColor(...C.accent);
      doc.setLineWidth(0.5);
      doc.line(MARGIN, y, PAGE_W - MARGIN, y);
      y += 6;

      qs.forEach((q, i) => {
        const isSkipped = q.chosen === null || q.chosen === undefined;
        const isCorrect = !isSkipped && q.chosen === q.ans;
        const statusWord  = isCorrect ? 'Correct' : isSkipped ? 'Skipped' : 'Incorrect';
        const statusColor = isCorrect ? C.success : isSkipped ? C.faint : C.danger;

        // Clean all text through _pdfText which strips LaTeX
        const qText  = _pdfText(q.q || '');
        // IMPORTANT: set the exact font size/style that will be used to DRAW this text
        // before measuring the wrap width, otherwise splitTextToSize measures against
        // the wrong font and the drawn text overflows the page margin.
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        const qLines = _wrap((i + 1) + '. ' + qText, CONTENT_W);

        const chosenRaw   = isSkipped ? 'Not answered' : _pdfText(q.opts?.[q.chosen] ?? '—');
        doc.setFontSize(8.3);
        doc.setFont('helvetica', 'bold');
        const answerLines = _wrap('Answer (' + statusWord + '): ' + chosenRaw, CONTENT_W - 4);

        const showCorrect  = !isCorrect;
        const correctRaw   = _pdfText(q.opts?.[q.ans] ?? '—');
        doc.setFontSize(8.3);
        doc.setFont('helvetica', 'normal');
        const correctLines = showCorrect ? _wrap('Correct answer: ' + correctRaw, CONTENT_W - 4) : [];

        const expText  = q.exp ? _pdfText(q.exp) : '';
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        const expLines = expText ? _wrap('Explanation: ' + expText, CONTENT_W - 4) : [];

        const neededH =
          qLines.length * 4.3 + 2 +
          answerLines.length * 4 + 1.5 +
          (correctLines.length ? correctLines.length * 4 + 1.5 : 0) +
          (expLines.length ? expLines.length * 3.8 + 2 : 0) + 6;

        checkPage(neededH);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...C.text);
        doc.text(qLines, MARGIN, y);
        y += qLines.length * 4.3 + 2;

        doc.setFontSize(8.3);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...statusColor);
        doc.text(answerLines, MARGIN + 2, y);
        y += answerLines.length * 4 + 1.5;

        if (showCorrect) {
          doc.setFontSize(8.3);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...C.success);
          doc.text(correctLines, MARGIN + 2, y);
          y += correctLines.length * 4 + 1.5;
        }

        if (expLines.length) {
          doc.setFontSize(8);
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(...C.muted);
          doc.text(expLines, MARGIN + 2, y);
          y += expLines.length * 3.8 + 2;
        }

        y += 2.5;
        if (i < qs.length - 1) {
          doc.setDrawColor(...C.divider);
          doc.setLineWidth(0.15);
          doc.line(MARGIN, y, PAGE_W - MARGIN, y);
          y += 4;
        }
      });

      y += 4;
    });

    const safeName = _toPascalCase(r.name || 'Student');
    doc.save('VtxResult' + safeName + _periodFileTag(r) + '.pdf');
    UI.toast('PDF downloaded.', 'success');
  }
  
   /* ─────────────────────────────────────────────────────── */
  /* Activity Log                                            */
  /* ─────────────────────────────────────────────────────── */
  let _activityUnsub = null;
  let _activityNewCount = 0;

  const ACTION_META = {
    login:               { icon: 'ph-sign-in',         label: 'Logged in',           color: 'var(--success)' },
    logout:              { icon: 'ph-sign-out',        label: 'Logged out',          color: 'var(--danger)'  },
    dashboard_view:      { icon: 'ph-house',           label: 'Opened dashboard',    color: 'var(--accent)'  },
    exam_start:          { icon: 'ph-note-pencil',     label: 'Started exam',        color: 'var(--accent)'  },
    exam_timer_start:    { icon: 'ph-timer',           label: 'Timer started',       color: 'var(--accent)'  },
    exam_resume:         { icon: 'ph-arrow-counter-clockwise', label: 'Resumed exam', color: 'var(--warning)' },
    exam_submit:         { icon: 'ph-check-circle',    label: 'Submitted exam',      color: 'var(--success)' },
    exam_switch_subject: { icon: 'ph-books',           label: 'Switched subject',    color: 'var(--info)'    },
    exam_tab_switch:     { icon: 'ph-warning',         label: 'Switched tabs',       color: 'var(--danger)'  },
    chat_open:           { icon: 'ph-chat-circle',     label: 'Opened Chat',         color: 'var(--success)' },
    groupchat_open:      { icon: 'ph-users',           label: 'Opened Group Chat',   color: 'var(--success)' },
    dm_open:             { icon: 'ph-envelope',        label: 'Opened Messages',     color: 'var(--accent)'  },
    studyroom_open:      { icon: 'ph-book-open',       label: 'Opened Study Room',   color: 'var(--info)'    },
    threedclass_open:    { icon: 'ph-cube',            label: 'Opened 3D Class',     color: 'var(--accent)'  },
    liveclass_done:      { icon: 'ph-film-slate',      label: 'Finished Live Class', color: 'var(--success)' },
    general_studies_open:{ icon: 'ph-book-bookmark',   label: 'Opened Gen. Studies', color: '#7c3aed'         },
    game_lobby_open:     { icon: 'ph-game-controller', label: 'Opened Games',        color: 'var(--accent)'  },
    ai_tutor_open:       { icon: 'ph-robot',           label: 'Opened AI Tutor',     color: 'var(--accent)'  },
  };
  
  function _activityTimeAgo(ts) {
    if (!ts) return '';

    const d = ts.toDate ? ts.toDate() : new Date(ts);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);

    if (diff < 5) return 'just now';
    if (diff < 60) return diff + 's ago';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';

    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short'
    });
  }

  function _renderActivityFeed(docs) {
    const container = document.getElementById('activityFeedList');

    if (!container) return;

    if (docs.length === 0) {
      container.innerHTML =
        '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;' +
          'gap:.625rem;text-align:center;padding:3rem 1rem;color:var(--text-3);' +
          'font-size:var(--text-sm);">' +
          '<i class="ph ph-tray" style="font-size:1.75rem;color:var(--text-4);"></i>' +
          '<span>No activity yet. Actions taken by students will appear here in real time.</span>' +
        '</div>';

      return;
    }

    container.innerHTML = docs.map(function (doc) {
      const d = doc.data();

      const meta = ACTION_META[d.action] || {
        icon: 'ph-circle',
        label: d.action || 'Unknown activity',
        color: 'var(--text-3)'
      };

      const timeAgo = _activityTimeAgo(d.timestamp);

      const ts = d.timestamp
        ? (d.timestamp.toDate ? d.timestamp.toDate() : new Date(d.timestamp))
            .toLocaleString('en-GB', {
              dateStyle: 'short',
              timeStyle: 'medium'
            })
        : '';

      // Extra detail chip for exam results
      let extraChip = '';

      if (d.action === 'exam_submit' && d.percentage != null) {
        const gradeColor =
          d.percentage >= 70
            ? 'var(--success)'
            : d.percentage >= 50
              ? 'var(--warning)'
              : 'var(--danger)';

        extraChip =
          '<span style="display:inline-flex;align-items:center;gap:.25rem;' +
            'font-size:.625rem;font-weight:700;padding:1px 7px;border-radius:99px;' +
            'background:' + gradeColor + ';color:#fff;margin-left:.375rem;">' +
            d.percentage + '% · Grade ' + (d.grade || '?') +
          '</span>';
      }

      if (d.action === 'exam_tab_switch' && d.warningNumber) {
        extraChip =
          '<span style="font-size:.625rem;font-weight:700;padding:1px 7px;border-radius:99px;' +
            'background:var(--danger-subtle);color:var(--danger);' +
            'border:1px solid var(--danger-border);margin-left:.375rem;">' +
            'Warning ' + d.warningNumber + '/3' +
          '</span>';
      }

      return (
        '<div style="display:flex;align-items:flex-start;gap:.75rem;padding:.75rem 1rem;' +
          'border-bottom:1px solid var(--border);transition:background .1s;" ' +
          'onmouseenter="this.style.background=\'var(--bg-subtle)\'" ' +
          'onmouseleave="this.style.background=\'\'">' +

          // Action icon
          '<div style="flex-shrink:0;width:34px;height:34px;border-radius:var(--r-full);' +
            'background:var(--bg-subtle);border:1px solid var(--border);' +
            'display:flex;align-items:center;justify-content:center;' +
            'color:' + meta.color + ';" ' +
            'title="' + _esc(meta.label) + '">' +
            '<i class="ph ' + meta.icon + '" style="font-size:1.125rem;line-height:1;"></i>' +
          '</div>' +

          // Content
          '<div style="flex:1;min-width:0;">' +

            '<div style="display:flex;align-items:center;gap:.375rem;flex-wrap:wrap;">' +

              '<span style="font-size:var(--text-sm);font-weight:700;color:var(--text-1);">' +
                _esc(d.name || 'Unknown') +
              '</span>' +

              '<span style="font-size:.6875rem;font-weight:500;color:var(--text-4);">·</span>' +

              '<span style="font-size:.6875rem;color:var(--text-3);">' +
                _esc(d.class || '') +
              '</span>' +

              extraChip +

            '</div>' +

            '<p style="font-size:var(--text-sm);color:var(--text-2);margin-top:2px;' +
              'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
              _esc(d.detail || meta.label) +
            '</p>' +

          '</div>' +

          // Time
          '<div style="flex-shrink:0;text-align:right;">' +

            '<span style="font-size:.625rem;color:var(--text-4);white-space:nowrap;" ' +
              'title="' + _esc(ts) + '">' +
              _esc(timeAgo) +
            '</span>' +

          '</div>' +

        '</div>'
      );
    }).join('');
  }

  function _loadActivityLog() {
    const container = document.getElementById('teacher-activity');

    if (!container) return;

    // Cancel any previous listener
    if (_activityUnsub) {
      _activityUnsub();
      _activityUnsub = null;
    }

    _activityNewCount = 0;
    _updateActivityBadge(0);

    // Merge approval-related action meta from ActivityLog module (lazy — runs after all scripts load)
    if (window._ApprovalActionMeta) {
      Object.assign(ACTION_META, window._ApprovalActionMeta);
    }

    container.innerHTML =
      '<div style="margin-bottom:1rem;">' +

        '<div style="display:flex;align-items:center;justify-content:space-between;' +
          'flex-wrap:wrap;gap:.75rem;">' +

          '<div>' +

            '<h2 style="font-size:var(--text-md);font-weight:600;color:var(--text-1);' +
              'letter-spacing:-0.015em;">' +
              'Student Activity Log' +
            '</h2>' +

            '<p style="font-size:var(--text-xs);color:var(--text-3);margin-top:2px;">' +
              'Real-time feed of everything students do, with live updates.' +
            '</p>' +

          '</div>' +

          '<div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;">' +

            '<select id="activityFilterAction" onchange="Teacher._filterActivity()" ' +

              'style="font-size:var(--text-xs);padding:.3125rem .625rem;' +
                'border-radius:var(--r-md);border:1px solid var(--border);' +
                'background:var(--bg-base);color:var(--text-1);' +
                'font-family:var(--font);cursor:pointer;">' +

              '<option value="">All actions</option>' +
              '<option value="login">Logins</option>' +
              '<option value="logout">Logouts</option>' +
              '<option value="exam_start,exam_timer_start,exam_submit,exam_resume">Exam activity</option>' +
              '<option value="exam_tab_switch">Tab switches</option>' +
              '<option value="chat_open,groupchat_open,dm_open">Chat & Messages</option>' +
              '<option value="game_lobby_open">Games</option>' +
              '<option value="ai_tutor_open">AI Tutor</option>' +
              '<option value="registration_pending,registration_approved,registration_declined">Registrations</option>' +

            '</select>' +

            '<input id="activityFilterName" type="text" placeholder="Filter by name…" ' +
              'oninput="Teacher._filterActivity()" ' +

              'style="font-size:var(--text-xs);padding:.3125rem .625rem;' +
                'border-radius:var(--r-md);border:1px solid var(--border);' +
                'background:var(--bg-base);color:var(--text-1);' +
                'font-family:var(--font);width:130px;" />' +

            '<div id="activityLiveIndicator" ' +

              'style="display:inline-flex;align-items:center;gap:.3rem;font-size:.6875rem;' +
                'font-weight:600;color:var(--success);white-space:nowrap;">' +

              '<span style="width:7px;height:7px;border-radius:50%;background:var(--success);' +
                'display:inline-block;animation:cbt-pulse 1.5s ease-in-out infinite;"></span>' +

              'LIVE' +

            '</div>' +

          '</div>' +

        '</div>' +

      '</div>' +

      '<div id="activityStatsBar" style="display:flex;gap:.625rem;flex-wrap:wrap;' +
        'margin-bottom:1rem;">' + _skActivityStats() + '</div>' +

      '<div style="border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden;' +
        'background:var(--bg-base);">' +

        '<div id="activityFeedList">' + _skActivityFeed(7) + '</div>' +

      '</div>';

    let _allDocs = [];

    function _buildStats(docs) {
      const bar = document.getElementById('activityStatsBar');

      if (!bar) return;

      const now = Date.now();
      const recentUids = new Set();

      const loginCount = docs.filter(function (d) {
        return d.data().action === 'login';
      }).length;

      const examCount = docs.filter(function (d) {
        return d.data().action === 'exam_submit';
      }).length;

      const tabWarnings = docs.filter(function (d) {
        return d.data().action === 'exam_tab_switch';
      }).length;

      const pendingRegs = docs.filter(function (d) {
        return d.data().action === 'registration_pending';
      }).length;

      docs.forEach(function (d) {
        const ts = d.data().timestamp;
        if (!ts) return;
        const t = ts.toDate ? ts.toDate().getTime() : new Date(ts).getTime();
        if (now - t < 30 * 60 * 1000) {
          recentUids.add(d.data().uid);
        }
      });

      const stats = [
        {
          label: 'Active (30 min)',
          value: recentUids.size,
          color: 'var(--success)'
        },
        {
          label: 'Logins today',
          value: loginCount,
          color: 'var(--accent)'
        },
        {
          label: 'Exams submitted',
          value: examCount,
          color: 'var(--info)'
        },
        {
          label: 'Tab warnings',
          value: tabWarnings,
          color: tabWarnings > 0 ? 'var(--danger)' : 'var(--text-3)'
        },
        {
          label: 'Pending signups',
          value: pendingRegs,
          color: pendingRegs > 0 ? 'var(--warning)' : 'var(--text-3)'
        }
      ];

      bar.innerHTML = stats.map(function (s) {
        return (
          '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;' +
            'min-width:80px;padding:.5rem .875rem;border-radius:var(--r-lg);' +
            'border:1px solid var(--border);background:var(--bg-base);">' +
            '<span style="font-size:1.25rem;font-weight:800;color:' + s.color + ';line-height:1;">' +
              s.value +
            '</span>' +
            '<span style="font-size:.5625rem;font-weight:600;color:var(--text-4);' +
              'text-transform:uppercase;letter-spacing:.06em;margin-top:2px;white-space:nowrap;">' +
              _esc(s.label) +
            '</span>' +
          '</div>'
        );
      }).join('');
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    _activityUnsub = window.fbDb
      .collection('activityLog')
      .where('timestamp', '>=', since)
      .orderBy('timestamp', 'desc')
      .limit(200)
      .onSnapshot(
        function (snap) {
          _allDocs = snap.docs;

          _buildStats(_allDocs);

          Teacher._filterActivity();

          if (snap.docChanges) {
            const newAdded = snap.docChanges().filter(function (c) {
              return c.type === 'added';
            });

            if (newAdded.length > 0 && _allDocs.length > newAdded.length) {
              _activityNewCount += newAdded.length;
              _updateActivityBadge(_activityNewCount);
            }
          }
        },

        function (err) {
          console.error('[teacher] activityLog listener error:', err);

          const feedEl = document.getElementById('activityFeedList');

          if (feedEl) {
            feedEl.innerHTML =
              '<div style="display:flex;flex-direction:column;align-items:center;' +
                'justify-content:center;gap:.5rem;text-align:center;padding:2rem;' +
                'color:var(--danger);font-size:var(--text-sm);">' +
                '<i class="ph ph-warning-circle" style="font-size:1.5rem;"></i>' +
                '<span>Could not load activity log. Check Firestore rules.</span>' +
              '</div>';
          }
        }
      );

    _reg('activityLog', _activityUnsub);

    window._activityAllDocs = function () {
      return _allDocs;
    };
  }

  function _filterActivity() {
    const allDocs = window._activityAllDocs
      ? window._activityAllDocs()
      : [];

    const nameQ = (
      (document.getElementById('activityFilterName') || {}).value || ''
    ).toLowerCase().trim();

    const actionQ = (
      (document.getElementById('activityFilterAction') || {}).value || ''
    ).trim();

    const actionList = actionQ
      ? actionQ.split(',')
      : [];

    const filtered = allDocs.filter(function (doc) {
      const d = doc.data();

      if (
        nameQ &&
        !(d.name || '').toLowerCase().includes(nameQ)
      ) {
        return false;
      }

      if (
        actionList.length > 0 &&
        !actionList.includes(d.action)
      ) {
        return false;
      }

      return true;
    });

    _renderActivityFeed(filtered);

    _activityNewCount = 0;
    _updateActivityBadge(0);
  }

  function _updateActivityBadge(count) {
    const badge = document.getElementById('badge-activity');

    if (!badge) return;

    if (count > 0) {
      badge.textContent = count > 99
        ? '99+'
        : String(count);

      badge.classList.add('is-visible');
    } else {
      badge.textContent = '';
      badge.classList.remove('is-visible');
    }
  }
  
  window.Teacher = {
  cancelListeners,
  renderTeacherDashboard,
  showTab,
  logout,
  _loadStudents,
  removeStudent,
  editStudent,
  _saveStudentEdit,
  toggleAdmin,
  deleteResult,
  addSchool,
  renameSchool,
  deleteSchool,
  addTaskDate,
  deleteTask,
  toggleTaskActive,
  editTask,
  cancelTaskEdit,
  deleteAllTasks,
  saveTasksConfig,
  sendPrivateMessage,
  _setMsgMode,
  _filterMsgStudents,
  _updateMsgSelectedCount,
  _selectAllMsgStudents,
  _clearMsgStudents,
  _setTaskScope,
  _setAssignScope,
  _onTaskTargetChange,
  _onTaskPeriodChange,
  _selectAllDateSubjects,
  _clearDateSubjects,
  _selectAllDaySubjects,
  _clearDaySubjects,
  _updateDaySubjCount,
  exportTaskReportPDF,
  exportResultPDF,
  _loadTimetableManager,
  _onTTClassChange,
  _onTTWeekChange,
  _ttListenAll,
  _ttRenderEditor,
  _ttAddEmptyPeriodRow,
  _ttAddBreakRow,
  _ttAddLunchRow,
  _saveTimetable,
  _deleteTimetable,
  _editTimetableWeek,
  _clearTimetableInputs,
  _getMondayForWeek,
  _showGamesSubTab,
  _ttSyncTimeHidden,
  _setTTScope,
  _onTTStudentChange,
  _onTTGroupNameChange,
  _ttRenderGroupMembers,
  _ttSelectAllGroupMembers,
  _ttClearGroupMembers,
  _ttSaveGroupMembers,
  _ttDiscardDraft,
  _moveNavIndicator,
  _injectTeacherNavStyles,
  _loadActivityLog,
  _filterActivity,
  _updateActivityBadge,
  get _msgStudentCache() { return _msgStudentCache; },
};

})();
