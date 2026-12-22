/* 27/27 — app shell: state, routing, persistence, events. */
(function () {
  'use strict';
  const T = window.T27;

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  T.state = T.loadState();
  T.ui = {
    view: 'command',
    calendarMonth: '2027-01',
    selectedDate: '2027-01-01',
    rulesFilter: 'all',
    activePillar: 'wealth',
    cosmosFilter: 'all',
  };

  // ---------------------------------------------------------------------------
  // Toasts + save status
  // ---------------------------------------------------------------------------
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('is-on'); }, 2800);
  }

  function stampSaved() {
    const el = $('#saveStatus');
    if (!el) return;
    const d = new Date();
    el.innerHTML = '<i class="save-dot"></i><span>Saved · ' + T.pad2(d.getHours()) + ':' + T.pad2(d.getMinutes()) + '</span>';
  }

  function persist() {
    T.saveState();
    stampSaved();
  }

  // ---------------------------------------------------------------------------
  // Navigation + render
  // ---------------------------------------------------------------------------
  const NAV_IDS = T.NAV.map(function (n) { return n.id; });

  function renderNav() {
    const side = $('#sideNav'), mob = $('#mobileNav');
    if (side) side.innerHTML = T.NAV.map(function (n) {
      return '<button class="nav-item" data-nav="' + n.id + '"><span class="nav-num">' + n.num + '</span><span class="nav-label">' + T.esc(n.label) + '</span><span class="nav-arrow" aria-hidden="true">→</span></button>';
    }).join('');
    if (mob) mob.innerHTML = T.NAV.map(function (n) {
      return '<button class="mnav-item" data-nav="' + n.id + '"><span class="nav-num">' + n.num + '</span><span>' + T.esc(n.label) + '</span></button>';
    }).join('');
  }

  function syncChrome() {
    const view = T.ui.view;
    $$('[data-nav]').forEach(function (el) {
      if (el.classList.contains('nav-item') || el.classList.contains('mnav-item')) {
        const on = el.getAttribute('data-nav') === view;
        el.classList.toggle('is-active', on);
        if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
      }
    });
    const bday = $('#sideBday');
    if (bday) bday.innerHTML = T.sidebarBirthday();
    const today = T.todayISO();
    const st = $('#sideToday');
    if (st) st.textContent = T.fmtDateLong(today) + ' · IST';
    const mt = $('#mobileToday');
    if (mt) mt.textContent = T.fmtDateLong(today);
    const meta = T.NAV.find(function (n) { return n.id === view; });
    document.title = (meta ? meta.label + ' · ' : '') + '27/27 — The 2027 Build Tracker';
  }

  function render(opts) {
    opts = opts || {};
    const keep = opts.keepScroll ? window.scrollY : 0;
    const html = T.views[T.ui.view]();
    const root = $('#view');
    root.innerHTML = html;
    syncChrome();
    // 'instant' overrides the CSS smooth-scroll so a new view always starts at the top.
    if (opts.keepScroll) window.scrollTo({ top: keep, left: 0, behavior: 'instant' });
    else window.scrollTo({ top: opts.scrollTo || 0, left: 0, behavior: 'instant' });
  }

  function setView(id) {
    if (NAV_IDS.indexOf(id) === -1) id = 'command';
    T.ui.view = id;
    render({ scrollTo: 0 });
  }

  // Render synchronously and push the hash without waiting for hashchange. This keeps
  // follow-up work (scroll to a rule card, the birthday portal) deterministic.
  function navigate(id) {
    if (NAV_IDS.indexOf(id) === -1) id = 'command';
    const target = '#/' + id;
    if (window.location.hash !== target) {
      try {
        window.history.pushState(null, '', target);
      } catch (e) {
        window.location.hash = target; // very old browsers: hashchange will render again
      }
    }
    setView(id);
  }

  window.addEventListener('hashchange', function () {
    const id = window.location.hash.replace(/^#\/?/, '') || 'command';
    setView(NAV_IDS.indexOf(id) === -1 ? 'command' : id);
  });

  // ---------------------------------------------------------------------------
  // Routing helpers
  // ---------------------------------------------------------------------------
  function openDay(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if (date < '2027-01-01' || date > '2027-12-31') {
      toast('That date is outside 2027 — opening the closest 2027 day.');
      date = date < '2027-01-01' ? '2027-01-01' : '2027-12-31';
    }
    T.ui.calendarMonth = date.slice(0, 7);
    T.ui.selectedDate = date;
    navigate('calendar');
  }

  function openMonth(mk, day) {
    if (mk < '2027-01' || mk > '2027-12') return;
    T.ui.calendarMonth = mk;
    T.ui.selectedDate = mk + '-' + T.pad2(day || 1);
    navigate('calendar');
  }

  function scrollToEl(sel) {
    const el = $(sel);
    if (!el) return;
    window.requestAnimationFrame(function () {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ---------------------------------------------------------------------------
  // North-star surgical updates (keeps input focus while typing)
  // ---------------------------------------------------------------------------
  function refreshNorthStar(pillarKey) {
    const ns = T.state.pillars[pillarKey].northStar;
    const pct = T.northStarPct(ns);
    const pctEl = $('#nsPct'), barEl = $('#nsBar'), nowEl = $('#nsNow'), targetEl = $('#nsTarget');
    if (pctEl) pctEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';
    if (nowEl) nowEl.textContent = T.nsValueLabel(pillarKey, ns.current);
    if (targetEl) targetEl.textContent = T.nsValueLabel(pillarKey, ns.target);
  }

  // ---------------------------------------------------------------------------
  // Click handling
  // ---------------------------------------------------------------------------
  document.addEventListener('click', function (ev) {
    const navEl = ev.target.closest('[data-nav]');
    if (navEl) {
      navigate(navEl.getAttribute('data-nav'));
      return;
    }
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.getAttribute('data-action');
    const ds = el.dataset;

    switch (action) {
      case 'open-day':
        openDay(ds.date);
        break;

      case 'open-birthday':
        navigate('cosmos');
        scrollToEl('#birthdayPortal');
        break;

      case 'open-rule': {
        T.ui.rulesFilter = 'all';
        navigate('rules');
        const card = $('[data-rule-card="' + ds.rule + '"]');
        if (card) {
          window.requestAnimationFrame(function () {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            card.classList.add('is-flash');
            window.setTimeout(function () { card.classList.remove('is-flash'); }, 1800);
          });
        }
        break;
      }

      case 'open-pillar':
        T.ui.activePillar = ds.pillar;
        navigate('builds');
        break;

      case 'goto-month':
        openMonth(ds.month, 15);
        break;

      case 'toggle-rule-day': {
        const d = ds.date;
        if (T.state.ruleDays[d]) { delete T.state.ruleDays[d]; } else { T.state.ruleDays[d] = true; }
        persist();
        render({ keepScroll: true });
        break;
      }

      case 'set-rules-filter':
        T.ui.rulesFilter = ds.filter;
        render({ keepScroll: true });
        break;

      case 'set-rule-status': {
        const key = String(ds.rule);
        const cur = T.state.rules[key] || (T.state.rules[key] = { status: 'idle', note: '' });
        cur.status = ds.status;
        persist();
        render({ keepScroll: true });
        if (T.ui.rulesFilter !== 'all' && T.ui.rulesFilter !== ds.status) {
          // keep filter; the card simply leaves the filtered list
        }
        break;
      }

      case 'toggle-ms': {
        const pillar = T.state.pillars[ds.pillar];
        const m = pillar.milestones.find(function (x) { return x.id === ds.id; });
        if (m) { m.done = !m.done; persist(); render({ keepScroll: true }); }
        break;
      }

      case 'delete-ms': {
        const pillar = T.state.pillars[ds.pillar];
        const m = pillar.milestones.find(function (x) { return x.id === ds.id; });
        if (m && window.confirm('Delete milestone: “' + m.title + '”?')) {
          pillar.milestones = pillar.milestones.filter(function (x) { return x.id !== ds.id; });
          persist();
          render({ keepScroll: true });
          toast('Milestone deleted');
        }
        break;
      }

      case 'set-pillar':
        T.ui.activePillar = ds.pillar;
        render({ scrollTo: 0 });
        break;

      case 'cal-prev':
      case 'cal-next': {
        const nextMk = T.shiftMonth(T.ui.calendarMonth, action === 'cal-prev' ? -1 : 1);
        if (nextMk < '2027-01' || nextMk > '2027-12') return;
        T.ui.calendarMonth = nextMk;
        T.ui.selectedDate = (T.todayISO().slice(0, 7) === nextMk) ? T.todayISO() : nextMk + '-01';
        render({ keepScroll: true });
        break;
      }

      case 'cal-today': {
        const today = T.todayISO();
        if (today.slice(0, 4) === '2027') {
          T.ui.calendarMonth = today.slice(0, 7);
          T.ui.selectedDate = today;
        } else {
          T.ui.calendarMonth = '2027-01';
          T.ui.selectedDate = '2027-01-01';
          toast('Today is ' + T.fmtDateShort(today) + ' — showing 1 Jan 2027.');
        }
        render({ keepScroll: true });
        break;
      }

      case 'cal-birthday':
        T.ui.calendarMonth = '2027-08';
        T.ui.selectedDate = T.BIRTHDAY;
        render({ keepScroll: true });
        break;

      case 'set-month': {
        const mk = ds.month;
        if (mk === T.ui.calendarMonth) return;
        T.ui.calendarMonth = mk;
        T.ui.selectedDate = (T.todayISO().slice(0, 7) === mk) ? T.todayISO() : mk + '-01';
        render({ keepScroll: true });
        break;
      }

      case 'select-day':
        if (ds.date === T.ui.selectedDate) return;
        T.ui.selectedDate = ds.date;
        render({ keepScroll: true });
        break;

      case 'select-prev-day':
      case 'select-next-day': {
        const next = T.addDays(T.ui.selectedDate, action === 'select-prev-day' ? -1 : 1);
        if (next < '2027-01-01' || next > '2027-12-31') return;
        T.ui.selectedDate = next;
        T.ui.calendarMonth = next.slice(0, 7);
        render({ keepScroll: true });
        break;
      }

      case 'delete-event': {
        T.state.events = T.state.events.filter(function (e) { return e.id !== ds.id; });
        persist();
        render({ keepScroll: true });
        toast('Removed from your plan');
        break;
      }

      case 'toggle-habit': {
        const wk = T.isoWeekKey(T.todayISO());
        const w = T.state.habits[wk] || (T.state.habits[wk] = T.emptyHabitWeek());
        w[ds.habit] = !w[ds.habit];
        persist();
        render({ keepScroll: true });
        break;
      }

      case 'set-cosmos-filter':
        T.ui.cosmosFilter = ds.filter;
        render({ keepScroll: true });
        break;

      case 'export-data':
        exportData();
        break;

      case 'import-data': {
        const fi = $('#importFile');
        if (fi) { fi.value = ''; fi.click(); }
        break;
      }

      case 'reset-data': {
        if (window.confirm('Reset everything? This erases your goals, milestones, rule notes, habit ticks, events, reviews and letter on this device. Export a backup first if you are unsure.')) {
          T.state = T.makeDefaultState();
          persist();
          render({ scrollTo: 0 });
          toast('Tracker reset to a clean 2027');
        }
        break;
      }

      case 'print-page':
        window.print();
        break;

      default:
        break;
    }
  });

  // Rows in the mid-month positions table are clickable too.
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const row = ev.target.closest && ev.target.closest('tr[data-action="goto-month"]');
    if (row) { ev.preventDefault(); openMonth(row.getAttribute('data-month'), 15); }
  });

  // ---------------------------------------------------------------------------
  // Input handling (no re-render — keeps the cursor where it is)
  // ---------------------------------------------------------------------------
  document.addEventListener('input', function (ev) {
    const el = ev.target.closest('[data-bind]');
    if (!el) return;
    const bind = el.getAttribute('data-bind');
    const val = el.value;

    switch (bind) {
      case 'rule-note': {
        const key = String(el.dataset.rule);
        const cur = T.state.rules[key] || (T.state.rules[key] = { status: 'idle', note: '' });
        cur.note = val;
        persist();
        break;
      }
      case 'pillar-goal': {
        T.state.pillars[el.dataset.pillar].goal = val;
        persist();
        break;
      }
      case 'ns-label':
        T.state.pillars[el.dataset.pillar].northStar.label = val;
        persist();
        break;
      case 'ns-unit':
        T.state.pillars[el.dataset.pillar].northStar.unit = val;
        persist();
        refreshNorthStar(el.dataset.pillar);
        break;
      case 'ns-start':
      case 'ns-current':
      case 'ns-target': {
        const field = bind.split('-')[1];
        const v = val === '' ? 0 : Number(val);
        if (!isFinite(v)) return;
        T.state.pillars[el.dataset.pillar].northStar[field] = v;
        persist();
        refreshNorthStar(el.dataset.pillar);
        break;
      }
      case 'ms-title': {
        const m = findMilestone(el.dataset.pillar, el.dataset.id);
        if (m) { m.title = val; persist(); }
        break;
      }
      case 'ms-date': {
        const m = findMilestone(el.dataset.pillar, el.dataset.id);
        if (m) { m.date = val || m.date; persist(); }
        break;
      }
      case 'month-intention': {
        const mk = el.dataset.month;
        const cur = T.state.months[mk] || (T.state.months[mk] = { intention: '' });
        cur.intention = val;
        persist();
        break;
      }
      case 'review-score':
        T.state.reviews[el.dataset.quarter].score = val;
        persist();
        break;
      case 'review-wins':
        T.state.reviews[el.dataset.quarter].wins = val;
        persist();
        break;
      case 'review-change':
        T.state.reviews[el.dataset.quarter].change = val;
        persist();
        break;
      case 'review-focus':
        T.state.reviews[el.dataset.quarter].focus = val;
        persist();
        break;
      case 'year-letter': {
        T.state.yearLetter = val;
        persist();
        const c = $('#letterCount');
        if (c) c.textContent = val.length + ' characters';
        break;
      }
      default:
        break;
    }
  });

  function findMilestone(pillarKey, id) {
    const p = T.state.pillars[pillarKey];
    if (!p) return null;
    return p.milestones.find(function (x) { return x.id === id; }) || null;
  }

  // Date input fires 'change' when a date is picked; re-render so ordering updates.
  document.addEventListener('change', function (ev) {
    const el = ev.target.closest('[data-bind="ms-date"]');
    if (el) {
      const m = findMilestone(el.dataset.pillar, el.dataset.id);
      if (m && el.value) { m.date = el.value; persist(); render({ keepScroll: true }); }
      return;
    }
    // Review fields: once editing finishes (blur / tab away), refresh the auto-calculated
    // numbers in place. A full re-render here would destroy the field the user just clicked into.
    const rev = ev.target.closest('[data-bind="review-score"], [data-bind="review-wins"], [data-bind="review-change"], [data-bind="review-focus"]');
    if (rev && T.ui.view === 'review') {
      if (rev.getAttribute('data-bind') === 'review-score') {
        let n = rev.value === '' ? '' : Math.round(Number(rev.value));
        if (n !== '' && !isFinite(n)) n = '';
        if (n !== '') n = Math.max(0, Math.min(10, n));
        if (String(n) !== rev.value) rev.value = String(n);
        T.state.reviews[rev.dataset.quarter].score = String(n);
        persist();
      }
      refreshReviewStats();
    }
  });

  function refreshReviewStats() {
    const done = T.reviewsWritten(T.state);
    const headStrong = $('#view .head-stat strong');
    if (headStrong) headStrong.innerHTML = done + '<small>/4</small>';
    T.QUARTERS.forEach(function (q) {
      const card = $('[data-quarter-card="' + q.id + '"]');
      if (!card) return;
      const stats = T.quarterStats(T.state, q);
      const set = function (k, v) { const el = card.querySelector('[data-qstat="' + k + '"]'); if (el) el.textContent = v; };
      set('ms', stats.msDone + '/' + stats.msTotal);
      set('habits', stats.habitChecks);
      set('ruleDays', stats.ruleDays);
    });
  }

  // ---------------------------------------------------------------------------
  // Forms
  // ---------------------------------------------------------------------------
  document.addEventListener('submit', function (ev) {
    const form = ev.target.closest('form[data-form]');
    if (!form) return;
    ev.preventDefault();
    const kind = form.getAttribute('data-form');
    const fd = new FormData(form);

    if (kind === 'add-ms') {
      const title = String(fd.get('title') || '').trim();
      const date = String(fd.get('date') || '').trim();
      if (!title) { toast('Give the milestone a title first.'); return; }
      const pillarKey = form.getAttribute('data-pillar');
      T.state.pillars[pillarKey].milestones.push({
        id: T.uid('ms'),
        title: title,
        date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '2027-12-31',
        done: false,
      });
      persist();
      render({ keepScroll: true });
      toast('Milestone added');
      const again = $('form[data-form="add-ms"] input[name="title"]');
      if (again) again.focus();
    }

    if (kind === 'add-event') {
      const title = String(fd.get('title') || '').trim();
      const pillar = String(fd.get('pillar') || 'personal');
      const date = form.getAttribute('data-date');
      if (!title) { toast('Give the date a title first.'); return; }
      T.state.events.push({
        id: T.uid('ev'),
        date: date,
        title: title,
        pillar: ['wealth', 'health', 'job', 'personal'].indexOf(pillar) !== -1 ? pillar : 'personal',
      });
      persist();
      render({ keepScroll: true });
      toast('Added to ' + T.fmtDayMonth(date));
    }
  });

  // ---------------------------------------------------------------------------
  // Backup export / import
  // ---------------------------------------------------------------------------
  function exportData() {
    try {
      const payload = {
        app: '27/27 — The 2027 Build Tracker',
        version: 1,
        exportedAt: new Date().toISOString(),
        state: T.state,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '27-27-2027-backup-' + T.todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('Backup downloaded — keep it somewhere safe.');
    } catch (e) {
      toast('Could not export in this browser. Try a different browser.');
    }
  }

  const importFile = $('#importFile');
  if (importFile) {
    importFile.addEventListener('change', function () {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const parsed = JSON.parse(String(reader.result));
          const raw = parsed && parsed.state ? parsed.state : parsed;
          if (!raw || typeof raw !== 'object' || (!raw.pillars && !raw.rules && !raw.habits)) {
            throw new Error('Unrecognised backup file');
          }
          T.state = T.normalizeState(raw);
          persist();
          render({ scrollTo: 0 });
          toast('Backup imported — welcome back.');
        } catch (e) {
          toast('That file could not be read as a 27/27 backup.');
        }
      };
      reader.onerror = function () { toast('Could not read that file.'); };
      reader.readAsText(file);
    });
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  function boot() {
    renderNav();
    const initial = window.location.hash.replace(/^#\/?/, '') || 'command';
    T.ui.view = NAV_IDS.indexOf(initial) === -1 ? 'command' : initial;
    // Make sure a stored filter or pillar is still valid after a backup import.
    render({ scrollTo: 0 });
    stampSaved();
    document.body.classList.add('is-ready');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
