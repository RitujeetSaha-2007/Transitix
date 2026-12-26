(function () {
  'use strict';

  const DEMO = window.DEMO_DATA || { corridors: {}, supportedPairs: {}, weather: null };
  const IS_FILE = window.location.protocol === 'file:';
  const API_ORIGIN = IS_FILE ? 'http://localhost:3000' : '';
  const API_ENDPOINT = `${API_ORIGIN}/journeys/demo-journey`;
  const MIN_LOADING_MS = 700;
  const REQUEST_TIMEOUT_MS = 1600;
  const REPORTS_ENDPOINT = `${API_ORIGIN}/api/reports`;
  const REPORT_LOOKUP_ENDPOINT = `${API_ORIGIN}/api/reports/lookup`;
  const REPORT_TIMEOUT_MS = 4000;
  const MY_REPORTS_KEY = 'transitx-pathpilot-my-report-ids-v1';

  const state = {
    loading: false,
    requestToken: 0,
    lastRequest: null,
    lastData: null,
    activeCorridor: 'howrah-park-street',
    activeComparison: 'combined',
    reportJustSubmitted: false,
    reportBusy: false,
    pendingReports: [],
    pendingCheckNote: '',
    pendingNoteCorridor: null,
    pendingLookupToken: 0,
    lastAutoCheckAt: 0
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    dashboard: $('dashboard'),
    journeyForm: $('journeyForm'),
    startSelect: $('startSelect'),
    destSelect: $('destSelect'),
    swapBtn: $('swapBtn'),
    planBtn: $('planBtn'),
    planBtnLabel: $('planBtnLabel'),
    corridorChips: $('corridorChips'),
    loadingState: $('loadingState'),
    errorState: $('errorState'),
    errorTitle: $('errorTitle'),
    errorMessage: $('errorMessage'),
    retryBtn: $('retryBtn'),
    demoResetBtn: $('demoResetBtn'),
    errorPreview: $('errorPreview'),
    summaryCard: $('summaryCard'),
    summaryRouteLabel: $('summaryRouteLabel'),
    summaryRoute: $('summaryRoute'),
    summaryRating: $('summaryRating'),
    summaryCategory: $('summaryCategory'),
    totalMinutes: $('totalMinutes'),
    totalCost: $('totalCost'),
    summaryDescription: $('summaryDescription'),
    summaryLegs: $('summaryLegs'),
    summaryFootnote: $('summaryFootnote'),
    alertsSection: $('alertsSection'),
    alertsCount: $('alertsCount'),
    alertsList: $('alertsList'),
    pendingReports: $('pendingReports'),
    reportBtn: $('reportBtn'),
    reportDialog: $('reportDialog'),
    reportForm: $('reportForm'),
    reportCloseBtn: $('reportCloseBtn'),
    reportCancelBtn: $('reportCancelBtn'),
    reportLocation: $('reportLocation'),
    reportDetails: $('reportDetails'),
    reportError: $('reportError'),
    reportSubmitBtn: $('reportSubmitBtn'),
    reportSubmitLabel: $('reportSubmitLabel'),
    optionsCard: $('optionsCard'),
    optionsList: $('optionsList'),
    weatherCard: $('weatherCard'),
    weatherTitle: $('weatherTitle'),
    weatherCondition: $('weatherCondition'),
    weatherTemp: $('weatherTemp'),
    weatherFeels: $('weatherFeels'),
    weatherHumidity: $('weatherHumidity'),
    weatherNote: $('weatherNote'),
    weatherSample: $('weatherSample'),
    comparisonCard: $('comparisonCard'),
    comparisonGrid: $('comparisonGrid'),
    modeInsight: $('modeInsight'),
    explorerCard: $('explorerCard'),
    mapTab: $('mapTab'),
    detailsTab: $('detailsTab'),
    mapPanel: $('mapPanel'),
    detailsPanel: $('detailsPanel'),
    mapTitle: $('mapTitle'),
    mapSubtitle: $('mapSubtitle'),
    mapRating: $('mapRating'),
    mapCategory: $('mapCategory'),
    mapFrame: document.querySelector('.map-frame'),
    mapRoute: $('mapRoute'),
    mapStops: $('mapStops'),
    journeyTimeline: $('journeyTimeline'),
    statusAnnouncer: $('statusAnnouncer')
  };

  /* ---------- Icons ---------- */

  const ICONS = {
    walk: '<circle cx="13" cy="4" r="1.8"/><path d="m9.5 21 2.3-6-2.6-1.8 1.8-4.7 3.3 1.8 2 3.2"/><path d="m13.5 15 2.5 6"/>',
    metro: '<rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 11h14"/><path d="m8 21 2-4"/><path d="m16 21-2-4"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>',
    train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12"/><path d="M9 17v2"/><path d="M15 17v2"/><path d="M9 14h.01"/><path d="M15 14h.01"/>',
    bus: '<rect x="3" y="5" width="18" height="11" rx="3"/><path d="M3 11h18"/><path d="M7 16v2"/><path d="M17 16v2"/><circle cx="7" cy="14" r="1"/><circle cx="17" cy="14" r="1"/>',
    auto: '<path d="M4 15V9h9l4 3h3v3"/><path d="M4 15h16"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M8 9V6h5v3"/>',
    toto: '<path d="M4 15V8h10l4 4h2v3"/><path d="M4 15h16"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M11 4l-2 4h3l-2 4"/>',
    rickshaw: '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M6 17l4-6h5l3 6"/><path d="M10 11l-1-4h4"/><path d="M15 11V7h3"/>',
    ferry: '<path d="M3 15h18l-2 5H5l-2-5Z"/><path d="M6 15V9h9l3 6"/><path d="M12 9V5"/>',
    car: '<path d="M5 16V9l2-4h10l2 4v7"/><path d="M3 16h18"/><path d="M5 11h14"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
    bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="m6 17 4-7 3 7H6Z"/><path d="M10 10h4l3 7"/><path d="M14 6h3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    waves: '<path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    road: '<path d="M4 21 8 3"/><path d="M20 21 16 3"/><path d="M12 5v2"/><path d="M12 11v2"/><path d="M12 17v2"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 2.4 17.1A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
    pin: '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-4"/><path d="M4 5v4h4"/><path d="M4 13a8 8 0 0 0 14.9 4"/><path d="M20 19v-4h-4"/>'
  };

  const MODE_LOOKUP = {
    walk: 'walk',
    walking: 'walk',
    metro: 'metro',
    subway: 'metro',
    train: 'train',
    suburban: 'train',
    rail: 'train',
    bus: 'bus',
    auto: 'auto',
    'shared-auto': 'auto',
    shared: 'auto',
    'e-rickshaw': 'toto',
    erickshaw: 'toto',
    toto: 'toto',
    rickshaw: 'rickshaw',
    'cycle-rickshaw': 'rickshaw',
    ferry: 'ferry',
    boat: 'ferry',
    car: 'car',
    cab: 'car',
    bike: 'bike',
    cycle: 'bike',
    layers: 'layers',
    combined: 'layers'
  };

  function icon(name, size = 16) {
    const body = ICONS[name] || ICONS.info;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function starIcon(size = 12) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9L12 2.6Z"/></svg>`;
  }

  function modeIconName(mode) {
    const key = String(mode || '').toLowerCase().trim();
    if (MODE_LOOKUP[key]) return MODE_LOOKUP[key];
    if (ICONS[key]) return key;
    return 'bus';
  }

  function alertIconName(type) {
    const key = String(type || '').toLowerCase();
    if (key.includes('water') || key.includes('flood')) return 'waves';
    if (key.includes('pothole')) return 'road';
    if (key.includes('traffic') || key.includes('congestion') || key.includes('jam')) return 'car';
    if (key.includes('diversion') || key.includes('roadwork') || key.includes('construction')) return 'road';
    return 'alert';
  }

  function tagIcon(tag) {
    const text = String(tag || '').toLowerCase();
    if (text.includes('scenic')) return icon('waves', 10);
    if (text.includes('change')) return icon('swap', 10);
    return icon('check', 10);
  }

  /* ---------- Small utilities ---------- */

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        case "'": return '&#39;';
        default: return ch;
      }
    });
  }

  function num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function formatRupees(amount) {
    return `₹${Math.max(0, Math.round(num(amount, 0)))}`;
  }

  function formatRating(rating) {
    const n = Number(rating);
    return Number.isFinite(n) ? n.toFixed(1) : '-';
  }

  function capitalize(value) {
    const text = String(value || '').trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function announce(message) {
    if (!els.statusAnnouncer) return;
    els.statusAnnouncer.textContent = '';
    window.setTimeout(() => {
      els.statusAnnouncer.textContent = message;
    }, 30);
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function revealCard(card) {
    if (!card || !window.matchMedia || !window.matchMedia('(max-width: 1000px)').matches) return;
    card.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'center'
    });
  }

  /* ---------- Data helpers ---------- */

  function findCorridorId(from, to) {
    const pair = `${from}|${to}`;
    if (!DEMO.supportedPairs) return null;
    const found = Object.keys(DEMO.supportedPairs).find((key) => key === pair);
    return found ? DEMO.supportedPairs[found] : null;
  }

  function resolveCorridorId(value) {
    if (!value) return null;
    if (DEMO.corridors && Object.prototype.hasOwnProperty.call(DEMO.corridors, value)) return value;
    const alias = DEMO.corridorAliases && DEMO.corridorAliases[value];
    if (alias && DEMO.corridors && Object.prototype.hasOwnProperty.call(DEMO.corridors, alias)) return alias;
    return null;
  }

  function buildFallbackResponse(from, to, corridorParam) {
    let corridorId = 'howrah-park-street';
    const pair = from && to ? `${from}|${to}` : '';

    if (corridorParam) {
      corridorId = resolveCorridorId(corridorParam);
      if (!corridorId) {
        const error = new Error('That demo corridor was not found. Choose one of the 30 prepared journeys across the six locations.');
        error.code = 'JOURNEY_NOT_FOUND';
        throw error;
      }
    }

    if (pair) {
      corridorId = DEMO.supportedPairs ? DEMO.supportedPairs[pair] : null;
      if (!corridorId) {
        const samePlace = from === to;
        const bothKnown = Boolean(DEMO.places && DEMO.places[from] && DEMO.places[to]);
        const error = new Error(
          samePlace
            ? 'Your start and destination are the same. Pick two different places to plan a journey.'
            : bothKnown
              ? 'No demo journey is prepared for this pair yet. Pick one of the quick corridors or reset to the demo journey.'
              : 'Unknown location. Choose a start and destination from Howrah, Sealdah, Esplanade, Park Street, Salt Lake Sector V, or Airport.'
        );
        error.code = samePlace ? 'SAME_PLACE' : 'JOURNEY_NOT_FOUND';
        throw error;
      }
    }

    const corridor = DEMO.corridors ? DEMO.corridors[corridorId] : null;
    if (!corridor) {
      const error = new Error('The demo journey is not available right now. Please try again.');
      error.code = 'JOURNEY_NOT_FOUND';
      throw error;
    }

    return {
      sampleData: true,
      generatedAt: new Date().toISOString(),
      corridorId,
      journey: corridor.summary,
      alternatives: corridor.alternatives,
      comparison: corridor.comparison,
      alerts: corridor.alerts,
      weather: DEMO.weather,
      map: corridor.map
    };
  }

  async function requestJourney(from, to, forceError) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (forceError) params.set('fail', '1');

      const response = await fetch(`${API_ENDPOINT}?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });

      if (!response.ok) {
        let message = `The journey service returned an error (${response.status}). Please try again.`;
        try {
          const payload = await response.json();
          if (payload && payload.error && payload.error.message) {
            message = payload.error.message;
          }
        } catch (parseError) {
          // Keep the status-based message.
        }
        const apiError = new Error(message);
        apiError.code = 'API_ERROR';
        throw apiError;
      }

      return await response.json();
    } catch (error) {
      if (error && error.code === 'API_ERROR') {
        throw error;
      }

      if (forceError) {
        const simulated = new Error('The demo journey service is temporarily unavailable. Please try again.');
        simulated.code = 'SIMULATED_ERROR';
        throw simulated;
      }

      // When opened directly from disk, or when the local API server is offline,
      // use the prepared response with the exact same shape as GET /journeys/demo-journey.
      return buildFallbackResponse(from, to);
    } finally {
      window.clearTimeout(timer);
    }
  }

  /* ---------- State handling ---------- */

  function setDashboardState(nextState) {
    els.dashboard.dataset.state = nextState;
    els.dashboard.setAttribute('aria-busy', nextState === 'loading' ? 'true' : 'false');

    const showResults = nextState === 'success';
    document.querySelectorAll('.result-dependent').forEach((node) => {
      node.classList.toggle('hidden', !showResults);
    });

    els.loadingState.classList.toggle('hidden', nextState !== 'loading');
    els.errorState.classList.toggle('hidden', nextState !== 'error');
  }

  function setPlannerBusy(busy) {
    const controls = [
      els.startSelect,
      els.destSelect,
      els.swapBtn,
      els.planBtn,
      ...els.corridorChips.querySelectorAll('.corridor-chip')
    ];
    controls.forEach((control) => {
      if (control) control.disabled = Boolean(busy);
    });
    els.planBtnLabel.textContent = busy ? 'Planning…' : 'Show my route';
    els.planBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function renderError(error) {
    els.errorTitle.textContent = "We couldn't load this journey";
    els.errorMessage.textContent =
      (error && error.message) ||
      "We couldn't fetch your journey. Check your connection and try again, or load the prepared demo journey.";
  }

  /* ---------- Chip helpers ---------- */

  function updateActiveCorridorChip(corridorId) {
    const buttons = els.corridorChips.querySelectorAll('.corridor-chip');
    buttons.forEach((button) => {
      const active = Boolean(corridorId) && button.dataset.corridor === corridorId;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function syncChipsToSelection() {
    const corridorId = findCorridorId(els.startSelect.value, els.destSelect.value);
    updateActiveCorridorChip(corridorId);
  }

  function setSelection(from, to) {
    const hasOption = (select, value) => Array.from(select.options).some((option) => option.value === value);
    if (from && hasOption(els.startSelect, from)) els.startSelect.value = from;
    if (to && hasOption(els.destSelect, to)) els.destSelect.value = to;
  }

  /* ---------- Rendering ---------- */

  function renderLegChip(leg) {
    const mode = modeIconName(leg.mode);
    const label = leg.modeLabel || leg.label || leg.mode || 'Travel';
    const minutes = num(leg.durationMinutes);
    const cost = num(leg.costInr);
    return `<span class="leg-chip mode-${mode}">${icon(mode, 13)}<span>${esc(label)}</span><strong>${minutes}m</strong><span class="leg-cost">${formatRupees(cost)}</span></span>`;
  }

  function routeTitle(journey) {
    if (journey.mode && journey.routeName) return `${journey.mode} (${journey.routeName})`;
    return journey.routeName || journey.mode || 'Journey';
  }

  function renderSummary(data) {
    const j = data.journey || {};
    const from = j.from || {};
    const to = j.to || {};
    const legs = Array.isArray(j.legs) ? j.legs : [];

    els.summaryRouteLabel.innerHTML = `${esc(from.name || 'Start')} <span class="arrow" aria-hidden="true">→</span><span class="sr-only"> to </span> ${esc(to.name || 'Destination')}`;
    els.summaryRoute.textContent = routeTitle(j);

    els.summaryRating.innerHTML = `${starIcon(12)}<span>${esc(formatRating(j.rating))}/5</span>`;
    els.summaryCategory.textContent = j.category || 'Demo route';

    els.totalMinutes.textContent = num(j.totalMinutes);
    els.totalCost.textContent = j.estimatedCostInr != null ? `${formatRupees(j.estimatedCostInr)} est.` : 'Cost n/a';

    els.summaryDescription.textContent = j.description || '';
    els.summaryDescription.classList.toggle('hidden', !j.description);

    els.summaryLegs.innerHTML = legs.map(renderLegChip).join('');
    els.summaryLegs.setAttribute(
      'aria-label',
      `Journey legs: ${legs.map((leg) => `${leg.modeLabel || leg.mode} ${num(leg.durationMinutes)} minutes`).join(', ')}`
    );

    els.summaryFootnote.textContent = j.footnote || '';
    els.summaryFootnote.classList.toggle('hidden', !j.footnote);
  }

  function renderOptions(alternatives) {
    const list = Array.isArray(alternatives) ? alternatives : [];
    if (!list.length) {
      els.optionsCard.classList.add('hidden');
      return;
    }

    els.optionsCard.classList.remove('hidden');
    els.optionsList.innerHTML = list.map((alt) => {
      const tags = (Array.isArray(alt.tags) ? alt.tags : [])
        .map((tag) => `<span class="tag">${tagIcon(tag)}${esc(tag)}</span>`)
        .join('');
      const rating = alt.rating != null
        ? `<span class="tag tag-rating">${starIcon(10)}${esc(formatRating(alt.rating))}/5</span>`
        : '';
      const legs = (Array.isArray(alt.legs) ? alt.legs : []).map(renderLegChip).join('');
      const noteType = alt.noteType === 'positive' ? 'positive' : 'warning';
      const note = alt.note
        ? `<p class="option-note ${noteType}">${icon(noteType === 'positive' ? 'check' : 'alert', 13)}<span>${esc(alt.note)}</span></p>`
        : '';

      return `
        <article class="option-card ${alt.featured ? 'is-featured' : ''}">
          <div class="option-head">
            <h3 class="option-name">${esc(alt.name || 'Option')}</h3>
            <div class="option-time">
              <span class="option-minutes">${num(alt.minutes)} min</span>
              <span class="option-cost">Est. ${formatRupees(alt.costInr)}</span>
            </div>
          </div>
          <div class="option-tags">${tags}${rating}</div>
          <div class="option-legs">${legs}</div>
          ${alt.walkCost ? `<p class="option-walkcost">${esc(alt.walkCost)}</p>` : ''}
          ${note}
        </article>`;
    }).join('');
  }

  /* ---------- Commuter road reports (client-side demo store) ---------- */

  const REPORT_TYPES = {
    waterlogging: {
      label: 'Waterlogging',
      title: 'Waterlogging reported',
      defaultMessage: 'Waterlogging reported by a commuter near {location}. Expect slow traffic and use an alternate path if possible.'
    },
    potholes: {
      label: 'Potholes',
      title: 'Potholes reported',
      defaultMessage: 'Potholes reported by a commuter near {location}. Two-wheeler riders should slow down.'
    },
    congestion: {
      label: 'Traffic jam',
      title: 'Traffic jam reported',
      defaultMessage: 'Heavy traffic reported by a commuter near {location}. Allow extra time for this stretch.'
    },
    diversion: {
      label: 'Roadwork / diversion',
      title: 'Roadwork or diversion reported',
      defaultMessage: 'Roadwork or a diversion reported by a commuter near {location}. Follow local signs and expect delays.'
    },
    other: {
      label: 'Other problem',
      title: 'Road problem reported',
      defaultMessage: 'Road problem reported by a commuter near {location}. Stay alert on this stretch.'
    }
  };

  const SEVERITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

  /* Reports are stored server-side and only appear in the alerts grid after admin approval.
     The browser only remembers the ids/tickets of reports sent from this device so the
     pending strip can show their review status (read-only). */

  let trackedCache = null;

  function readTrackedReportIds() {
    try {
      const raw = window.localStorage.getItem(MY_REPORTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item.id === 'string' && typeof item.corridorId === 'string')
        .slice(0, 30);
    } catch (error) {
      return [];
    }
  }

  function getTrackedReports() {
    if (!trackedCache) trackedCache = readTrackedReportIds();
    return trackedCache.slice();
  }

  function setTrackedReports(list) {
    trackedCache = list.slice(0, 30);
    try {
      window.localStorage.setItem(MY_REPORTS_KEY, JSON.stringify(trackedCache));
    } catch (error) {
      // Storage can be unavailable (private mode). Keep the in-memory list for this session.
    }
  }

  function trackReport(entry) {
    if (!entry || !entry.id) return;
    const list = getTrackedReports().filter((item) => item.id !== entry.id);
    list.unshift({ id: entry.id, corridorId: entry.corridorId });
    setTrackedReports(list);
  }

  function cleanText(value, maxLength) {
    const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    return text.slice(0, maxLength);
  }

  function relativeReportTime(iso) {
    const then = Date.parse(iso || '');
    if (!Number.isFinite(then)) return 'just now';
    const minutes = Math.floor(Math.max(0, Date.now() - then) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  function alertCountLabel(list) {
    const sampleCount = list.filter((alert) => alert && alert.sample === true).length;
    const reportCount = list.filter((alert) => alert && alert.userReport === true && alert.verified !== false).length;
    const postedCount = list.length - sampleCount - reportCount;

    if (reportCount === list.length) {
      return `${reportCount} verified report${reportCount === 1 ? '' : 's'}`;
    }
    return `${list.length} active alert${list.length === 1 ? '' : 's'}`;
  }

  function renderAlerts(alerts) {
    const list = Array.isArray(alerts) ? alerts : [];

    if (!list.length) {
      els.alertsCount.textContent = 'All clear';
      els.alertsList.innerHTML = `
        <div class="alert-card" data-severity="low">
          <div class="alert-icon">${icon('check', 18)}</div>
          <div class="alert-body">
            <h3 class="alert-title">No disruption alerts</h3>
            <p class="alert-message">No sample or verified commuter alerts are published near this route right now.</p>
          </div>
        </div>`;
      return;
    }

    els.alertsCount.textContent = alertCountLabel(list);

    els.alertsList.innerHTML = list.map((alert) => {
      const isVerifiedReport = alert.userReport === true && alert.verified !== false;
      const type = String(alert.type || 'disruption').replace(/[_-]+/g, ' ');
      const title = alert.title || `${capitalize(type)} alert`;
      const severityRaw = alert.severity == null ? '' : String(alert.severity).toLowerCase().trim();
      const severityClass = ['high', 'medium', 'low'].includes(severityRaw) ? severityRaw : '';
      const severityLabel = alert.severityLabel || capitalize(severityRaw || '');
      const severityPill = severityLabel
        ? `<span class="pill severity-pill">${esc(severityLabel)}</span>`
        : '';
      const samplePill = '';
      const reportPill = isVerifiedReport
        ? `<span class="pill report-pill">${icon('check', 11)}Verified</span>`
        : '';
      const adviceText = isVerifiedReport
        ? `${alert.message ? alert.message + ' · ' : ''}Verified ${relativeReportTime(alert.publishedAt || alert.createdAt)}`
        : (alert.impact || alert.message || '');
      const advice = adviceText
        ? `<p class="alert-impact">${icon('info', 12)}<span>${esc(adviceText)}</span></p>`
        : '';
      const reportAttrs = isVerifiedReport
        ? ` data-user-report="true" data-report-id="${esc(alert.id || '')}"`
        : '';

      return `
        <article class="alert-card" data-severity="${esc(severityClass)}" data-alert-type="${esc(alert.type || '')}"${reportAttrs}>
          <div class="alert-icon">${icon(alertIconName(alert.type), 18)}</div>
          <div class="alert-body">
            <div class="alert-top">
              <div>
                <h3 class="alert-title">${esc(title)}</h3>
                ${alert.location ? `<p class="alert-location">${icon('pin', 11)}<span>${esc(alert.location)}</span></p>` : ''}
              </div>
              <div class="alert-badges">${reportPill}${samplePill}${severityPill}</div>
            </div>
            ${advice}
          </div>
        </article>`;
    }).join('');
  }

  /* ---------- Pending commuter reports (read-only status for this device) ---------- */

  function pendingItemsForActiveCorridor() {
    return state.pendingReports.filter(
      (item) => item && item.status === 'pending' && item.corridorId === state.activeCorridor
    );
  }

  function pendingNoteTone(note) {
    if (!note) return 'info';
    if (/approved/i.test(note)) return 'ok';
    if (/could not|couldn't/i.test(note)) return 'error';
    return 'info';
  }

  function renderPendingReports() {
    if (!els.pendingReports) return;
    const items = pendingItemsForActiveCorridor();
    const note = state.pendingNoteCorridor === state.activeCorridor ? state.pendingCheckNote : '';

    if (!items.length && !note) {
      els.pendingReports.classList.add('hidden');
      els.pendingReports.innerHTML = '';
      return;
    }

    const rows = items.map((item) => `
      <li class="pending-item">
        <span class="pending-dot" aria-hidden="true"></span>
        <span class="pending-item-copy">
          <strong>${esc(item.typeLabel || REPORT_TYPES[item.type]?.label || 'Road problem')}</strong> · ${esc(item.location || '')}
          <span class="pending-ticket">Ticket #${esc(item.ticket || '-')}</span>
        </span>
        <span class="pending-time">${esc(relativeReportTime(item.createdAt))}</span>
      </li>`).join('');

    els.pendingReports.innerHTML = `
      <div class="pending-head">
        <div class="pending-head-copy">
          <span class="pending-icon" aria-hidden="true">${icon('clock', 16)}</span>
          <div>
            <h3 class="pending-title">Awaiting admin verification${items.length ? ` <span class="pending-count">${items.length}</span>` : ''}</h3>
            <p class="pending-desc">${items.length
              ? 'Submitted to the admin portal. Reports appear under Disruption alerts only after an admin approves them.'
              : 'No reports awaiting review for this route right now.'}</p>
          </div>
        </div>
        ${items.length ? `<button type="button" class="pending-check-btn" id="pendingCheckBtn">${icon('refresh', 13)}<span>Check status</span></button>` : ''}
      </div>
      ${items.length ? `<ul class="pending-list">${rows}</ul>` : ''}
      ${note ? `<p class="pending-note" data-tone="${pendingNoteTone(note)}" role="status">${esc(note)}</p>` : ''}
    `;
    els.pendingReports.classList.remove('hidden');
  }

  function setPendingCheckBusy(busy) {
    const button = document.getElementById('pendingCheckBtn');
    if (!button) return;
    button.disabled = busy;
    button.classList.toggle('is-busy', busy);
    const label = button.querySelector('span');
    if (label) label.textContent = busy ? 'Checking…' : 'Check status';
  }

  async function checkTrackedReports(options = {}) {
    const manual = options.manual === true;
    const token = ++state.pendingLookupToken;
    const tracked = getTrackedReports();

    if (!tracked.length) {
      state.pendingReports = [];
      state.pendingCheckNote = '';
      state.pendingNoteCorridor = null;
      renderPendingReports();
      return;
    }

    if (manual) {
      state.pendingCheckNote = '';
      setPendingCheckBusy(true);
    }

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), REPORT_TIMEOUT_MS);
      let response;
      try {
        response = await fetch(`${REPORT_LOOKUP_ENDPOINT}?ids=${encodeURIComponent(tracked.map((item) => item.id).join(','))}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
      } finally {
        window.clearTimeout(timer);
      }
      if (!response.ok) throw new Error(`Lookup failed (${response.status})`);
      const payload = await response.json();
      if (token !== state.pendingLookupToken) return;

      const results = Array.isArray(payload.reports) ? payload.reports : [];
      const byId = new Map(results.map((report) => [report.id, report]));
      let approved = false;
      let rejected = false;
      const remaining = [];

      tracked.forEach((entry) => {
        const result = byId.get(entry.id);
        if (!result || result.status === 'pending') {
          remaining.push(entry);
          return;
        }
        if (result.status === 'approved') approved = true;
        if (result.status === 'rejected') rejected = true;
      });

      setTrackedReports(remaining);
      state.pendingReports = results.filter((report) => report.status === 'pending');

      if (manual) {
        const reviewed = approved || rejected;
        if (reviewed) {
          state.pendingCheckNote = approved
            ? 'A report was approved and is now posted under Disruption alerts.'
            : 'A report was reviewed and not published.';
        } else if (state.pendingReports.some((item) => item.corridorId === state.activeCorridor)) {
          state.pendingCheckNote = 'Still awaiting admin review for this route.';
        } else {
          state.pendingCheckNote = '';
        }
        state.pendingNoteCorridor = state.activeCorridor;
      }

      renderPendingReports();

      if (approved || rejected) {
        if (approved) await refreshPublishedAlerts();
        if (manual) {
          announce(approved
            ? 'Your report was approved and is now posted below the disruption alerts.'
            : 'Your report was reviewed and was not published.');
        }
      } else if (manual) {
        announce('Still awaiting admin review for this route.');
      }
    } catch (error) {
      if (manual) {
        state.pendingCheckNote = 'Could not check status right now. Make sure the local demo server is running.';
        state.pendingNoteCorridor = state.activeCorridor;
        renderPendingReports();
        announce('Could not check report status.');
      }
    }
  }

  async function refreshPublishedAlerts() {
    const data = state.lastData;
    const corridorId = state.activeCorridor;
    const journey = data && data.journey;
    const from = journey && journey.from && journey.from.id;
    const to = journey && journey.to && journey.to.id;
    if (!data || !corridorId || !from || !to) return;

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS * 2);
      let response;
      try {
        response = await fetch(`${API_ENDPOINT}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
      } finally {
        window.clearTimeout(timer);
      }
      if (!response.ok) return;
      const payload = await response.json();
      if (state.activeCorridor !== corridorId || !payload || payload.corridorId !== corridorId) return;
      state.lastData = {
        ...state.lastData,
        alerts: Array.isArray(payload.alerts) ? payload.alerts : [],
        sampleData: payload.sampleData
      };
      renderAlerts(state.lastData.alerts);
      renderPendingReports();
    } catch (error) {
      // Silent refresh is best-effort; the next journey load will fetch fresh alerts.
    }
  }

  function scheduleAutoReportCheck() {
    if (!state.lastData || state.loading) return;
    const tracked = getTrackedReports();
    if (!tracked.some((item) => item.corridorId === state.activeCorridor)) return;
    const now = Date.now();
    if (now - state.lastAutoCheckAt < 1500) return;
    state.lastAutoCheckAt = now;
    checkTrackedReports({ silent: true });
  }

  function renderWeather(weather) {
    if (!weather) {
      els.weatherCard.classList.add('hidden');
      return;
    }

    els.weatherCard.classList.remove('hidden');
    els.weatherTitle.textContent = `${weather.city || 'Local'} Weather`;
    els.weatherCondition.textContent = weather.condition || '';
    els.weatherTemp.textContent = `${num(weather.temperatureC)}°C`;
    els.weatherFeels.textContent = `${num(weather.feelsLikeC)}°C`;
    els.weatherHumidity.textContent = `Humidity ${num(weather.humidityPercent)}%`;
    els.weatherNote.textContent = weather.note || '';
    if (els.weatherSample) {
      els.weatherSample.classList.toggle('hidden', !weather.sample);
    }
    els.weatherNote.classList.toggle('hidden', !weather.note);
  }

  function updateModeInsight(activeId) {
    const items = state.lastData && Array.isArray(state.lastData.comparison) ? state.lastData.comparison : [];
    const active = items.find((item) => item.id === activeId) || items[0];
    if (!active || !active.insight) {
      els.modeInsight.hidden = true;
      els.modeInsight.innerHTML = '';
      return;
    }
    els.modeInsight.hidden = false;
    els.modeInsight.innerHTML = `<strong>${esc(active.name || 'Mode')}:</strong> ${esc(active.insight)}`;
  }

  function renderComparison(items) {
    if (!Array.isArray(items) || !items.length) {
      els.comparisonCard.classList.add('hidden');
      return;
    }

    els.comparisonCard.classList.remove('hidden');
    let activeId = items.some((item) => item.id === state.activeComparison)
      ? state.activeComparison
      : items[0].id;
    state.activeComparison = activeId;

    els.comparisonGrid.innerHTML = items.map((item) => {
      const iconName = modeIconName(item.icon || item.id);
      const isActive = item.id === activeId;
      return `
        <button type="button" class="compare-card ${isActive ? 'is-active' : ''}" data-compare-id="${esc(item.id)}" aria-pressed="${isActive}">
          <span class="compare-head">
            <span class="compare-icon">${icon(iconName, 14)}</span>
            <span class="compare-title">${esc(item.name || item.id)}</span>
          </span>
          <span class="compare-price-row">
            <span class="compare-price">${formatRupees(item.costInr)}</span>
            <span class="compare-minutes">${num(item.minutes)} min</span>
          </span>
          <span class="compare-subtitle">${esc(item.subtitle || '')}</span>
          <span class="compare-rating">${starIcon(9)}${esc(formatRating(item.rating))}/5</span>
        </button>`;
    }).join('');

    updateModeInsight(activeId);
  }

  function renderMap(map, journey) {
    const j = journey || {};
    const markers = map && Array.isArray(map.markers) ? map.markers : [];
    const path = map && map.path ? String(map.path) : '';

    els.mapTitle.textContent = (map && map.routeTitle) || `Route map · ${routeTitle(j)}`;
    els.mapSubtitle.textContent = `${(j.from && j.from.name) || 'Start'} to ${(j.to && j.to.name) || 'destination'} · ${(j.legs || []).length} legs · ${num(j.totalMinutes)} min`;
    els.mapRating.innerHTML = `${starIcon(11)}${esc(formatRating(j.rating))}/5`;
    els.mapCategory.textContent = j.category || 'Demo route';

    if (els.mapFrame) {
      els.mapFrame.setAttribute(
        'aria-label',
        `Schematic map showing the route from ${(j.from && j.from.name) || 'start'} to ${(j.to && j.to.name) || 'destination'}`
      );
    }

    let markup = '';
    if (path) {
      markup += `<path d="${esc(path)}" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`;
      markup += `<path d="${esc(path)}" fill="none" stroke="#D97757" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" filter="url(#routeGlow)"/>`;
    }

    markers.forEach((marker) => {
      if (marker.type === 'via') {
        markup += `<circle cx="${num(marker.x)}" cy="${num(marker.y)}" r="7" fill="#FFF9F5" stroke="#D97757" stroke-width="4"/>`;
      }
    });

    markers.forEach((marker) => {
      if (marker.type === 'start' || marker.type === 'end') {
        const isStart = marker.type === 'start';
        const fill = isStart ? '#2F765B' : '#C15F3C';
        const letter = isStart ? 'A' : 'B';
        markup += `<circle cx="${num(marker.x)}" cy="${num(marker.y)}" r="15" fill="${fill}" stroke="#FFFFFF" stroke-width="4"/>`;
        markup += `<text x="${num(marker.x)}" y="${num(marker.y)}" text-anchor="middle" dy=".35em" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">${letter}</text>`;
      }
    });

    markers.forEach((marker) => {
      if (marker.label) {
        const lx = num(marker.x) + num(marker.labelDx, 0);
        const ly = num(marker.y) + num(marker.labelDy, -16);
        markup += `<text x="${lx}" y="${ly}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="11.5" font-weight="750" fill="#2A211B" stroke="#FFFDF9" stroke-width="5" stroke-linejoin="round" paint-order="stroke" style="paint-order:stroke">${esc(marker.label)}</text>`;
      }
    });

    els.mapRoute.innerHTML = markup;

    const stops = String(j.stopsText || '')
      .split(/\s*(?:→|->)\s*/)
      .map((part) => part.trim())
      .filter(Boolean);

    if (stops.length) {
      els.mapStops.classList.remove('hidden');
      els.mapStops.innerHTML = stops.map((stop, index) => {
        const isChange = /change/i.test(stop);
        const chip = `<span class="stop-chip ${isChange ? 'is-change' : ''}">${esc(stop)}</span>`;
        const arrow = index < stops.length - 1 ? '<span class="stop-arrow" aria-hidden="true">→</span>' : '';
        return chip + arrow;
      }).join('');
    } else {
      els.mapStops.classList.add('hidden');
      els.mapStops.innerHTML = '';
    }
  }

  function renderTimeline(legs) {
    const list = Array.isArray(legs) ? legs : [];
    els.journeyTimeline.innerHTML = list.map((leg, index) => {
      const mode = modeIconName(leg.mode);
      const routeFrom = `${esc(leg.from || 'Start')}${leg.fromDetail ? ` · ${esc(leg.fromDetail)}` : ''}`;
      const routeTo = `${esc(leg.to || 'Destination')}${leg.toDetail ? ` · ${esc(leg.toDetail)}` : ''}`;
      const transfer = leg.transferAfter
        ? `<div class="timeline-transfer">${icon('swap', 13)}<span>${esc(leg.transferAfter)}</span></div>`
        : '';

      return `
        <li class="timeline-item">
          <div class="timeline-rail">
            <span class="timeline-dot mode-${mode}">${icon(mode, 17)}</span>
          </div>
          <div class="timeline-content">
            <div class="timeline-head">
              <h3 class="timeline-title">${esc(leg.modeLabel || leg.mode || 'Travel leg')}${leg.smartReroute ? ' <span class="pill smart-reroute-badge">Smart Reroute</span>' : ''}</h3>
              <div class="timeline-meta">
                <span class="timeline-duration">${num(leg.durationMinutes)} min</span>
                <span class="timeline-cost">${formatRupees(leg.costInr)}</span>
              </div>
            </div>
            <p class="timeline-route"><span class="leg-index">Leg ${index + 1}</span> ${routeFrom} <span aria-hidden="true">→</span><span class="sr-only"> to </span> ${routeTo}</p>
            ${leg.instruction ? `<p class="timeline-instruction">${esc(leg.instruction)}</p>` : ''}
            ${transfer}
          </div>
        </li>`;
    }).join('');
  }

  function applySmartReroute(data) {
    const alerts = Array.isArray(data.alerts) ? data.alerts : [];
    const hasHighParkStreetWaterlogging = alerts.some((a) => {
      const sev = String(a.severity || '').toLowerCase().trim();
      const text = `${a.title || ''} ${a.message || ''} ${a.location || ''}`.toLowerCase();
      return sev === 'high' && (text.includes('park street') || text.includes('waterlog'));
    });

    if (!hasHighParkStreetWaterlogging || !data.journey || !Array.isArray(data.journey.legs)) {
      return data;
    }

    const legs = data.journey.legs;
    const destName = ((data.journey.to && data.journey.to.name) || '').toLowerCase();
    const targetIdx = legs.findIndex((l) => {
      const mode = String(l.mode || '').toLowerCase();
      const routeText = `${l.from || ''} ${l.to || ''} ${l.modeLabel || ''}`.toLowerCase();
      return (mode === 'auto' || mode === 'bus') && (routeText.includes('park street') || destName.includes('park street'));
    });

    if (targetIdx === -1) return data;

    const oldLeg = legs[targetIdx];
    const origMinutes = Number(data.journey.totalMinutes) || legs.reduce((s, l) => s + (Number(l.durationMinutes) || 0), 0);
    const origCost = data.journey.estimatedCostInr != null ? Number(data.journey.estimatedCostInr) : legs.reduce((s, l) => s + (Number(l.costInr) || 0), 0);
    const origMode = data.journey.mode || 'Surface route';

    const metroLeg = {
      mode: 'metro',
      modeLabel: 'Metro · Maidan',
      from: oldLeg.from || 'Esplanade',
      to: 'Maidan Metro',
      durationMinutes: (Number(oldLeg.durationMinutes) || 6) + 2,
      costInr: 15,
      smartReroute: true,
      instruction: 'Smart Reroute: Take Blue Line Metro to Maidan to bypass Park Street waterlogging.'
    };
    const walkLeg = {
      mode: 'walk',
      modeLabel: 'Walk',
      from: 'Maidan Metro',
      to: oldLeg.to || 'Park Street',
      durationMinutes: 2,
      costInr: 0,
      smartReroute: true,
      instruction: 'Short flood-safe walk from Maidan Metro exit.'
    };

    const newLegs = [
      ...legs.slice(0, targetIdx),
      metroLeg,
      walkLeg,
      ...legs.slice(targetIdx + 1)
    ];

    const totalMinutes = origMinutes + 4;
    const newCost = newLegs.reduce((sum, l) => sum + (Number(l.costInr) || 0), 0);

    return {
      ...data,
      alerts: [
        {
          id: 'smart-reroute-notice',
          type: 'reroute',
          severity: 'medium',
          severityLabel: 'Smart Reroute',
          title: 'Rerouted via Maidan Metro due to Park Street waterlogging (+4 mins).',
          location: 'Maidan Metro → Park Street',
          impact: `Original (${origMode}): ${origMinutes} min · ₹${origCost}  →  Smart Reroute: ${totalMinutes} min · ₹${newCost}`
        },
        ...alerts
      ],
      journey: {
        ...data.journey,
        mode: `${origMode} → Maidan Metro`,
        category: 'Smart Reroute · Flood-Safe',
        legs: newLegs,
        totalMinutes,
        estimatedCostInr: newCost,
        rating: Math.max(Number(data.journey.rating) || 0, 4.5),
        description: `Smart Reroute active (+4 mins vs. ${origMinutes} min / ₹${origCost} original): switched to Maidan Metro to avoid Park Street waterlogging.`,
        smartRerouted: true
      }
    };
  }

  function buildModeAlerts(baseAlerts, modeLabel, fromName, toName) {
    const verifiedReports = (Array.isArray(baseAlerts) ? baseAlerts : []).filter((a) => a && a.userReport === true);
    const m = String(modeLabel || '').toLowerCase();
    const origin = fromName || 'Origin';
    const dest = toName || 'Destination';
    const isFerry = m.includes('ferry');
    const isLocal = m.includes('toto') || m.includes('rickshaw');
    const isSurface = !isFerry && (isLocal || m.includes('auto') || m.includes('bus') || m.includes('suburban'));

    let generated = [];
    if (isFerry) {
      generated = [
        {
          type: 'ferry',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Hooghly tide & crosswind advisory',
          location: `${origin} Ferry Ghat`,
          message: 'Moderate river current during monsoon high tide; ferry crossings remain operational.',
          impact: 'Allow +3 to 5 mins at boarding jetty; river route bypasses street traffic.'
        },
        {
          type: 'congestion',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Jetty boarding queue',
          location: 'Jetty 2 · Riverfront terminal',
          message: 'Steady commuter queue for the next vessel departure.',
          impact: 'Vessels depart every 10–12 mins; keep exact change ready.'
        },
        {
          type: 'waterlogging',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Connecting bus corridor slowdown',
          location: `Approach toward ${dest}`,
          message: 'Shallow surface water on the post-ferry road stretch.',
          impact: 'Only affects the connecting bus segment after disembarking.'
        },
        {
          type: 'potholes',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Wet ghat ramp & footpath',
          location: 'Ghat landing steps',
          message: 'Slippery gangway planks reported after passing showers.',
          impact: 'Use handrails on the riverfront exit ramp.'
        }
      ];
    } else if (isLocal) {
      generated = [
        {
          type: 'waterlogging',
          severity: 'high',
          severityLabel: 'High',
          sample: true,
          title: 'Ankle-deep water on feeder lane',
          location: `${origin} → ${dest} inner stretch`,
          message: 'Low-clearance Toto and cycle rickshaws slow down near clogged drains.',
          impact: 'Expect +6 to 9 mins delay or slight rerouting via parallel lane.'
        },
        {
          type: 'congestion',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Shared auto stand bottleneck',
          location: `${dest} main crossing`,
          message: 'Peak-hour boarding queue at the shared auto turnaround.',
          impact: 'Wait time ~3–5 mins during evening rush.'
        },
        {
          type: 'potholes',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Uneven tarmac & kerb puddles',
          location: 'Feeder road near market junction',
          message: 'Potholes slow down three-wheelers and cycle rickshaws.',
          impact: 'Bumpy ride on last-mile stretch; allow extra buffer time.'
        },
        {
          type: 'diversion',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Local market lane restriction',
          location: `Near ${dest} approach`,
          message: 'Narrow street traffic slows cycle rickshaws during peak shopping hours.',
          impact: 'Door-to-door access remains open.'
        }
      ];
    } else if (isSurface) {
      generated = [
        {
          type: 'waterlogging',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Surface waterlogging on main corridor',
          location: `Esplanade / ${dest} approach`,
          message: 'Slow road traffic and shallow surface water along bus and auto lanes.',
          impact: 'Surface road mode selected: allow +5 to 8 mins near waterlogged stretches.'
        },
        {
          type: 'congestion',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Signal & bus bay congestion',
          location: `${origin} → ${dest} junction`,
          message: 'Multiple bus routes merging at key signalized intersections.',
          impact: 'Expect 2–3 signal cycles during peak hours.'
        },
        {
          type: 'potholes',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Worn asphalt & pothole patch',
          location: `${dest} approach`,
          message: 'Minor potholes reported near curb bus stops and final walking stretch.',
          impact: 'Watch your step when alighting from bus or auto.'
        },
        {
          type: 'diversion',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Suburban concourse rush',
          location: `${origin} station exit`,
          message: 'Heavy footfall at suburban rail exit gates toward bus/auto stands.',
          impact: 'Follow overhead signage toward main bus bay.'
        }
      ];
    } else {
      generated = [
        {
          type: 'waterlogging',
          severity: 'low',
          severityLabel: 'Bypassed',
          sample: true,
          title: 'Surface waterlogging bypassed',
          location: 'Esplanade & central road corridor',
          message: 'Road traffic is slowed by surface water, while underground Metro runs unobstructed.',
          impact: 'Your metro route bypasses surface waterlogging and road traffic.'
        },
        {
          type: 'congestion',
          severity: 'medium',
          severityLabel: 'Medium',
          sample: true,
          title: 'Interchange concourse crowd',
          location: 'Esplanade Metro interchange',
          message: 'Moderate commuter volume transferring between Green and Blue Line platforms.',
          impact: 'Allow +2 mins for platform transfer.'
        },
        {
          type: 'potholes',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Station exit footpath puddles',
          location: `${dest} Metro Gate 2`,
          message: 'Minor potholes reported on the final walking stretch outside the station.',
          impact: 'Use the lit covered footpath near Gate 2.'
        },
        {
          type: 'diversion',
          severity: 'low',
          severityLabel: 'Low',
          sample: true,
          title: 'Escalator maintenance at exit',
          location: `${dest} concourse`,
          message: 'Upward escalator undergoing routine inspection; stairs and lift operational.',
          impact: 'Use adjacent staircase or lift.'
        }
      ];
    }

    return [...verifiedReports, ...generated];
  }

  function buildDataForAlternative(baseData, altIndex) {
    const alts = Array.isArray(baseData.alternatives) ? baseData.alternatives : [];
    const alt = alts[altIndex];
    if (!alt) return baseData;

    const m = String(alt.name || '').toLowerCase();
    const isFerry = m.includes('ferry');
    const isSurface = !isFerry && (m.includes('auto') || m.includes('bus') || m.includes('toto') || m.includes('rickshaw'));
    const category = isFerry
      ? 'Hooghly River Ferry'
      : (isSurface ? 'Surface Road & Transit' : 'Rail / Dedicated');

    const mappedLegs = Array.isArray(alt.legs) && alt.legs.length
      ? alt.legs.map((l, idx) => ({
          mode: l.mode,
          modeLabel: l.label || l.mode,
          from: idx === 0 ? ((baseData.journey && baseData.journey.from && baseData.journey.from.name) || 'Origin') : (alt.legs[idx - 1].label || 'Transfer'),
          to: idx === alt.legs.length - 1 ? ((baseData.journey && baseData.journey.to && baseData.journey.to.name) || 'Destination') : (l.label || 'Next stop'),
          durationMinutes: l.durationMinutes,
          costInr: l.costInr,
          instruction: `${l.label || l.mode} leg (${num(l.durationMinutes)} min, ${formatRupees(l.costInr)}).`
        }))
      : (baseData.journey && baseData.journey.legs) || [];

    const isLocal = m.includes('toto') || m.includes('rickshaw');
    const description = isFerry
      ? 'Delay advisory: allow +3 to 5 mins at ferry ghat boarding.'
      : isLocal
        ? 'Delay advisory: allow +6 to 9 mins on flooded feeder lanes.'
        : isSurface
          ? 'Delay advisory: allow +5 to 8 mins near waterlogged stretches.'
          : 'No road delay: Metro bypasses surface waterlogging.';

    const updatedComparison = Array.isArray(baseData.comparison)
      ? baseData.comparison.map((item, idx) => {
          if (idx !== 0) return item;
          return {
            ...item,
            costInr: alt.costInr,
            minutes: alt.minutes,
            subtitle: alt.name,
            rating: alt.rating != null ? alt.rating : item.rating,
            insight: alt.note || item.insight
          };
        })
      : baseData.comparison;

    const fromName = baseData.journey && baseData.journey.from && baseData.journey.from.name;
    const toName = baseData.journey && baseData.journey.to && baseData.journey.to.name;
    const updatedAlerts = buildModeAlerts(baseData.alerts, alt.name, fromName, toName);

    return {
      ...baseData,
      journey: {
        ...baseData.journey,
        mode: alt.name,
        routeName: '',
        category,
        rating: alt.rating != null ? alt.rating : baseData.journey.rating,
        totalMinutes: alt.minutes,
        estimatedCostInr: alt.costInr,
        description,
        footnote: Array.isArray(alt.tags) && alt.tags.length ? alt.tags.join(' · ') : (baseData.journey && baseData.journey.footnote) || '',
        legs: mappedLegs
      },
      comparison: updatedComparison,
      alerts: updatedAlerts,
      map: baseData.map ? {
        ...baseData.map,
        routeTitle: `Route map · ${alt.name}`
      } : baseData.map
    };
  }

  function applyAlternativeView(baseData, altIndex) {
    const viewData = applySmartReroute(buildDataForAlternative(baseData, altIndex));
    const journey = viewData.journey || {};
    const legs = Array.isArray(journey.legs) ? journey.legs : [];

    renderSummary(viewData);
    renderAlerts(Array.isArray(viewData.alerts) ? viewData.alerts : []);
    renderComparison(viewData.comparison);
    renderWeather(viewData.weather);
    if (viewData.map || legs.length) {
      els.explorerCard.classList.remove('hidden');
      renderMap(viewData.map, journey);
      renderTimeline(legs);
      if (typeof window.__updateLeafletRoute === 'function') {
        window.__updateLeafletRoute(journey, viewData.alerts);
      }
    } else {
      els.explorerCard.classList.add('hidden');
    }

    document.querySelectorAll('#optionsList .option-card').forEach((card, idx) => {
      card.classList.toggle('is-featured', idx === altIndex);
    });
  }

  function renderJourney(rawData) {
    const rawAlts = Array.isArray(rawData.alternatives) ? rawData.alternatives : [];
    const sortedAlts = [...rawAlts].sort((a, b) => {
      const ca = Number.isFinite(Number(a.costInr)) ? Number(a.costInr) : Infinity;
      const cb = Number.isFinite(Number(b.costInr)) ? Number(b.costInr) : Infinity;
      return ca - cb;
    });
    const data = applySmartReroute({ ...rawData, alternatives: sortedAlts });
    state.baseJourneyData = data;
    const alts = Array.isArray(data.alternatives) ? data.alternatives : [];

    renderOptions(alts);

    const cheapestIdx = 0;

    const comboSelect = document.getElementById('modeComboSelect');
    if (comboSelect && alts.length) {
      comboSelect.innerHTML = '';
      const cheapestOpt = document.createElement('option');
      cheapestOpt.value = 'cheapest';
      cheapestOpt.textContent = `Cheapest: ${alts[cheapestIdx].name} (${formatRupees(alts[cheapestIdx].costInr)})`;
      comboSelect.appendChild(cheapestOpt);

      alts.forEach((alt, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = `${alt.name} (${formatRupees(alt.costInr)})`;
        comboSelect.appendChild(opt);
      });

      comboSelect.value = 'cheapest';
      comboSelect.onchange = () => {
        const idx = comboSelect.value === 'cheapest' ? cheapestIdx : Number(comboSelect.value);
        if (Number.isInteger(idx) && alts[idx]) {
          applyAlternativeView(state.baseJourneyData, idx);
        }
      };

      document.querySelectorAll('#optionsList .option-card').forEach((card, idx) => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          comboSelect.value = idx === cheapestIdx ? 'cheapest' : String(idx);
          applyAlternativeView(state.baseJourneyData, idx);
        });
      });

      applyAlternativeView(data, cheapestIdx);
    } else {
      const journey = data.journey || {};
      const legs = Array.isArray(journey.legs) ? journey.legs : [];
      renderSummary(data);
      renderAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      renderComparison(data.comparison);
      renderWeather(data.weather);
      if (data.map || legs.length) {
        els.explorerCard.classList.remove('hidden');
        renderMap(data.map, journey);
        renderTimeline(legs);
      } else {
        els.explorerCard.classList.add('hidden');
      }
    }

    setActiveTab('map');
  }

  /* ---------- Loading flow ---------- */

  async function loadJourney(options = {}) {
    if (state.loading) return;

    const from = options.from || els.startSelect.value;
    const to = options.to || els.destSelect.value;
    const forceError = Boolean(options.forceError);
    const shouldScroll = options.scroll !== false;
    const shouldFocusError = options.focusOnError !== false;

    state.loading = true;
    state.lastRequest = { from, to };
    const token = ++state.requestToken;

    setDashboardState('loading');
    setPlannerBusy(true);
    announce('Loading your journey…');
    if (shouldScroll) revealCard(els.loadingState);

    const startedAt = Date.now();

    try {
      const data = await requestJourney(from, to, forceError);

      const remaining = MIN_LOADING_MS - (Date.now() - startedAt);
      if (remaining > 0) await delay(remaining);
      if (token !== state.requestToken) return;

      state.lastData = data;
      state.activeCorridor = data.corridorId || findCorridorId(from, to) || null;
      syncChipsToSelection();
      updateActiveCorridorChip(state.activeCorridor);

      if (data.journey && data.journey.from && data.journey.from.id) {
        setSelection(data.journey.from.id, data.journey.to && data.journey.to.id);
      }

      setDashboardState('success');
      state.pendingCheckNote = '';
      state.pendingNoteCorridor = null;
      renderJourney(data);
      renderPendingReports();
      checkTrackedReports({ silent: true });

      const alertCount = Array.isArray(data.alerts) ? data.alerts.length : 0;
      const j = data.journey || {};
      announce(
        `Journey loaded: ${num(j.totalMinutes)} minutes from ${(j.from && j.from.name) || from} to ${(j.to && j.to.name) || to}, with ${alertCount} alert${alertCount === 1 ? '' : 's'}.`
      );
    } catch (error) {
      const remaining = MIN_LOADING_MS - (Date.now() - startedAt);
      if (remaining > 0) await delay(remaining);
      if (token !== state.requestToken) return;

      setDashboardState('error');
      renderError(error);
      announce(`Could not load journey. ${(error && error.message) || 'Please try again.'}`);
      if (shouldScroll) revealCard(els.errorState);
      if (shouldFocusError) {
        window.requestAnimationFrame(() => {
          try {
            els.retryBtn.focus({ preventScroll: true });
          } catch (focusError) {
            els.retryBtn.focus();
          }
        });
      }
    } finally {
      if (token === state.requestToken) {
        state.loading = false;
        setPlannerBusy(false);
      }
    }
  }

  /* ---------- Tabs ---------- */

  const TAB_CONFIG = {
    map: { button: els.mapTab, panel: els.mapPanel },
    details: { button: els.detailsTab, panel: els.detailsPanel }
  };

  function setActiveTab(tabName, moveFocus = false) {
    const next = TAB_CONFIG[tabName] ? tabName : 'map';
    Object.keys(TAB_CONFIG).forEach((name) => {
      const { button, panel } = TAB_CONFIG[name];
      const isActive = name === next;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-selected', String(isActive));
      button.tabIndex = isActive ? 0 : -1;
      panel.hidden = !isActive;
    });
    if (moveFocus) TAB_CONFIG[next].button.focus();
  }

  /* ---------- Report a road problem ---------- */

  function setReportError(message) {
    if (!els.reportError) return;
    if (message) {
      els.reportError.textContent = message;
      els.reportError.classList.remove('hidden');
    } else {
      els.reportError.textContent = '';
      els.reportError.classList.add('hidden');
    }
  }

  function isReportDialogOpen() {
    return Boolean(els.reportDialog && els.reportDialog.hasAttribute('open'));
  }

  function openReportDialog() {
    if (!els.reportDialog || isReportDialogOpen()) return;
    state.reportJustSubmitted = false;
    els.reportForm.reset();
    setReportError('');
    if (typeof els.reportDialog.showModal === 'function') {
      els.reportDialog.showModal();
    } else {
      els.reportDialog.setAttribute('open', '');
    }
    window.requestAnimationFrame(() => {
      try {
        els.reportLocation.focus({ preventScroll: true });
      } catch (focusError) {
        els.reportLocation.focus();
      }
    });
  }

  function closeReportDialog() {
    if (!els.reportDialog || !isReportDialogOpen()) return;
    if (typeof els.reportDialog.close === 'function') {
      els.reportDialog.close();
    } else {
      els.reportDialog.removeAttribute('open');
    }
  }

  function setReportBusy(busy) {
    state.reportBusy = busy;
    if (els.reportSubmitBtn) els.reportSubmitBtn.disabled = busy;
    if (els.reportCancelBtn) els.reportCancelBtn.disabled = busy;
    if (els.reportCloseBtn) els.reportCloseBtn.disabled = busy;
    if (els.reportSubmitLabel) els.reportSubmitLabel.textContent = busy ? 'Submitting…' : 'Submit for review';
  }

  async function handleReportSubmit(event) {
    event.preventDefault();
    if (state.reportBusy) return;

    const corridorId = state.activeCorridor || (state.lastData && state.lastData.corridorId) || null;
    if (!corridorId || !state.lastData) {
      setReportError('Load a journey first, then report a problem along that route.');
      return;
    }

    const formData = new FormData(els.reportForm);
    const location = cleanText(formData.get('location'), 80);
    if (location.length < 3) {
      setReportError('Add a street, stop, or landmark so other commuters can find the problem.');
      try {
        els.reportLocation.focus({ preventScroll: true });
      } catch (focusError) {
        els.reportLocation.focus();
      }
      return;
    }

    const typeRaw = String(formData.get('reportType') || '');
    const type = REPORT_TYPES[typeRaw] ? typeRaw : 'other';
    const severityRaw = String(formData.get('reportSeverity') || '');
    const severity = SEVERITY_LABELS[severityRaw] ? severityRaw : 'medium';
    const details = cleanText(formData.get('details'), 240);

    setReportError('');
    setReportBusy(true);

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), REPORT_TIMEOUT_MS);
      let response;
      try {
        response = await fetch(REPORTS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ corridorId, type, location, severity, details }),
          signal: controller.signal
        });
      } finally {
        window.clearTimeout(timer);
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch (parseError) {
        payload = null;
      }

      if (!response.ok) {
        const serverError = new Error(
          payload && payload.error && payload.error.message
            ? payload.error.message
            : `The report could not be submitted (${response.status}). Please try again.`
        );
        serverError.fromServer = true;
        throw serverError;
      }

      const report = payload && payload.report ? payload.report : null;
      if (!report || !report.id) {
        const shapeError = new Error('The server returned an unexpected response. Please try again.');
        shapeError.fromServer = true;
        throw shapeError;
      }

      trackReport({ id: report.id, corridorId: report.corridorId || corridorId });
      state.pendingReports = [report, ...state.pendingReports.filter((item) => item.id !== report.id)];
      state.pendingCheckNote = `Report submitted for verification · Ticket #${report.ticket || '-'}`;
      state.pendingNoteCorridor = report.corridorId || corridorId;
      state.reportJustSubmitted = true;

      closeReportDialog();
      renderPendingReports();
      announce(`Report submitted for admin verification${report.ticket ? `, ticket ${report.ticket}` : ''}. It will be posted below the disruption alerts once an admin approves it.`);

      window.requestAnimationFrame(() => {
        if (!els.pendingReports || els.pendingReports.classList.contains('hidden')) return;
        try {
          els.pendingReports.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'center'
          });
        } catch (scrollError) {
          els.pendingReports.scrollIntoView();
        }
        try {
          els.pendingReports.focus({ preventScroll: true });
        } catch (focusError) {
          els.pendingReports.focus();
        }
      });
    } catch (error) {
      const friendly = error && error.fromServer
        ? error.message
        : error && error.name === 'AbortError'
          ? 'The demo server took too long to respond. Make sure it is running and try again.'
          : 'Could not reach the local demo server. Start it with npm start and try again.';
      setReportError(friendly);
    } finally {
      setReportBusy(false);
    }
  }

  /* ---------- Event listeners ---------- */

  els.journeyForm.addEventListener('submit', (event) => {
    event.preventDefault();
    loadJourney({
      from: els.startSelect.value,
      to: els.destSelect.value,
      scroll: true
    });
  });

  els.corridorChips.addEventListener('click', (event) => {
    const button = event.target.closest('.corridor-chip');
    if (!button || button.disabled) return;

    const from = button.dataset.from;
    const to = button.dataset.to;
    setSelection(from, to);
    syncChipsToSelection();
    loadJourney({
      from,
      to,
      corridorId: button.dataset.corridor,
      scroll: true
    });
  });

  els.startSelect.addEventListener('change', syncChipsToSelection);
  els.destSelect.addEventListener('change', syncChipsToSelection);

  els.swapBtn.addEventListener('click', () => {
    const from = els.startSelect.value;
    const to = els.destSelect.value;
    setSelection(to, from);
    syncChipsToSelection();
    announce('Start and destination swapped. Press Show my route to load the journey.');
  });

  els.retryBtn.addEventListener('click', () => {
    loadJourney({
      from: els.startSelect.value,
      to: els.destSelect.value,
      forceError: false,
      scroll: true
    });
  });

  els.demoResetBtn.addEventListener('click', () => {
    setSelection('howrah', 'park-street');
    syncChipsToSelection();
    loadJourney({
      from: 'howrah',
      to: 'park-street',
      forceError: false,
      scroll: true
    });
  });

  els.errorPreview.addEventListener('click', () => {
    loadJourney({
      from: els.startSelect.value,
      to: els.destSelect.value,
      forceError: true,
      scroll: true
    });
  });

  if (els.reportBtn && els.reportDialog && els.reportForm) {
    els.reportBtn.addEventListener('click', openReportDialog);
    els.reportCloseBtn.addEventListener('click', closeReportDialog);
    els.reportCancelBtn.addEventListener('click', closeReportDialog);
    els.reportForm.addEventListener('submit', handleReportSubmit);
    els.reportForm.addEventListener('input', (event) => {
      if (event.target === els.reportLocation || event.target === els.reportDetails) setReportError('');
    });
    els.reportDialog.addEventListener('click', (event) => {
      if (event.target === els.reportDialog && !state.reportBusy) closeReportDialog();
    });
    els.reportDialog.addEventListener('close', () => {
      window.setTimeout(() => {
        if (els.reportDialog.open) return;
        if (state.reportJustSubmitted) {
          state.reportJustSubmitted = false;
          return;
        }
        try {
          els.reportBtn.focus({ preventScroll: true });
        } catch (focusError) {
          els.reportBtn.focus();
        }
      }, 0);
    });
  }

  if (els.pendingReports) {
    els.pendingReports.addEventListener('click', (event) => {
      if (event.target.closest('#pendingCheckBtn')) {
        checkTrackedReports({ manual: true });
      }
    });
  }

  window.addEventListener('focus', scheduleAutoReportCheck);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleAutoReportCheck();
  });

  els.comparisonGrid.addEventListener('click', (event) => {
    const button = event.target.closest('.compare-card');
    if (!button) return;
    const nextId = button.dataset.compareId;
    state.activeComparison = nextId;
    els.comparisonGrid.querySelectorAll('.compare-card').forEach((card) => {
      const active = card === button;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
    });
    updateModeInsight(nextId);
  });

  els.mapTab.addEventListener('click', () => setActiveTab('map'));
  els.detailsTab.addEventListener('click', () => setActiveTab('details'));

  [els.mapTab, els.detailsTab].forEach((tab) => {
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = tab === els.mapTab ? 'details' : 'map';
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') setActiveTab(next, true);
      if (event.key === 'Home') setActiveTab('map', true);
      if (event.key === 'End') setActiveTab('details', true);
    });
  });

  /* ---------- Initialisation ---------- */

  function init() {
    const defaultCorridor = findCorridorId(els.startSelect.value, els.destSelect.value);
    updateActiveCorridorChip(defaultCorridor);

    const params = new URLSearchParams(window.location.search);
    const corridorParam = params.get('corridor');
    const corridorKey = resolveCorridorId(corridorParam);
    let initialFrom = els.startSelect.value;
    let initialTo = els.destSelect.value;

    if (corridorKey && DEMO.corridors && DEMO.corridors[corridorKey]) {
      const summary = DEMO.corridors[corridorKey].summary;
      initialFrom = summary.from.id;
      initialTo = summary.to.id;
      setSelection(initialFrom, initialTo);
    } else {
      const fromParam = params.get('from');
      const toParam = params.get('to');
      if (fromParam) setSelection(fromParam, initialTo);
      if (toParam) setSelection(els.startSelect.value, toParam);
      initialFrom = els.startSelect.value;
      initialTo = els.destSelect.value;
    }

    const initialCorridor = findCorridorId(initialFrom, initialTo);
    const initialFail = params.get('fail') === '1';

    syncChipsToSelection();
    setActiveTab('map');

    if (IS_FILE) {
      document.querySelectorAll('[data-portal-link]').forEach((link) => {
        link.href = `${API_ORIGIN}/admin`;
      });
    }

    loadJourney({
      from: initialFrom,
      to: initialTo,
      corridorId: initialCorridor || undefined,
      forceError: initialFail,
      scroll: false,
      focusOnError: initialFail
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ---------- Theme toggle (Dark / Light mode) ---------- */
(function initThemeToggle() {
  const STORAGE_KEY = 'transitx_theme';
  const btn = document.getElementById('themeToggle');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (btn) {
      btn.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));

  if (btn) {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEY, next);
      applyTheme(next);
    });
  }
})();

