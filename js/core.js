/* 27/27 — core utilities, astronomy helpers and local state. */
(function () {
  'use strict';

  const T = (window.T27 = window.T27 || {});
  const A = window.ASTRO;

  T.YEAR = 2027;
  T.BIRTH_YEAR = 2000;          // born 2000 → turns 27 on 9 Aug 2027
  T.BIRTHDAY = '2027-08-09';
  T.AGE_BEFORE = 26;            // until 8 Aug 2027
  T.AGE_TURNS = 27;             // from 9 Aug 2027
  T.STORAGE_KEY = 'twentyseven-2027-v1';
  T.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  T.MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  T.WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  T.WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  T.PLANET_ORDER = ['me', 've', 'ma', 'ju', 'sa', 'ur', 'ne', 'pl'];
  T.SKY_ORDER = ['su', 'mo', 'me', 've', 'ma', 'ju', 'sa', 'ur', 'ne', 'pl'];
  T.NO_MOON_ORDER = ['su', 'me', 've', 'ma', 'ju', 'sa', 'ur', 'ne', 'pl'];
  T.BODY = {};
  A.meta.bodies.forEach(function (b) { T.BODY[b.key] = b; });
  T.SIGNS = A.meta.signs;

  // ---------------------------------------------------------------------------
  // Dates & formatting (all dates are local calendar dates, never UTC-shifted)
  // ---------------------------------------------------------------------------

  function pad2(n) { return String(n).padStart(2, '0'); }
  T.pad2 = pad2;

  function parseDate(s) {
    const p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  }
  T.parseDate = parseDate;
  T.toISO = function (d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  T.todayISO = function () { return T.toISO(new Date()); };
  T.addDays = function (s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return T.toISO(d); };
  T.diffDays = function (a, b) {
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pa[0], pa[1] - 1, pa[2]) - Date.UTC(pb[0], pb[1] - 1, pb[2])) / 86400000);
  };
  T.fmtDateLong = function (s) {
    const d = parseDate(s);
    return T.WEEKDAYS_LONG[d.getDay()] + ', ' + d.getDate() + ' ' + T.MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  T.fmtDateShort = function (s) {
    const d = parseDate(s);
    return d.getDate() + ' ' + T.MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  };
  T.fmtDayMonth = function (s) {
    const d = parseDate(s);
    return d.getDate() + ' ' + T.MONTHS_SHORT[d.getMonth()];
  };
  T.fmtMonthYear = function (monthKey) {
    const p = monthKey.split('-').map(Number);
    return T.MONTHS[p[1] - 1] + ' ' + p[0];
  };
  T.fmtRange = function (a, b) {
    if (a === b) return T.fmtDayMonth(a);
    if (a.slice(0, 7) === b.slice(0, 7)) {
      return parseInt(a.slice(8), 10) + '–' + parseInt(b.slice(8), 10) + ' ' + T.MONTHS_SHORT[parseInt(a.slice(5, 7), 10) - 1];
    }
    return T.fmtDayMonth(a) + ' – ' + T.fmtDayMonth(b);
  };
  T.dayOfYear = function (date, year) {
    const y = year || parseInt(date.slice(0, 4), 10);
    return T.diffDays(date, y + '-01-01') + 1;
  };
  T.ageOnDate = function (date) { return date < T.BIRTHDAY ? T.AGE_BEFORE : T.AGE_TURNS; };
  T.ruleOfDay = function (date) { return ((T.dayOfYear(date) - 1) % 27 + 27) % 27 + 1; };
  T.clamp = function (n, lo, hi) { return Math.max(lo, Math.min(hi, n)); };

  // ISO week (Monday start), key like 2027-W01.
  T.isoWeekKey = function (date) {
    const d = parseDate(date);
    const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    return utc.getUTCFullYear() + '-W' + pad2(week);
  };
  T.isoWeekRange = function (date) {
    const d = parseDate(date);
    const dow = (d.getDay() + 6) % 7;
    const mon = T.addDays(date, -dow);
    return { start: mon, end: T.addDays(mon, 6), number: parseInt(T.isoWeekKey(date).split('W')[1], 10) };
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  T.esc = esc;
  T.uid = function (prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); };

  T.degLabel = function (deg) {
    let d = ((Number(deg) % 30) + 30) % 30;
    let whole = Math.floor(d);
    let min = Math.round((d - whole) * 60);
    if (min === 60) { whole += 1; min = 0; }
    return whole + '°' + pad2(min) + '′';
  };

  // ---------------------------------------------------------------------------
  // Number / north-star helpers
  // ---------------------------------------------------------------------------

  T.formatNumber = function (n, locale) {
    const num = Number(n);
    if (!isFinite(num)) return '0';
    try {
      return new Intl.NumberFormat(locale || 'en-IN', { maximumFractionDigits: 2 }).format(num);
    } catch (e) {
      return String(num);
    }
  };
  T.prefixFor = function (pillarKey) {
    return pillarKey === 'wealth' ? String((T.state && T.state.pillars[pillarKey].northStar.unit) || '') : '';
  };
  T.suffixFor = function (pillarKey) {
    return pillarKey === 'wealth' ? '' : String((T.state && T.state.pillars[pillarKey].northStar.unit) || '');
  };
  T.nsValueLabel = function (pillarKey, value) {
    const prefix = T.prefixFor(pillarKey);
    const suffix = T.suffixFor(pillarKey);
    const locale = prefix.indexOf('₹') !== -1 ? 'en-IN' : 'en-US';
    return (prefix ? prefix + ' ' : '') + T.formatNumber(value, locale) + (suffix ? ' ' + suffix : '');
  };
  T.northStarPct = function (ns) {
    const start = Number(ns.start) || 0, cur = Number(ns.current) || 0, target = Number(ns.target) || 0;
    if (target === start) return cur >= target ? 100 : 0;
    const raw = ((cur - start) / (target - start)) * 100;
    return Math.round(T.clamp(raw, 0, 100));
  };
  T.milestonePct = function (pillar) {
    if (!pillar.milestones.length) return 0;
    return Math.round((pillar.milestones.filter(function (m) { return m.done; }).length / pillar.milestones.length) * 100);
  };
  T.pillarNextMilestone = function (pillar) {
    const open = pillar.milestones.filter(function (m) { return !m.done; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    return open[0] || null;
  };
  T.pillarById = function (id) { return T.state.pillars[id]; };
  T.sortedMilestones = function (pillar) {
    return pillar.milestones.slice().sort(function (a, b) { return a.date.localeCompare(b.date) || a.title.localeCompare(b.title); });
  };

  T.emptyHabitWeek = function () {
    const o = {};
    T.HABITS.forEach(function (h) { o[h.id] = false; });
    return o;
  };

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  T.makeDefaultState = function () {
    const rules = {};
    T.RULES.forEach(function (r) { rules[String(r.n)] = { status: 'idle', note: '' }; });
    const reviews = {};
    T.QUARTERS.forEach(function (q) { reviews[q.id] = { wins: '', change: '', focus: '', score: '' }; });
    return {
      version: 1,
      pillars: JSON.parse(JSON.stringify(T.DEFAULT_PILLARS)),
      rules: rules,
      ruleDays: {},
      habits: {},
      events: [],
      months: {},
      reviews: reviews,
      yearLetter: '',
    };
  };

  function isPlainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function mergeDeep(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
    if (isPlainObject(base)) {
      const out = Object.assign({}, base);
      if (isPlainObject(extra)) {
        Object.keys(extra).forEach(function (k) {
          out[k] = Object.prototype.hasOwnProperty.call(base, k) ? mergeDeep(base[k], extra[k]) : extra[k];
        });
      }
      return out;
    }
    return extra === undefined || extra === null ? base : extra;
  }

  T.normalizeState = function (raw) {
    const base = T.makeDefaultState();
    const s = mergeDeep(base, isPlainObject(raw) ? raw : {});
    // Defensive normalisation for imported or older backups.
    T.PILLAR_ORDER.forEach(function (k) {
      const p = s.pillars[k] || (s.pillars[k] = JSON.parse(JSON.stringify(T.DEFAULT_PILLARS[k])));
      p.northStar = p.northStar || {};
      ['start', 'current', 'target'].forEach(function (f) { const n = Number(p.northStar[f]); p.northStar[f] = isFinite(n) ? n : 0; });
      p.northStar.label = String(p.northStar.label || '');
      p.northStar.unit = String(p.northStar.unit || '');
      p.goal = String(p.goal || '');
      if (!Array.isArray(p.milestones)) p.milestones = [];
      p.milestones = p.milestones.filter(isPlainObject).map(function (m) {
        return { id: String(m.id || T.uid('ms')), title: String(m.title || 'Untitled milestone'), date: String(m.date || '2027-12-31'), done: !!m.done };
      });
    });
    T.RULES.forEach(function (r) {
      const cur = s.rules[String(r.n)];
      if (!isPlainObject(cur)) s.rules[String(r.n)] = { status: 'idle', note: '' };
      else {
        cur.status = ['idle', 'working', 'living'].indexOf(cur.status) !== -1 ? cur.status : 'idle';
        cur.note = String(cur.note || '');
      }
    });
    if (!isPlainObject(s.ruleDays)) s.ruleDays = {};
    if (!isPlainObject(s.habits)) s.habits = {};
    if (!isPlainObject(s.months)) s.months = {};
    if (!isPlainObject(s.reviews)) s.reviews = {};
    T.QUARTERS.forEach(function (q) {
      if (!isPlainObject(s.reviews[q.id])) s.reviews[q.id] = { wins: '', change: '', focus: '', score: '' };
      s.reviews[q.id].score = s.reviews[q.id].score == null ? '' : String(s.reviews[q.id].score);
    });
    s.events = (Array.isArray(s.events) ? s.events : []).filter(isPlainObject).map(function (e) {
      return {
        id: String(e.id || T.uid('ev')),
        date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : '2027-01-01',
        title: String(e.title || 'Untitled'),
        pillar: ['wealth', 'health', 'job', 'personal'].indexOf(e.pillar) !== -1 ? e.pillar : 'personal',
      };
    });
    s.yearLetter = String(s.yearLetter || '');
    return s;
  };

  T.loadState = function () {
    try {
      const raw = window.localStorage.getItem(T.STORAGE_KEY);
      if (!raw) return T.normalizeState(null);
      return T.normalizeState(JSON.parse(raw));
    } catch (e) {
      return T.normalizeState(null);
    }
  };

  T.saveState = function () {
    try {
      window.localStorage.setItem(T.STORAGE_KEY, JSON.stringify(T.state));
      return true;
    } catch (e) {
      return false;
    }
  };

  // ---------------------------------------------------------------------------
  // Astronomy helpers
  // ---------------------------------------------------------------------------

  const DAY_MAP = new Map(A.daily.days.map(function (d) { return [d.date, d]; }));
  T.dailyStart = A.daily.start;
  T.dailyEnd = A.daily.end;
  T.getDay = function (date) { return DAY_MAP.get(date) || null; };
  T.rxWindows = A.retrogrades;
  T.mercuryWindows = A.retrogrades.filter(function (w) { return w.planet === 'me'; });
  T.venusWindows = A.retrogrades.filter(function (w) { return w.planet === 've'; });

  T.activeRx = function (date) {
    return T.rxWindows.filter(function (w) { return date >= w.start && date <= w.end; }).map(function (w) {
      return Object.assign({}, w, {
        dayNo: T.diffDays(date, w.start) + 1,
        totalDays: T.diffDays(w.end, w.start) + 1,
        daysLeft: T.diffDays(w.end, date),
      });
    });
  };

  T.mercuryShadowOn = function (date) {
    for (let i = 0; i < T.mercuryWindows.length; i++) {
      const w = T.mercuryWindows[i];
      if (w.shadowStartDate && date >= w.shadowStartDate && date <= w.shadowEndDate) {
        return Object.assign({}, w, { phase: date < w.start ? 'pre' : (date > w.end ? 'post' : 'rx') });
      }
    }
    return null;
  };

  T.TONE = {
    clear: { label: 'Clear window' },
    checks: { label: 'Proceed with checks' },
    review: { label: 'Review & buffer' },
  };

  T.toneForDay = function (date) {
    const active = T.activeRx(date);
    const mercuryRxWindow = active.find(function (w) { return w.planet === 'me'; }) || null;
    const marsRxWindow = active.find(function (w) { return w.planet === 'ma'; }) || null;
    const venusRxWindow = active.find(function (w) { return w.planet === 've'; }) || null;
    const shadowRaw = T.mercuryShadowOn(date);
    const shadow = shadowRaw && !mercuryRxWindow ? shadowRaw : null;

    const nearStations = A.stations.filter(function (s) { return Math.abs(T.diffDays(s.date, date)) <= 2; }).map(function (s) {
      return Object.assign({}, s, { deltaDays: T.diffDays(s.date, date) });
    });
    const keyPlanets = ['me', 've', 'ma', 'ju', 'sa'];
    const nearKeyStations = nearStations.filter(function (s) { return keyPlanets.indexOf(s.planet) !== -1; });
    const nearOuterStations = nearStations.filter(function (s) { return keyPlanets.indexOf(s.planet) === -1; });
    const nearEclipse = A.eclipses.find(function (e) { return Math.abs(T.diffDays(e.date, date)) <= 3; }) || null;

    let tone = 'clear';
    if (mercuryRxWindow || nearKeyStations.length || nearEclipse) tone = 'review';
    else if (shadow || marsRxWindow || venusRxWindow || nearOuterStations.length) tone = 'checks';

    const reasons = [];
    if (mercuryRxWindow) reasons.push('Mercury is retrograde');
    if (nearEclipse) reasons.push(nearEclipse.kind + ' within 3 days (' + T.fmtDateShort(nearEclipse.date) + ')');
    nearKeyStations.forEach(function (s) {
      reasons.push(s.name + ' ' + (s.station === 'retro' ? 'stations retrograde' : 'turns direct') + ' ' + (s.date === date ? 'today' : 'on ' + T.fmtDateShort(s.date)));
    });
    if (tone === 'checks') {
      if (shadow) reasons.push('Mercury is in its ' + (shadow.phase === 'pre' ? 'pre-retrograde' : 'post-retrograde') + ' shadow');
      if (marsRxWindow) reasons.push('Mars is retrograde');
      if (venusRxWindow) reasons.push('Venus is retrograde');
      nearOuterStations.forEach(function (s) {
        reasons.push(s.name + ' ' + (s.station === 'retro' ? 'stations retrograde' : 'turns direct') + ' ' + (s.date === date ? 'today' : 'on ' + T.fmtDateShort(s.date)));
      });
    }

    let description;
    if (tone === 'review') {
      description = reasons.join(' · ') + '. Favour review, backups and reversible moves; breathe before the irreversible.';
    } else if (tone === 'checks') {
      description = reasons.join(' · ') + '. Double-check the details and keep buffers; there is no need to slow the whole day.';
    } else {
      description = 'No personal-planet retrogrades, stations or eclipse noise in the window. Good for launches, interviews, signing and negotiations — with normal checks.';
    }

    return {
      tone: tone,
      label: T.TONE[tone].label,
      description: description,
      reasons: reasons,
      activeRx: active,
      mercuryRxWindow: mercuryRxWindow,
      marsRxWindow: marsRxWindow,
      venusRxWindow: venusRxWindow,
      shadow: shadow,
      nearStations: nearStations,
      nearKeyStations: nearKeyStations,
      nearOuterStations: nearOuterStations,
      nearEclipse: nearEclipse,
    };
  };

  T.guidanceForDay = function (date) {
    const ti = T.toneForDay(date);
    const good = [], care = [];
    function push(arr, txt) { if (txt && arr.indexOf(txt) === -1 && arr.length < 3) arr.push(txt); }
    function addPlanet(key) {
      const g = T.RX_GUIDE[key];
      if (g) { push(good, g.good); push(care, g.care); }
    }

    if (ti.mercuryRxWindow) addPlanet('me');
    else if (ti.shadow) {
      push(good, 'Planning, double-checking and preparing sign-offs');
      push(care, 'Rushing big signings or launches');
    }
    if (ti.nearEclipse) {
      push(good, 'Rest, journal, finish loose ends and protect your energy');
      push(care, 'Launches, ultimatums or big decisions three days either side');
    }

    const sortedStations = ti.nearStations.slice().sort(function (a, b) { return Math.abs(a.deltaDays) - Math.abs(b.deltaDays); });
    sortedStations.forEach(function (s) {
      const g = T.RX_GUIDE[s.planet];
      if (!g) return;
      const label = s.name + ' ' + (s.station === 'retro' ? 'retrograde station' : 'direct station') + ' (' + T.fmtDayMonth(s.date) + '): ';
      push(good, label + g.good);
      push(care, label + g.care);
    });

    if (ti.venusRxWindow) addPlanet('ve');
    if (ti.marsRxWindow) addPlanet('ma');

    const slow = ti.activeRx.filter(function (w) { return ['sa', 'ju', 'ur', 'ne', 'pl'].indexOf(w.planet) !== -1; });
    if (good.length < 2 && slow.length) {
      const w = slow.find(function (x) { return x.planet === 'sa'; }) || slow.find(function (x) { return x.planet === 'ju'; }) || slow[0];
      const g = T.RX_GUIDE[w.planet];
      if (g) { push(good, w.name + ' Rx background: ' + g.good); push(care, w.name + ' Rx background: ' + g.care); }
    }

    if (T.voidsOnDate(date).length) {
      push(good, 'Routine admin, errands and loose ends');
      push(care, 'Signing or launching on a void Moon if it can wait');
    }

    if (ti.tone === 'clear' && !good.length) {
      push(good, 'Making the ask, sending the application, signing the deal — with normal diligence');
      push(care, 'Skipping the basics: backups, numbers, sleep');
    }
    if (!good.length) push(good, 'Steady, unglamorous progress');
    if (!care.length) push(care, 'Overconfidence or skipping your checks');
    return { good: good, care: care };
  };

  T.voidsOnDate = function (date) {
    return A.voids.filter(function (v) { return v.startDate <= date && date <= v.endDate; });
  };

  T.voidDisplay = function (v, date) {
    const enters = 'Moon enters ' + v.nextSignName;
    if (v.startDate === date && v.endDate === date) {
      return v.startTime + '–' + v.endTime + ' IST · in ' + v.signName + '; ' + enters + ' at ' + v.endTime;
    }
    if (v.startDate === date) {
      return 'from ' + v.startTime + ' IST · in ' + v.signName + ' until ' + T.fmtDateShort(v.endDate) + ' ' + v.endTime + ' (' + enters + ')';
    }
    if (v.endDate === date) {
      return 'until ' + v.endTime + ' IST · since ' + T.fmtDateShort(v.startDate) + ' ' + v.startTime + ' · in ' + v.signName + '; ' + enters + ' today';
    }
    return 'all day · in ' + v.signName + ' until ' + T.fmtDateShort(v.endDate) + ' ' + v.endTime + ' (' + enters + ')';
  };

  T.datesOfMonth = function (monthKey) {
    const p = monthKey.split('-').map(Number);
    const total = new Date(p[0], p[1], 0).getDate();
    const out = [];
    for (let d = 1; d <= total; d++) out.push(monthKey + '-' + pad2(d));
    return out;
  };

  T.monthGrid = function (monthKey) {
    const p = monthKey.split('-').map(Number);
    const first = new Date(p[0], p[1] - 1, 1, 12);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const dates = T.datesOfMonth(monthKey);
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    dates.forEach(function (d) { cells.push(d); });
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  };

  T.shiftMonth = function (monthKey, delta) {
    const p = monthKey.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + delta, 1, 12);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  };

  // Days when Mercury is direct and out of shadow, no eclipse within 3 days and
  // no station (any planet) within 2 days. Used for high-stakes, irreversible moves.
  T.isPrimeDay = function (date) {
    if (T.activeRx(date).some(function (w) { return w.planet === 'me'; })) return false;
    if (T.mercuryShadowOn(date)) return false;
    if (A.eclipses.some(function (e) { return Math.abs(T.diffDays(e.date, date)) <= 3; })) return false;
    if (A.stations.some(function (s) { return Math.abs(T.diffDays(s.date, date)) <= 2; })) return false;
    return true;
  };

  T.primeWindowsForMonth = function (monthKey) {
    const runs = [];
    let cur = null;
    T.datesOfMonth(monthKey).forEach(function (d) {
      if (T.isPrimeDay(d)) {
        if (!cur) cur = { start: d, end: d };
        else cur.end = d;
      } else if (cur) { runs.push(cur); cur = null; }
    });
    if (cur) runs.push(cur);
    return runs.filter(function (r) { return T.diffDays(r.end, r.start) >= 1; });
  };

  T.phaseForDate = function (date) {
    return T.PHASES.find(function (p) { return date >= p.start && date <= p.end; }) || T.PHASES[0];
  };

  // ---------------------------------------------------------------------------
  // Upcoming events + full log
  // ---------------------------------------------------------------------------

  let astroEventsCache = null;
  T.astroEvents = function () {
    if (astroEventsCache) return astroEventsCache;
    const ev = [];
    A.stations.forEach(function (s) {
      ev.push({ date: s.date, time: s.time, title: s.label, kind: 'station', cat: 'stations', planet: s.planet, glyph: s.glyph, sub: s.signName + ' ' + s.degLabel + ' · ' + s.time + ' IST' });
    });
    A.eclipses.forEach(function (e) {
      ev.push({ date: e.date, time: e.time, title: e.kind, kind: 'eclipse', cat: 'eclipses', planet: e.type === 'solar' ? 'su' : 'mo', glyph: e.glyph, sub: 'in ' + e.signName + ' ' + e.degLabel + ' · ' + e.time + ' IST' });
    });
    A.lunations.forEach(function (l) {
      ev.push({ date: l.date, time: l.time, title: l.label, kind: 'lunation', cat: 'lunations', planet: l.type === 'new' ? 'su' : 'mo', glyph: l.type === 'new' ? '●' : '○', sub: l.degLabel + ' · ' + l.time + ' IST' });
    });
    A.ingresses.forEach(function (i) {
      ev.push({ date: i.date, time: i.time, title: i.label, kind: 'ingress', cat: 'ingresses', planet: i.planet, glyph: i.glyph, sub: i.signName + ' ' + i.degLabel + (i.retro ? ' ℞' : '') + ' · ' + i.time + ' IST' });
    });
    T.mercuryWindows.forEach(function (w) {
      if (w.shadowStartDate) ev.push({ date: w.shadowStartDate, time: w.shadowStartTime, title: 'Mercury enters retrograde shadow', kind: 'shadow', cat: 'mercury', planet: 'me', glyph: '☿', sub: 'prep for ' + T.fmtDateShort(w.start) + ' Rx · ' + w.shadowStartTime + ' IST' });
      if (w.shadowEndDate) ev.push({ date: w.shadowEndDate, time: w.shadowEndTime, title: 'Mercury leaves retrograde shadow', kind: 'shadow', cat: 'mercury', planet: 'me', glyph: '☿', sub: 'clear after ' + T.fmtDateShort(w.end) + ' direct · ' + w.shadowEndTime + ' IST' });
    });
    ev.push({ date: T.BIRTHDAY, time: '', title: 'Birthday reset — you turn 27', kind: 'birthday', cat: 'personal', planet: 'su', glyph: '☉', sub: 'First Quarter Moon · Saturn stations Rx 23:36 IST' });
    ev.sort(function (a, b) { return (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')); });
    astroEventsCache = ev;
    return ev;
  };

  T.upcomingEvents = function (from, state, limit) {
    const out = [];
    T.astroEvents().forEach(function (e) {
      if (e.date < from) return;
      if (e.kind === 'lunation' && A.eclipses.some(function (x) { return x.date === e.date; })) return;
      const keep = e.kind === 'station' || e.kind === 'eclipse' || e.kind === 'lunation' || e.kind === 'shadow' || e.kind === 'birthday' ||
        (e.kind === 'ingress' && (e.planet === 'su' || ['ju', 'sa', 'ur', 'ne', 'pl'].indexOf(e.planet) !== -1));
      if (keep) out.push(Object.assign({ source: 'astro' }, e));
    });
    if (from <= '2027-01-01') {
      out.push({ date: '2027-01-01', time: '', title: '2027 begins — happy new year', kind: 'year', cat: 'personal', glyph: '✦', sub: 'Day 1 of 365 · the build starts', source: 'astro' });
    }
    state.events.forEach(function (e) {
      if (e.date >= from) {
        out.push({ date: e.date, time: '', title: e.title, kind: 'user', cat: 'personal', planet: e.pillar, glyph: '◆', sub: 'Your plan · ' + (e.pillar === 'personal' ? 'Personal' : T.PILLAR_META[e.pillar].short), source: 'user' });
      }
    });
    out.sort(function (a, b) { return (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')); });
    return out.slice(0, limit || 6);
  };

  T.kindLabel = function (e) {
    if (e.source === 'user') return 'Yours';
    return ({ station: 'Station', eclipse: 'Eclipse', lunation: 'Moon', ingress: 'Ingress', shadow: 'Mercury', birthday: 'Birthday', year: 'New Year' })[e.kind] || 'Sky';
  };

  T.KIND_ICON = {
    station: '℞', eclipse: '◉', lunation: '☽', ingress: '↗', shadow: '☿', birthday: '☉', year: '✦', user: '◆',
  };

  // ---------------------------------------------------------------------------
  // Review + habit summaries
  // ---------------------------------------------------------------------------

  T.currentWeek = function (date) { return T.isoWeekKey(date || T.todayISO()); };

  T.habitScore = function (state, weekKey) {
    const w = state.habits[weekKey] || {};
    return T.HABITS.reduce(function (n, h) { return n + (w[h.id] ? 1 : 0); }, 0);
  };

  T.totalHabitChecks = function (state) {
    return Object.keys(state.habits).reduce(function (n, k) { return n + T.habitScore(state, k); }, 0);
  };

  T.ruleDayCount = function (state, start, end) {
    return Object.keys(state.ruleDays).filter(function (d) { return state.ruleDays[d] && (!start || d >= start) && (!end || d <= end); }).length;
  };

  T.ruleStatusCounts = function (state) {
    const counts = { idle: 0, working: 0, living: 0 };
    T.RULES.forEach(function (r) { const st = (state.rules[String(r.n)] || {}).status || 'idle'; counts[st] = (counts[st] || 0) + 1; });
    return counts;
  };

  T.reviewsWritten = function (state) {
    return T.QUARTERS.filter(function (q) {
      const r = state.reviews[q.id] || {};
      return (r.wins || '').trim() || (r.change || '').trim() || (r.focus || '').trim() || r.score;
    }).length;
  };

  T.quarterStats = function (state, q) {
    let msTotal = 0, msDone = 0;
    T.PILLAR_ORDER.forEach(function (k) {
      state.pillars[k].milestones.forEach(function (m) {
        if (m.date >= q.start && m.date <= q.end) { msTotal++; if (m.done) msDone++; }
      });
    });
    let habitChecks = 0;
    const weeks = {};
    T.datesOfMonth(q.start.slice(0, 7)); // noop, keeps helper warm
    let d = q.start;
    while (d <= q.end) {
      const r = T.isoWeekRange(d);
      if (r.start >= q.start && r.start <= q.end) weeks[T.isoWeekKey(d)] = true;
      d = T.addDays(d, 1);
    }
    Object.keys(weeks).forEach(function (w) { habitChecks += T.habitScore(state, w); });
    return { msTotal: msTotal, msDone: msDone, ruleDays: T.ruleDayCount(state, q.start, q.end), habitChecks: habitChecks };
  };

  // ---------------------------------------------------------------------------
  // Misc
  // ---------------------------------------------------------------------------

  T.heroStatus = function (today) {
    const start = '2027-01-01', end = '2027-12-31';
    const toBday = T.diffDays(T.BIRTHDAY, today);
    if (today < start) {
      const d = T.diffDays(start, today);
      return {
        mode: 'pre',
        kicker: 'PRE-FLIGHT · ' + d + ' DAY' + (d === 1 ? '' : 'S') + ' TO 2027',
        big: String(d), bigLabel: 'days until 2027', ringPct: 0, pill: '0% of 2027',
        birthdayNote: 'in ' + toBday + ' days · you turn 27',
        ageLine: '26 now → 27 on 9 Aug 2027',
      };
    }
    if (today <= end) {
      const day = T.dayOfYear(today);
      const pct = Math.round((day / 365) * 100);
      return {
        mode: 'during',
        kicker: 'DAY ' + day + ' OF 365 · ' + pct + '% OF 2027',
        big: String(day), bigLabel: 'day of 2027', ringPct: pct, pill: pct + '% elapsed',
        birthdayNote: toBday > 0 ? 'in ' + toBday + ' days · you turn 27' : (toBday === 0 ? 'today · you turn 27' : 'passed · you are 27'),
        ageLine: toBday > 0 ? '26 now → 27 on 9 Aug 2027' : '27 since 9 Aug 2027',
      };
    }
    return {
      mode: 'after',
      kicker: 'DEBRIEF · 2027 IS IN THE BOOKS',
      big: '365', bigLabel: 'days lived', ringPct: 100, pill: '100% elapsed',
      birthdayNote: 'You turned 27 on 9 Aug 2027',
      ageLine: 'Next chapter: 2028',
    };
  };

  T.birthdayCountdown = function (today) {
    const target = today <= T.BIRTHDAY ? T.BIRTHDAY : '2028-08-09';
    return { days: T.diffDays(target, today), target: target, isBirthday: today === T.BIRTHDAY };
  };
})();