/* ---------- Interactive Kolkata Leaflet / OpenStreetMap ---------- */
(function initKolkataLeafletMap() {
  const HUB_COORDS = {
    howrah: [22.5839, 88.3426],
    'park-street': [22.5551, 88.3517],
    sealdah: [22.5677, 88.3712],
    saltlake: [22.5735, 88.4331],
    esplanade: [22.5646, 88.3522],
    ballygunge: [22.5262, 88.3656],
    newtown: [22.5744, 88.4795],
    airport: [22.6547, 88.4467],
    dakshineswar: [22.6550, 88.3578],
    jadavpur: [22.4989, 88.3714],
    maidan: [22.5499, 88.3490]
  };

  const MODE_COLORS = {
    metro: '#2f5e7a',
    train: '#4a5a75',
    bus: '#c85f3b',
    auto: '#d4962a',
    toto: '#2f6e53',
    rickshaw: '#6b5344',
    ferry: '#256b7a',
    walk: '#5f554c'
  };

  let map = null;
  let routeLayer = null;

  function ensureMap() {
    if (map) return map;
    const mapPanel = document.getElementById('mapPanel');
    const mapFrame = mapPanel && mapPanel.querySelector('.map-frame');
    if (!mapPanel || typeof L === 'undefined') return null;

    const leafletEl = document.createElement('div');
    leafletEl.id = 'kolkataLeafletMap';
    leafletEl.style.cssText = 'width:100%;height:380px;border-radius:10px;border:1px solid var(--line);margin-bottom:14px;z-index:1;';
    if (mapFrame) {
      mapPanel.insertBefore(leafletEl, mapFrame);
    } else {
      mapPanel.appendChild(leafletEl);
    }

    map = L.map('kolkataLeafletMap').setView([22.5726, 88.3639], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    routeLayer = L.layerGroup().addTo(map);
    return map;
  }

  function updateRoute(journey, alerts) {
    const m = ensureMap();
    if (!m || !routeLayer) return;
    routeLayer.clearLayers();

    const fromId = (journey && journey.from && journey.from.id) || 'howrah';
    const toId = (journey && journey.to && journey.to.id) || 'park-street';
    const startPt = HUB_COORDS[fromId] || [22.5839, 88.3426];
    const endPt = HUB_COORDS[toId] || [22.5551, 88.3517];
    const legs = (journey && Array.isArray(journey.legs) && journey.legs.length) ? journey.legs : [{ mode: 'metro', modeLabel: 'Route' }];

    const waypoints = [startPt];
    const isRerouted = Boolean(journey && journey.smartRerouted);
    if (legs.length > 1) {
      for (let i = 1; i < legs.length; i++) {
        const legLbl = `${legs[i].from || ''} ${legs[i].modeLabel || ''}`.toLowerCase();
        if (isRerouted && legLbl.includes('maidan')) {
          waypoints.push(HUB_COORDS.maidan);
        } else {
          const frac = i / legs.length;
          const jitter = ((i % 2 === 0 ? 1 : -1) * 0.003);
          waypoints.push([
            startPt[0] + (endPt[0] - startPt[0]) * frac + jitter,
            startPt[1] + (endPt[1] - startPt[1]) * frac - jitter
          ]);
        }
      }
    }
    waypoints.push(endPt);

    legs.forEach((leg, i) => {
      const p1 = waypoints[i];
      const p2 = waypoints[i + 1] || endPt;
      const color = MODE_COLORS[String(leg.mode || '').toLowerCase()] || '#c85f3b';
      const line = L.polyline([p1, p2], {
        color,
        weight: 6,
        opacity: 0.92,
        dashArray: leg.mode === 'walk' ? '6, 8' : null
      }).addTo(routeLayer);
      line.bindPopup(`<strong>${leg.modeLabel || leg.mode}</strong><br>${leg.durationMinutes || 0} min · ₹${leg.costInr || 0}`);
    });

    L.circleMarker(startPt, { radius: 8, color: '#ffffff', weight: 3, fillColor: '#2f6e53', fillOpacity: 1 })
      .addTo(routeLayer)
      .bindPopup(`<strong>Start:</strong> ${(journey.from && journey.from.name) || fromId}`);
    L.circleMarker(endPt, { radius: 8, color: '#ffffff', weight: 3, fillColor: '#c85f3b', fillOpacity: 1 })
      .addTo(routeLayer)
      .bindPopup(`<strong>Destination:</strong> ${(journey.to && journey.to.name) || toId}`);

    if (Array.isArray(alerts)) {
      alerts.some((a) => {
        if (String(a.severity || '').toLowerCase() === 'high') {
          L.circleMarker(HUB_COORDS['park-street'], { radius: 9, color: '#ffffff', weight: 2, fillColor: '#b82d27', fillOpacity: 0.95 })
            .addTo(routeLayer)
            .bindPopup(`<strong>Alert:</strong> ${a.title || 'Disruption'}`);
          return true;
        }
        return false;
      });
    }

    const bounds = L.latLngBounds(waypoints).pad(0.22);
    m.fitBounds(bounds);
    setTimeout(() => m.invalidateSize(), 80);
  }

  window.__updateLeafletRoute = updateRoute;
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => ensureMap(), 300);
    const mapTab = document.getElementById('mapTab');
    if (mapTab) {
      mapTab.addEventListener('click', () => {
        if (map) setTimeout(() => map.invalidateSize(), 80);
      });
    }
  });
})();
