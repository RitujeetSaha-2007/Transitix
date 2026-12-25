(function () {
  'use strict';

  const IS_FILE = window.location.protocol === 'file:';
  const API_ORIGIN = IS_FILE ? 'http://localhost:3000' : '';
  const API = `${API_ORIGIN}/api/admin`;
  const REQUEST_TIMEOUT_MS = 8000;
  const TOAST_MS = 4200;

  const $ = (id) => document.getElementById(id);

  const els = {
    adminBoot: $('adminBoot'),
    loginView: $('loginView'),
    loginNotice: $('loginNotice'),
    loginForm: $('loginForm'),
    loginUsername: $('loginUsername'),
    loginPassword: $('loginPassword'),
    loginError: $('loginError'),
    loginSubmitBtn: $('loginSubmitBtn'),
    loginSubmitLabel: $('loginSubmitLabel'),
    loginHint: $('loginHint'),

    consoleView: $('consoleView'),
    signOutBtn: $('signOutBtn'),
    addAlertBtn: $('addAlertBtn'),
    refreshBtn: $('refreshBtn'),
    refreshBtnLabel: $('refreshBtnLabel'),
    resetBtn: $('resetBtn'),
    consoleState: $('consoleState'),
    consoleContent: $('consoleContent'),
    signedInLine: $('signedInLine'),

    statCardPending: $('statCardPending'),
    statPending: $('statPending'),
    statPendingNote: $('statPendingNote'),
    statPublished: $('statPublished'),
    statPublishedNote: $('statPublishedNote'),
    statApproved: $('statApproved'),
    statApprovedNote: $('statApprovedNote'),
    statRejected: $('statRejected'),
    statRejectedNote: $('statRejectedNote'),

    adminTabs: document.querySelector('.admin-tabs'),
    pendingTab: $('pendingTab'),
    alertsTab: $('alertsTab'),
    historyTab: $('historyTab'),
    pendingTabCount: $('pendingTabCount'),
    alertsTabCount: $('alertsTabCount'),
    historyTabCount: $('historyTabCount'),
    pendingPanel: $('pendingPanel'),
    alertsPanel: $('alertsPanel'),
    historyPanel: $('historyPanel'),

    pendingCorridorFilter: $('pendingCorridorFilter'),
    alertsCorridorFilter: $('alertsCorridorFilter'),
    historyStatusFilter: $('historyStatusFilter'),
    pendingList: $('pendingList'),
    alertsList: $('alertsList'),
    historyList: $('historyList'),

    alertDialog: $('alertDialog'),
    alertForm: $('alertForm'),
    alertCloseBtn: $('alertCloseBtn'),
    alertCancelBtn: $('alertCancelBtn'),
    alertDialogEyebrow: $('alertDialogEyebrow'),
    alertDialogTitle: $('alertDialogTitle'),
    alertDialogDesc: $('alertDialogDesc'),
    alertCorridor: $('alertCorridor'),
    alertLocation: $('alertLocation'),
    alertTitle: $('alertTitle'),
    alertMessage: $('alertMessage'),
    alertImpact: $('alertImpact'),
    alertImpactField: $('alertImpactField'),
    alertImpactHint: $('alertImpactHint'),
    alertError: $('alertError'),
    alertSaveBtn: $('alertSaveBtn'),
    alertSaveLabel: $('alertSaveLabel'),

    reviewDialog: $('reviewDialog'),
    reviewForm: $('reviewForm'),
    reviewCloseBtn: $('reviewCloseBtn'),
    reviewCancelBtn: $('reviewCancelBtn'),
    reviewOriginal: $('reviewOriginal'),
    reviewRoute: $('reviewRoute'),
    reviewLocation: $('reviewLocation'),
    reviewTitle: $('reviewTitle'),
    reviewMessage: $('reviewMessage'),
    reviewError: $('reviewError'),
    reviewApproveBtn: $('reviewApproveBtn'),
    reviewApproveLabel: $('reviewApproveLabel'),

    rejectDialog: $('rejectDialog'),
    rejectForm: $('rejectForm'),
    rejectCloseBtn: $('rejectCloseBtn'),
    rejectCancelBtn: $('rejectCancelBtn'),
    rejectSummary: $('rejectSummary'),
    rejectReason: $('rejectReason'),
    rejectError: $('rejectError'),
    rejectSubmitBtn: $('rejectSubmitBtn'),
    rejectSubmitLabel: $('rejectSubmitLabel'),

    confirmDialog: $('confirmDialog'),
    confirmIcon: $('confirmIcon'),
    confirmTitle: $('confirmTitle'),
    confirmDesc: $('confirmDesc'),
    confirmError: $('confirmError'),
    confirmCancelBtn: $('confirmCancelBtn'),
    confirmActionBtn: $('confirmActionBtn'),
    confirmActionLabel: $('confirmActionLabel'),

    adminToast: $('adminToast'),
    adminToastText: $('adminToastText'),
    statusAnnouncer: $('statusAnnouncer'),

    /* New management sections */
    busesTab: $('busesTab'),
    metrosTab: $('metrosTab'),
    transportTab: $('transportTab'),
    mapTab2: $('mapTab2'),
    activitiesTab: $('activitiesTab'),
    busesTabCount: $('busesTabCount'),
    metrosTabCount: $('metrosTabCount'),
    transportTabCount: $('transportTabCount'),
    mapLocationsTabCount: $('mapLocationsTabCount'),
    activitiesTabCount: $('activitiesTabCount'),

    busPanel: $('busPanel'),
    metroPanel: $('metroPanel'),
    transportPanel: $('transportPanel'),
    mapPanel2: $('mapPanel2'),
    activitiesPanel: $('activitiesPanel'),

    busList: $('busList'),
    metroList: $('metroList'),
    transportList: $('transportList'),
    mapList: $('mapList'),
    activitiesList: $('activitiesList'),

    addBusBtn: $('addBusBtn'),
    addMetroBtn: $('addMetroBtn'),
    addTransportBtn: $('addTransportBtn'),
    addMapBtn: $('addMapBtn'),

    /* Bus dialog */
    busDialog: $('busDialog'),
    busForm: $('busForm'),
    busCloseBtn: $('busCloseBtn'),
    busDialogEyebrow: $('busDialogEyebrow'),
    busDialogTitle: $('busDialogTitle'),
    busDialogDesc: $('busDialogDesc'),
    busId: $('busId'),
    busNumber: $('busNumber'),
    busStart: $('busStart'),
    busDest: $('busDest'),
    busStops: $('busStops'),
    busSchedule: $('busSchedule'),
    busStatus: $('busStatus'),
    busError: $('busError'),
    busSaveBtn: $('busSaveBtn'),
    busCancelBtn: $('busCancelBtn'),
    busSaveLabel: $('busSaveLabel'),

    /* Metro dialog */
    metroDialog: $('metroDialog'),
    metroForm: $('metroForm'),
    metroCloseBtn: $('metroCloseBtn'),
    metroDialogEyebrow: $('metroDialogEyebrow'),
    metroDialogTitle: $('metroDialogTitle'),
    metroDialogDesc: $('metroDialogDesc'),
    metroId: $('metroId'),
    metroName: $('metroName'),
    metroStations: $('metroStations'),
    metroStatus: $('metroStatus'),
    metroError: $('metroError'),
    metroSaveBtn: $('metroSaveBtn'),
    metroCancelBtn: $('metroCancelBtn'),
    metroSaveLabel: $('metroSaveLabel'),

    /* Transport dialog */
    transportDialog: $('transportDialog'),
    transportForm: $('transportForm'),
    transportCloseBtn: $('transportCloseBtn'),
    transportDialogEyebrow: $('transportDialogEyebrow'),
    transportDialogTitle: $('transportDialogTitle'),
    transportDialogDesc: $('transportDialogDesc'),
    transportId: $('transportId'),
    transportType: $('transportType'),
    transportName: $('transportName'),
    transportRoute: $('transportRoute'),
    transportStatus: $('transportStatus'),
    transportError: $('transportError'),
    transportSaveBtn: $('transportSaveBtn'),
    transportCancelBtn: $('transportCancelBtn'),
    transportSaveLabel: $('transportSaveLabel'),

    /* Map dialog */
    mapDialog: $('mapDialog'),
    mapForm: $('mapForm'),
    mapCloseBtn: $('mapCloseBtn'),
    mapDialogEyebrow: $('mapDialogEyebrow'),
    mapDialogTitle: $('mapDialogTitle'),
    mapDialogDesc: $('mapDialogDesc'),
    mapId: $('mapId'),
    mapName: $('mapName'),
    mapType: $('mapType'),
    mapLat: $('mapLat'),
    mapLng: $('mapLng'),
    mapStatus: $('mapStatus'),
    mapError: $('mapError'),
    mapSaveBtn: $('mapSaveBtn'),
    mapCancelBtn: $('mapCancelBtn'),
    mapSaveLabel: $('mapSaveLabel')
  };

  const state = {
    authenticated: false,
    username: '',
    defaultLogin: false,
    data: null,
    loadingData: false,
    loginBusy: false,
    refreshBusy: false,
    actionBusy: false,
    activeTab: 'pending',
    pendingFilter: 'all',
    alertsFilter: 'all',
    historyFilter: 'all',
    lastLoadedAt: 0,
    lastAutoRefreshAt: 0,
    editingAlertId: null,
    alertBusy: false,
    alertIdleLabel: 'Publish alert',
    alertBusyLabel: 'Publishing…',
    reviewReportId: null,
    reviewBusy: false,
    rejectReportId: null,
    rejectBusy: false,
    confirmAction: null,
    confirmBusy: false,
    confirmLabels: { idle: 'Confirm', busy: 'Working…' },
    toastTimer: 0,

    /* Management section state */
    editingBusId: null,
    editingMetroId: null,
    editingTransportId: null,
    editingMapId: null,
    busBusy: false,
    metroBusy: false,
    transportBusy: false,
    mapBusy: false
  };

  const TABS = {
    pending: { tab: 'pendingTab', panel: 'pendingPanel' },
    alerts: { tab: 'alertsTab', panel: 'alertsPanel' },
    history: { tab: 'historyTab', panel: 'historyPanel' },
    buses: { tab: 'busesTab', panel: 'busPanel' },
    metros: { tab: 'metrosTab', panel: 'metroPanel' },
    transport: { tab: 'transportTab', panel: 'transportPanel' },
    map: { tab: 'mapTab2', panel: 'mapPanel2' },
    activities: { tab: 'activitiesTab', panel: 'activitiesPanel' }
  };

  /* ---------- Icons ---------- */

  const ICONS = {
    pin: '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="m6 6 12 12"/><path d="M18 6 6 18"/>',
    inbox: '<path d="M4 13h4l1.5 3h5L16 13h4"/><path d="M5.5 5h13l2 8v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-4l2-8Z"/>',
    shield: '<path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 9.6 4.1-1.2 7-5.2 7-9.6V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 2.4 17.1A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    waves: '<path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    road: '<path d="M4 21 8 3"/><path d="M20 21 16 3"/><path d="M12 5v2"/><path d="M12 11v2"/><path d="M12 17v2"/>',
    car: '<path d="M5 16V9l2-4h10l2 4v7"/><path d="M3 16h18"/><path d="M5 11h14"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 13h10l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    pencil: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-4"/><path d="M4 5v4h4"/><path d="M4 13a8 8 0 0 0 14.9 4"/><path d="M20 19v-4h-4"/>',
    bus: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 17h1"/><path d="M17 17h1"/><line x1="6" y1="7" x2="6" y2="17"/><line x1="18" y1="7" x2="18" y2="17"/>',
    metro: '<rect x="3" y="7" width="18" height="10" rx="2"/><line x1="6" y1="17" x2="6" y2="7"/><line x1="18" y1="17" x2="18" y2="7"/><line x1="12" y1="3" x2="12" y2="17"/>',
    train: '<path d="M2 18h16l2-4H4l2-4z"/><circle cx="5.5" cy="18" r="2"/><circle cx="14.5" cy="18" r="2"/>',
    map: '<polygon points="1 3 1 22 8 22 8 3 15 3 15 22 23 22 23 3"/><path d="M1 12h22"/><circle cx="12" cy="12" r="3"/>',
    location: '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    activity: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    stop: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/>',
    success: '<path d="m5 12 4 4L19 6"/>'
  };

  function icon(name, size = 14) {
    const body = ICONS[name] || ICONS.info;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function alertIconName(type) {
    const key = String(type || '').toLowerCase();
    if (key.includes('water') || key.includes('flood')) return 'waves';
    if (key.includes('pothole')) return 'road';
    if (key.includes('traffic') || key.includes('congestion') || key.includes('jam')) return 'car';
    if (key.includes('diversion') || key.includes('roadwork') || key.includes('construction')) return 'road';
    return 'alert';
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

  function cleanText(value, maxLength) {
    const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    return text.slice(0, maxLength);
  }

  function capitalize(value) {
    const text = String(value || '').trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  function toCount(value) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  function plural(count, one, many) {
    return `${count} ${count === 1 ? one : (many || `${one}s`)}`;
  }

  function portalUrl(path) {
    return `${API_ORIGIN}${path}`;
  }

  function relativeTime(iso) {
    const then = Date.parse(iso || '');
    if (!Number.isFinite(then)) return 'just now';
    const minutes = Math.floor(Math.max(0, Date.now() - then) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 14) return `${days} day${days === 1 ? '' : 's'} ago`;
    return new Date(then).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  function formatDateTime(iso) {
    const then = Date.parse(iso || '');
    if (!Number.isFinite(then)) return '';
    return new Date(then).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatClock(date) {
    try {
      return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    } catch (error) {
      return '';
    }
  }

  function timeTag(iso) {
    return `<time datetime="${esc(iso || '')}" title="${esc(formatDateTime(iso))}">${esc(relativeTime(iso))}</time>`;
  }

  /* ---------- Announcements, toast, errors ---------- */

  function announce(message) {
    if (!els.statusAnnouncer) return;
    els.statusAnnouncer.textContent = '';
    window.setTimeout(() => {
      els.statusAnnouncer.textContent = message;
    }, 30);
  }

  function showToast(message, tone) {
    if (!els.adminToast) return;
    els.adminToast.dataset.tone = tone === 'error' ? 'error' : (tone === 'info' ? 'info' : 'ok');
    els.adminToastText.textContent = message;
    els.adminToast.classList.remove('hidden');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      els.adminToast.classList.add('hidden');
    }, TOAST_MS);
  }

  function notify(message, tone) {
    showToast(message, tone || 'ok');
    announce(message);
  }

  function setFieldError(node, message) {
    if (!node) return;
    if (message) {
      node.textContent = message;
      node.classList.remove('hidden');
    } else {
      node.textContent = '';
      node.classList.add('hidden');
    }
  }

  function focusNode(node) {
    if (!node) return;
    window.requestAnimationFrame(() => {
      try {
        node.focus({ preventScroll: true });
      } catch (error) {
        try { node.focus(); } catch (focusError) { /* best effort */ }
      }
    });
  }

  /* ---------- API helper ---------- */

  async function apiRequest(path, options = {}) {
    const hasBody = options.body !== undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(`${API}${path}`, {
        method: options.method || 'GET',
        headers: {
          Accept: 'application/json',
          ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers || {})
        },
        body: hasBody ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store'
      });
    } catch (error) {
      const wrapped = new Error(
        error && error.name === 'AbortError'
          ? 'The demo server took too long to respond. Make sure it is running and try again.'
          : 'Could not reach the local demo server. Run npm start and open http://localhost:3000/admin.'
      );
      wrapped.network = true;
      throw wrapped;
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
      const info = payload && payload.error ? payload.error : {};
      const wrapped = new Error(
        info.message || `The server responded with ${response.status}. Please try again.`
      );
      wrapped.status = response.status;
      wrapped.code = info.code || '';
      wrapped.fields = info.fields || null;
      throw wrapped;
    }

    return payload || {};
  }

  /* ---------- Dialogs ---------- */

  const dialogReturnFocus = new Map();

  function openDialog(dialog, focusTarget) {
    if (!dialog || dialog.open) return;
    const active = document.activeElement;
    dialogReturnFocus.set(dialog, active && active !== document.body && typeof active.focus === 'function' ? active : null);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (focusTarget) focusNode(focusTarget);
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    }
    const previous = dialogReturnFocus.get(dialog);
    dialogReturnFocus.delete(dialog);
    if (previous && document.contains(previous) && typeof previous.focus === 'function') {
      window.setTimeout(() => {
        if (!document.contains(previous) || dialog.open) return;
        try { previous.focus({ preventScroll: true }); } catch (error) { /* best effort */ }
      }, 0);
    }
  }

  function openDialogCount() {
    return document.querySelectorAll('dialog[open]').length;
  }

  function closeAllDialogs() {
    document.querySelectorAll('dialog[open]').forEach((dialog) => {
      try { dialog.close(); } catch (error) { dialog.removeAttribute('open'); }
    });
    dialogReturnFocus.clear();
  }

  function focusActiveTabIfNeeded() {
    if (openDialogCount() > 0) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !document.contains(active);
    if (!lost) return;
    const tab = els[TABS[state.activeTab].tab];
    if (!tab) return;
    try { tab.focus({ preventScroll: true }); } catch (error) { try { tab.focus(); } catch (e) { /* best effort */ } }
  }

  /* ---------- Portal links ---------- */

  function bindRootLinks() {
    if (!IS_FILE) return;
    document.querySelectorAll('a[data-root-link]').forEach((link) => {
      const href = link.getAttribute('href') || '/';
      link.href = `${API_ORIGIN}${href.charAt(0) === '/' ? href : `/${href}`}`;
    });
  }

  /* ---------- Session: boot, sign in, sign out ---------- */

  function showLoginNotice(message) {
    if (!els.loginNotice) return;
    if (message) {
      els.loginNotice.textContent = message;
      els.loginNotice.classList.remove('hidden');
    } else {
      els.loginNotice.textContent = '';
      els.loginNotice.classList.add('hidden');
    }
  }

  function hideLoginNotice() {
    showLoginNotice('');
  }

  function showLogin(notice, options = {}) {
    els.consoleView.classList.add('hidden');
    els.loginView.classList.remove('hidden');
    els.signOutBtn.classList.add('hidden');
    els.loginHint.classList.toggle('hidden', !state.defaultLogin);
    setFieldError(els.loginError, '');
    setLoginBusy(false);
    if (notice) showLoginNotice(notice);
    else hideLoginNotice();
    if (options.focus) focusNode(els.loginUsername);
  }

  function showConsole() {
    els.loginView.classList.add('hidden');
    els.adminBoot.classList.add('hidden');
    els.consoleView.classList.remove('hidden');
    els.signOutBtn.classList.remove('hidden');
    hideLoginNotice();
    applyTabUi();
  }

  function resetSession(notice) {
    closeAllDialogs();
    state.authenticated = false;
    state.username = '';
    state.data = null;
    state.loadingData = false;
    state.editingAlertId = null;
    state.reviewReportId = null;
    state.rejectReportId = null;
    state.confirmAction = null;
    state.actionBusy = false;
    state.activeTab = 'pending';
    state.pendingFilter = 'all';
    state.alertsFilter = 'all';
    state.historyFilter = 'all';
    els.loginPassword.value = '';
    els.loginForm.classList.remove('hidden');
    showLogin(notice, { focus: true });
  }

  function handleUnauthorized() {
    resetSession('Your admin session expired. Sign in again to continue.');
    announce('Admin session expired. Please sign in again.');
  }

  function setLoginBusy(busy) {
    state.loginBusy = busy;
    els.loginSubmitBtn.disabled = busy;
    els.loginSubmitLabel.textContent = busy ? 'Signing in…' : 'Sign in';
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (state.loginBusy) return;

    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value;
    if (!username) {
      setFieldError(els.loginError, 'Enter the admin username.');
      try { els.loginUsername.focus({ preventScroll: true }); } catch (error) { els.loginUsername.focus(); }
      return;
    }
    if (!password) {
      setFieldError(els.loginError, 'Enter the admin password.');
      try { els.loginPassword.focus({ preventScroll: true }); } catch (error) { els.loginPassword.focus(); }
      return;
    }

    setFieldError(els.loginError, '');
    setLoginBusy(true);

    try {
      const result = await apiRequest('/login', { method: 'POST', body: { username, password } });
      state.authenticated = true;
      state.username = result.username || username;
      state.data = null;
      state.lastLoadedAt = 0;
      state.activeTab = 'pending';
      els.loginPassword.value = '';
      hideLoginNotice();
      showConsole();
      setLoginBusy(false);
      announce('Signed in to the admin console.');
      await loadData();
    } catch (error) {
      if (error.status === 401 || error.status === 429) {
        els.loginPassword.value = '';
        try { els.loginPassword.focus({ preventScroll: true }); } catch (focusError) { els.loginPassword.focus(); }
      }
      setFieldError(els.loginError, error.message);
      announce(error.message);
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    if (state.signOutBusy) return;
    state.signOutBusy = true;
    els.signOutBtn.disabled = true;
    try {
      await apiRequest('/logout', { method: 'POST' });
    } catch (error) {
      // Clear the local console view even if the network call fails.
    } finally {
      state.signOutBusy = false;
      els.signOutBtn.disabled = false;
    }
    resetSession('You have been signed out. Sign in again to review reports.');
    notify('Signed out of the admin console.', 'info');
  }

  async function boot() {
    bindRootLinks();
    try {
      const session = await apiRequest('/session');
      state.defaultLogin = session.defaultLogin === true;
      if (session.authenticated) {
        state.authenticated = true;
        state.username = session.username || 'admin';
        showConsole();
        els.adminBoot.classList.add('hidden');
        await loadData();
      } else {
        els.adminBoot.classList.add('hidden');
        showLogin();
      }
    } catch (error) {
      state.defaultLogin = false;
      els.adminBoot.classList.add('hidden');
      showLogin(error.message);
    }
  }

  /* ---------- Loading & rendering admin data ---------- */

  function setRefreshBusy(busy) {
    state.refreshBusy = busy;
    els.refreshBtn.disabled = busy;
    els.refreshBtn.classList.toggle('is-busy', busy);
    els.refreshBtnLabel.textContent = busy ? 'Refreshing…' : 'Refresh';
  }

  async function loadData(options = {}) {
    if (state.loadingData) return false;
    state.loadingData = true;
    if (!state.data) renderConsoleState('loading');
    setRefreshBusy(true);

    try {
      const payload = await apiRequest('/data');
      state.data = payload;
      state.authenticated = true;
      if (payload.username) state.username = payload.username;
      state.lastLoadedAt = Date.now();
      renderAll();
      return true;
    } catch (error) {
      if (error && error.status === 401) {
        handleUnauthorized();
        return false;
      }
      if (!state.data) {
        renderConsoleState('error', error.message);
      } else if (!options.quiet) {
        notify(`Could not refresh: ${error.message}`, 'error');
      }
      return false;
    } finally {
      state.loadingData = false;
      setRefreshBusy(false);
    }
  }

  function renderConsoleState(kind, message) {
    els.consoleContent.classList.add('hidden');
    els.consoleState.classList.remove('hidden');
    if (kind === 'loading') {
      els.consoleState.setAttribute('role', 'status');
      els.consoleState.innerHTML = `
        <span class="admin-spinner" aria-hidden="true"></span>
        <h3>Loading the admin console…</h3>
        <p>Fetching pending reports and published alerts from the local server.</p>`;
      return;
    }
    els.consoleState.setAttribute('role', 'alert');
    els.consoleState.innerHTML = `
      <span class="admin-empty-icon" aria-hidden="true">${icon('alert', 20)}</span>
      <h3>Could not load the admin console</h3>
      <p>${esc(message || 'The local server did not answer. Make sure it is running and try again.')}</p>
      <button type="button" class="btn-primary admin-action" id="consoleRetryBtn">Try again</button>`;
  }

  function renderAll() {
    if (!state.data) return;
    els.consoleState.classList.add('hidden');
    els.consoleContent.classList.remove('hidden');
    populateFilters();
    renderSignedIn();
    renderStats();
    renderTabCounts();
    applyTabUi();
    renderPending();
    renderAlerts();
    renderHistory();
    renderBuses();
    renderMetros();
    renderTransport();
    renderMapLocations();
    renderActivities();
  }

  function fillCorridorSelect(select, wanted) {
    if (!select) return 'all';
    const corridors = (state.data && state.data.corridors) || [];
    const value = wanted === 'all' || corridors.some((c) => c.id === wanted) ? wanted : 'all';
    select.innerHTML = `<option value="all">All routes (${corridors.length})</option>` +
      corridors.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('');
    select.value = value;
    return value;
  }

  function populateFilters() {
    state.pendingFilter = fillCorridorSelect(els.pendingCorridorFilter, state.pendingFilter);
    state.alertsFilter = fillCorridorSelect(els.alertsCorridorFilter, state.alertsFilter);
    if (els.historyStatusFilter) {
      state.historyFilter = ['all', 'approved', 'rejected', 'pending'].includes(state.historyFilter)
        ? state.historyFilter
        : 'all';
      els.historyStatusFilter.value = state.historyFilter;
    }
  }

  function corridorLabelFor(id) {
    const corridors = (state.data && state.data.corridors) || [];
    const found = corridors.find((c) => c.id === id);
    return found ? found.label : (id || 'Route');
  }

  function renderSignedIn() {
    const when = new Date(state.lastLoadedAt || Date.now());
    els.signedInLine.innerHTML = `
      <span class="sync-dot" aria-hidden="true"></span>
      <span>Signed in as <strong>${esc(state.username || 'admin')}</strong></span>
      <span>Last synced ${esc(formatClock(when))}</span>`;
  }

  function renderStats() {
    const stats = state.data.stats || {};
    const pending = toCount(stats.pending);
    const published = toCount(stats.published);
    const sample = toCount(stats.sample);
    const admin = toCount(stats.admin);
    const live = toCount(stats.reportsLive);
    const approved = toCount(stats.approved);
    const rejected = toCount(stats.rejected);

    els.statPending.textContent = String(pending);
    els.statPendingNote.textContent = pending
      ? `${plural(pending, 'report')} waiting for a decision`
      : 'All caught up - nothing waiting';
    els.statCardPending.classList.toggle('is-attention', pending > 0);

    els.statPublished.textContent = String(published);
    els.statPublishedNote.textContent = `${sample} sample · ${admin} admin · ${live} verified`;

    els.statApproved.textContent = String(approved);
    els.statApprovedNote.textContent = live
      ? `${plural(live, 'verified report')} live below alerts`
      : (approved ? 'Approved, but no verified alert is live' : 'Verified reports posted below alerts');

    els.statRejected.textContent = String(rejected);
    els.statRejectedNote.textContent = rejected ? 'Reviewed and not published' : 'Nothing rejected';
  }

  function renderTabCounts() {
    const stats = state.data.stats || {};
    const reports = state.data.reports || [];
    els.pendingTabCount.textContent = String(toCount(stats.pending));
    els.alertsTabCount.textContent = String(toCount(stats.published));
    els.historyTabCount.textContent = String(reports.length);
    els.busesTabCount.textContent = String((state.data.buses || []).length);
    els.metrosTabCount.textContent = String((state.data.metros || []).length);
    els.transportTabCount.textContent = String((state.data.transport || []).length);
    els.mapLocationsTabCount.textContent = String((state.data.mapLocations || []).length);
    els.activitiesTabCount.textContent = String((state.data.activities || []).length);
  }

  /* ---------- Tabs ---------- */

  function applyTabUi() {
    Object.keys(TABS).forEach((key) => {
      const tab = els[TABS[key].tab];
      const panel = els[TABS[key].panel];
      if (!tab || !panel) return;
      const selected = key === state.activeTab;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
      panel.classList.toggle('hidden', !selected);
    });
  }

  function setTab(key, options = {}) {
    if (!TABS[key]) return;
    state.activeTab = key;
    applyTabUi();
    if (options.focus) focusNode(els[TABS[key].tab]);
  }

  function handleTabKeydown(event) {
    const keys = ['pending', 'alerts', 'history', 'buses', 'metros', 'transport', 'map', 'activities'];
    const current = keys.indexOf(state.activeTab);
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % keys.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + keys.length) % keys.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = keys.length - 1;
    else return;
    event.preventDefault();
    setTab(keys[next], { focus: true });
  }

  /* ---------- Empty states ---------- */

  function emptyState(options) {
    const iconName = options.icon || 'inbox';
    const toneClass = options.tone === 'ok' ? ' is-ok' : '';
    const action = options.actionLabel
      ? `<button type="button" class="btn-mini btn-mini-accent" ${options.actionAttrs || ''}>${esc(options.actionLabel)}</button>`
      : '';
    return `
      <div class="admin-empty">
        <span class="admin-empty-icon${toneClass}" aria-hidden="true">${icon(iconName, 20)}</span>
        <h4>${esc(options.title || 'Nothing here yet')}</h4>
        <p>${esc(options.desc || '')}</p>
        ${action}
      </div>`;
  }

  /* ---------- Pending reports ---------- */

  function pendingCard(report) {
    const sev = ['high', 'medium', 'low'].includes(report.severity) ? report.severity : '';
    const sevLabel = report.severityLabel || capitalize(report.severity || '');
    const route = report.corridorLabel || corridorLabelFor(report.corridorId);
    const noteBlock = report.details
      ? `<p class="review-details"><span>Commuter's note</span>${esc(report.details)}</p>`
      : (report.message ? `<p class="review-message">${esc(report.message)}</p>` : '');
    const previewHref = portalUrl(`/?corridor=${encodeURIComponent(report.corridorId)}`);

    return `
      <article class="review-card" data-severity="${esc(sev)}" data-report-id="${esc(report.id)}">
        <div class="review-head">
          <div class="review-title-wrap">
            <span class="review-icon" aria-hidden="true">${icon(alertIconName(report.type), 18)}</span>
            <div class="review-title-block">
              <div class="review-pills">
                <span class="pill status-pill" data-status="pending">Pending review</span>
                ${sevLabel ? `<span class="pill severity-pill">${esc(sevLabel)}</span>` : ''}
              </div>
              <h4 class="review-title">${esc(report.title || 'Road problem reported')}</h4>
              <p class="review-route">${esc(route)}</p>
            </div>
          </div>
          <span class="review-ticket">Ticket #${esc(report.ticket || '-')}</span>
        </div>
        <p class="review-location">${icon('pin', 12)}<span>${esc(report.location || 'Location not given')}</span></p>
        ${noteBlock}
        <div class="review-meta">
          <span class="review-meta-time">${icon('clock', 12)} Submitted ${timeTag(report.createdAt)}</span>
          <a class="review-preview" href="${esc(previewHref)}" target="_blank" rel="noopener">Preview on commuter portal ${icon('external', 11)}</a>
        </div>
        <div class="review-actions">
          <button type="button" class="btn-mini btn-mini-danger" data-action="reject" data-id="${esc(report.id)}">Reject</button>
          <button type="button" class="btn-mini btn-mini-accent" data-action="review" data-id="${esc(report.id)}">Edit &amp; review</button>
          <button type="button" class="btn-mini btn-mini-primary" data-action="approve" data-id="${esc(report.id)}"><span class="btn-label">Approve &amp; post</span></button>
        </div>
      </article>`;
  }

  function renderPending() {
    const all = (state.data.reports || []).filter((report) => report.status === 'pending');
    const corridor = (state.data.corridors || []).find((c) => c.id === state.pendingFilter);
    const list = state.pendingFilter === 'all'
      ? all
      : all.filter((report) => report.corridorId === state.pendingFilter);

    if (!all.length) {
      els.pendingList.innerHTML = emptyState({
        icon: 'shield',
        tone: 'ok',
        title: 'No reports waiting for review',
        desc: 'You are all caught up. New commuter reports appear here and stay hidden from the commuter portal until you approve them.',
        actionLabel: 'View published alerts',
        actionAttrs: 'data-goto-tab="alerts"'
      });
      return;
    }

    if (!list.length) {
      els.pendingList.innerHTML = emptyState({
        icon: 'inbox',
        title: 'Nothing pending for this route',
        desc: `No reports are waiting on ${corridor ? corridor.label : 'this route'}. Switch to All routes to see ${plural(all.length, 'pending report')}.`,
        actionLabel: 'Show all routes',
        actionAttrs: 'data-action="clear-pending-filter"'
      });
      return;
    }

    const note = state.pendingFilter !== 'all' && corridor
      ? `<p class="admin-list-note">Showing ${list.length} of ${all.length} pending reports · ${esc(corridor.label)}</p>`
      : '';
    els.pendingList.innerHTML = note + list.map(pendingCard).join('');
  }

  /* ---------- Published alerts ---------- */

  function adminAlertCard(alert) {
    const source = ['sample', 'admin', 'report'].includes(alert.source) ? alert.source : 'admin';
    const sevLabel = alert.severityLabel || capitalize(alert.severity || '');
    const title = alert.title || 'Disruption alert';
    const sourcePill = source === 'sample'
      ? '<span class="pill source-pill" data-source="sample">Sample</span>'
      : source === 'report'
        ? `<span class="pill report-pill">${icon('check', 11)}Verified report</span>`
        : '<span class="pill source-pill" data-source="admin">Admin alert</span>';
    const impact = alert.impact && source !== 'report'
      ? `<p class="admin-alert-impact">${icon('info', 11)}<span>${esc(alert.impact)}</span></p>`
      : '';

    const metaBits = [];
    metaBits.push(`<span>Route: <strong>${esc(alert.corridorLabel || corridorLabelFor(alert.corridorId))}</strong></span>`);
    if (alert.ticket) metaBits.push(`<span>Ticket <strong>#${esc(alert.ticket)}</strong></span>`);
    if (source === 'sample') {
      metaBits.push(`<span>Seeded ${timeTag(alert.publishedAt || alert.createdAt)}</span>`);
    } else {
      metaBits.push(`<span>Published ${timeTag(alert.publishedAt || alert.createdAt)}</span>`);
      if (alert.updatedAt && alert.publishedAt && alert.updatedAt !== alert.publishedAt) {
        metaBits.push(`<span>Edited ${timeTag(alert.updatedAt)}</span>`);
      }
    }

    return `
      <article class="admin-alert-card" data-source="${esc(source)}" data-alert-id="${esc(alert.id)}">
        <span class="admin-alert-icon" aria-hidden="true">${icon(alertIconName(alert.type), 17)}</span>
        <div class="admin-alert-body">
          <div class="admin-alert-top">
            <h4 class="admin-alert-title">${esc(title)}</h4>
            <div class="admin-alert-badges">
              ${sourcePill}
              ${sevLabel ? `<span class="pill severity-pill">${esc(sevLabel)}</span>` : ''}
            </div>
          </div>
          ${alert.location ? `<p class="admin-alert-location">${icon('pin', 11)}<span>${esc(alert.location)}</span></p>` : ''}
          ${alert.message ? `<p class="admin-alert-message">${esc(alert.message)}</p>` : ''}
          ${impact}
          <p class="admin-alert-meta">${metaBits.join(' · ')}</p>
        </div>
        <div class="admin-alert-actions">
          <button type="button" class="btn-mini btn-mini-accent" data-action="edit-alert" data-id="${esc(alert.id)}" aria-label="Edit alert: ${esc(title)}">${icon('pencil', 12)}<span>Edit</span></button>
          <button type="button" class="btn-mini btn-mini-danger" data-action="delete-alert" data-id="${esc(alert.id)}" aria-label="Delete alert: ${esc(title)}">${icon('trash', 12)}<span>Delete</span></button>
        </div>
      </article>`;
  }

  function renderAlerts() {
    const all = state.data.alerts || [];
    const corridor = (state.data.corridors || []).find((c) => c.id === state.alertsFilter);
    const list = state.alertsFilter === 'all'
      ? all
      : all.filter((alert) => alert.corridorId === state.alertsFilter);

    if (!all.length) {
      els.alertsList.innerHTML = emptyState({
        icon: 'inbox',
        title: 'No published alerts',
        desc: 'There are no alerts on the commuter portal right now. Add one, or reset the demo data to restore the original sample alerts.',
        actionLabel: 'Add alert',
        actionAttrs: 'data-action="add-alert"'
      });
      return;
    }

    if (!list.length) {
      els.alertsList.innerHTML = emptyState({
        icon: 'inbox',
        title: 'No alerts on this route',
        desc: `There are no published alerts for ${corridor ? corridor.label : 'this route'} right now. Add one, or switch back to All routes.`,
        actionLabel: 'Show all routes',
        actionAttrs: 'data-action="clear-alerts-filter"'
      });
      return;
    }

    const note = state.alertsFilter !== 'all' && corridor
      ? `<p class="admin-list-note">Showing ${list.length} of ${all.length} published alerts · ${esc(corridor.label)}</p>`
      : '';
    els.alertsList.innerHTML = note + list.map(adminAlertCard).join('');
  }

  /* ---------- Report history ---------- */

  function historyRow(report) {
    const status = ['approved', 'rejected', 'pending'].includes(report.status) ? report.status : 'pending';
    const statusLabel = status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending';
    const statusIcon = status === 'approved' ? 'check' : status === 'rejected' ? 'x' : 'clock';
    const route = report.corridorLabel || corridorLabelFor(report.corridorId);
    const reviewedAt = report.reviewedAt || report.createdAt;

    let decision = `Submitted ${timeTag(report.createdAt)}`;
    if (status === 'approved') {
      decision = `Approved ${timeTag(reviewedAt)}${report.reviewedBy ? ` by ${esc(report.reviewedBy)}` : ''}`;
    } else if (status === 'rejected') {
      decision = `Rejected ${timeTag(reviewedAt)}${report.reviewedBy ? ` by ${esc(report.reviewedBy)}` : ''}`;
    }

    const reason = status === 'rejected' && report.rejectReason
      ? `<p class="history-note"><strong>Internal reason:</strong> ${esc(report.rejectReason)}</p>`
      : '';
    const link = status === 'approved' && report.alertId
      ? `<a class="history-link" href="${esc(portalUrl(`/?corridor=${encodeURIComponent(report.corridorId)}`))}" target="_blank" rel="noopener">View live alert ${icon('external', 10)}</a>`
      : '';

    return `
      <article class="history-row" data-status="${esc(status)}" data-report-id="${esc(report.id)}">
        <span class="history-icon" aria-hidden="true">${icon(statusIcon, 15)}</span>
        <div class="history-main">
          <div class="history-line">
            <span class="pill status-pill" data-status="${esc(status)}">${esc(statusLabel)}</span>
            <h4 class="history-title">${esc(report.title || 'Road problem reported')}</h4>
          </div>
          <p class="history-sub">${esc(report.location || 'Location not given')} · ${esc(route)}</p>
          <p class="history-sub">Ticket <span class="ticket-code">#${esc(report.ticket || '-')}</span> · ${decision}</p>
          ${reason}
        </div>
        ${link ? `<div class="history-side">${link}</div>` : ''}
      </article>`;
  }

  function renderHistory() {
    const all = state.data.reports || [];
    const filter = state.historyFilter;
    const list = filter === 'all' ? all : all.filter((report) => report.status === filter);

    if (!all.length) {
      els.historyList.innerHTML = emptyState({
        icon: 'clock',
        title: 'No reports yet',
        desc: 'When commuters send reports, every one is listed here with its review decision.'
      });
      return;
    }

    if (!list.length) {
      const label = filter === 'approved' ? 'approved' : (filter === 'rejected' ? 'rejected' : 'pending');
      els.historyList.innerHTML = emptyState({
        icon: 'inbox',
        title: `No ${label} reports`,
        desc: `There are no ${label} reports right now. Switch to All reports to see the full history.`,
        actionLabel: 'Show all reports',
        actionAttrs: 'data-action="clear-history-filter"'
      });
      return;
    }

    els.historyList.innerHTML = list.map(historyRow).join('');
  }

  /* ---------- Management section renderers ---------- */

  function busCard(bus) {
    const status = bus.status || 'active';
    const stops = Array.isArray(bus.stops) ? bus.stops.join(', ') : (bus.stops || '');
    return `
      <article class="transport-card" data-item-id="${esc(bus.id)}" data-collection="buses">
        <div class="transport-head">
          <span class="transport-icon" aria-hidden="true">${icon('bus', 16)}</span>
          <div class="transport-info">
            <h4 class="transport-title">${esc(bus.number || 'Bus')}</h4>
            <p class="transport-sub">${esc(bus.start || '')} → ${esc(bus.destination || '')}</p>
          </div>
          <span class="pill status-pill" data-status="${esc(status)}">${esc(capitalize(status))}</span>
        </div>
        ${stops ? `<p class="transport-detail">${icon('stop', 11)}<span>${esc(stops)}</span></p>` : ''}
        ${bus.schedule ? `<p class="transport-detail">${icon('clock', 11)}<span>${esc(bus.schedule)}</span></p>` : ''}
        <div class="transport-actions">
          <button type="button" class="btn-mini btn-mini-accent" data-action="edit-bus" data-id="${esc(bus.id)}">${icon('pencil', 11)}<span>Edit</span></button>
          <button type="button" class="btn-mini btn-mini-danger" data-action="delete-bus" data-id="${esc(bus.id)}">${icon('trash', 11)}<span>Delete</span></button>
        </div>
      </article>`;
  }

  function metroCard(metro) {
    const status = metro.status || 'active';
    const stations = Array.isArray(metro.stations) ? metro.stations.join(', ') : (metro.stations || '');
    return `
      <article class="transport-card" data-item-id="${esc(metro.id)}" data-collection="metros">
        <div class="transport-head">
          <span class="transport-icon" aria-hidden="true">${icon('metro', 16)}</span>
          <div class="transport-info">
            <h4 class="transport-title">${esc(metro.name || 'Metro')}</h4>
            <p class="transport-sub">${esc(stations)}</p>
          </div>
          <span class="pill status-pill" data-status="${esc(status)}">${esc(capitalize(status))}</span>
        </div>
        <div class="transport-actions">
          <button type="button" class="btn-mini btn-mini-accent" data-action="edit-metro" data-id="${esc(metro.id)}">${icon('pencil', 11)}<span>Edit</span></button>
          <button type="button" class="btn-mini btn-mini-danger" data-action="delete-metro" data-id="${esc(metro.id)}">${icon('trash', 11)}<span>Delete</span></button>
        </div>
      </article>`;
  }

  function transportCard(item) {
    const status = item.status || 'active';
    const typeIcon = item.type === 'ferry' ? 'waves' : (item.type === 'train' || item.type === 'suburban') ? 'train' : 'alert';
    return `
      <article class="transport-card" data-item-id="${esc(item.id)}" data-collection="transport">
        <div class="transport-head">
          <span class="transport-icon" aria-hidden="true">${icon(typeIcon, 16)}</span>
          <div class="transport-info">
            <h4 class="transport-title">${esc(item.name || 'Transport')}</h4>
            <p class="transport-sub">${esc(item.type || '')} · ${esc(item.route || '')}</p>
          </div>
          <span class="pill status-pill" data-status="${esc(status)}">${esc(capitalize(status))}</span>
        </div>
        <div class="transport-actions">
          <button type="button" class="btn-mini btn-mini-accent" data-action="edit-transport" data-id="${esc(item.id)}">${icon('pencil', 11)}<span>Edit</span></button>
          <button type="button" class="btn-mini btn-mini-danger" data-action="delete-transport" data-id="${esc(item.id)}">${icon('trash', 11)}<span>Delete</span></button>
        </div>
      </article>`;
  }

  function mapCard(loc) {
    const status = loc.status || 'active';
    return `
      <article class="transport-card" data-item-id="${esc(loc.id)}" data-collection="mapLocations">
        <div class="transport-head">
          <span class="transport-icon" aria-hidden="true">${icon('location', 16)}</span>
          <div class="transport-info">
            <h4 class="transport-title">${esc(loc.name || 'Location')}</h4>
            <p class="transport-sub">${esc(loc.type || '')} · ${esc(loc.lat)}, ${esc(loc.lng)}</p>
          </div>
          <span class="pill status-pill" data-status="${esc(status)}">${esc(capitalize(status))}</span>
        </div>
        <div class="transport-actions">
          <button type="button" class="btn-mini btn-mini-accent" data-action="edit-map" data-id="${esc(loc.id)}">${icon('pencil', 11)}<span>Edit</span></button>
          <button type="button" class="btn-mini btn-mini-danger" data-action="delete-map" data-id="${esc(loc.id)}">${icon('trash', 11)}<span>Delete</span></button>
        </div>
      </article>`;
  }

  function activityRow(activity) {
    const actionIcon = activity.action === 'create' ? 'success' : (activity.action === 'delete' ? 'trash' : 'pencil');
    return `
      <article class="history-row" data-item-id="${esc(activity.id)}">
        <span class="history-icon" aria-hidden="true">${icon(actionIcon, 15)}</span>
        <div class="history-main">
          <div class="history-line">
            <span class="pill status-pill" data-status="${esc(activity.action)}">${esc(capitalize(activity.action))}</span>
            <h4 class="history-title">${esc(activity.collection || 'System')}</h4>
          </div>
          <p class="history-sub">Item ${esc(activity.itemId || '-')} · by ${esc(activity.username || 'admin')}</p>
          <p class="history-sub">${timeTag(activity.createdAt)}</p>
        </div>
      </article>`;
  }

  function decorateGenericItem(item) {
    return item && typeof item === 'object' ? { ...item } : {};
  }

  function renderBuses() {
    const all = (state.data.buses || []).map(decorateGenericItem);
    const list = all;
    if (!list.length) {
      els.busList.innerHTML = emptyState({
        icon: 'bus',
        title: 'No buses',
        desc: 'No buses have been added yet. Add a bus to make it appear in the commuter portal.',
        actionLabel: 'Add bus',
        actionAttrs: 'data-action="add-bus"'
      });
      return;
    }
    els.busList.innerHTML = list.map(busCard).join('');
  }

  function renderMetros() {
    const all = (state.data.metros || []).map(decorateGenericItem);
    if (!all.length) {
      els.metroList.innerHTML = emptyState({
        icon: 'metro',
        title: 'No metro routes',
        desc: 'No metro routes have been added yet. Add a metro route to make it appear in the commuter portal.',
        actionLabel: 'Add metro',
        actionAttrs: 'data-action="add-metro"'
      });
      return;
    }
    els.metroList.innerHTML = all.map(metroCard).join('');
  }

  function renderTransport() {
    const all = (state.data.transport || []).map(decorateGenericItem);
    if (!all.length) {
      els.transportList.innerHTML = emptyState({
        icon: 'alert',
        title: 'No other transport',
        desc: 'No other transport routes have been added yet.',
        actionLabel: 'Add transport',
        actionAttrs: 'data-action="add-transport"'
      });
      return;
    }
    els.transportList.innerHTML = all.map(transportCard).join('');
  }

  function renderMapLocations() {
    const all = (state.data.mapLocations || []).map(decorateGenericItem);
    if (!all.length) {
      els.mapList.innerHTML = emptyState({
        icon: 'location',
        title: 'No map locations',
        desc: 'No map locations have been added yet.',
        actionLabel: 'Add location',
        actionAttrs: 'data-action="add-map"'
      });
      return;
    }
    els.mapList.innerHTML = all.map(mapCard).join('');
  }

  function renderActivities() {
    const all = (state.data.activities || []).slice(0, 50);
    if (!all.length) {
      els.activitiesList.innerHTML = emptyState({
        icon: 'activity',
        title: 'No activities',
        desc: 'Administrative actions will appear here.'
      });
      return;
    }
    els.activitiesList.innerHTML = all.map(activityRow).join('');
  }

  /* ---------- Lookups & form helpers ---------- */

  function findReport(reportId) {
    const reports = (state.data && state.data.reports) || [];
    return reports.find((report) => report.id === reportId) || null;
  }

  function findPendingReport(reportId) {
    const report = findReport(reportId);
    return report && report.status === 'pending' ? report : null;
  }

  function findAlert(alertId) {
    const alerts = (state.data && state.data.alerts) || [];
    return alerts.find((alert) => alert.id === alertId) || null;
  }

  function setRadioIn(form, name, value) {
    const inputs = Array.from(form.querySelectorAll(`input[name="${name}"]`));
    if (!inputs.length) return;
    let matched = false;
    inputs.forEach((input) => {
      const on = !matched && input.value === value;
      input.checked = on;
      if (on) matched = true;
    });
    if (!matched) inputs[0].checked = true;
  }

  function readRadio(form, name) {
    const checked = form.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : '';
  }

  function focusInputNow(node) {
    if (!node) return;
    try { node.focus({ preventScroll: true }); } catch (error) { try { node.focus(); } catch (e) { /* best effort */ } }
  }

  /* ---------- Add / edit alert dialog ---------- */

  function populateAlertCorridorSelect(selectedId) {
    const corridors = (state.data && state.data.corridors) || [];
    const wanted = corridors.some((c) => c.id === selectedId)
      ? selectedId
      : (corridors[0] ? corridors[0].id : '');
    els.alertCorridor.innerHTML = corridors
      .map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`)
      .join('');
    els.alertCorridor.value = wanted;
  }

  function setAlertBusy(busy) {
    state.alertBusy = busy;
    els.alertSaveBtn.disabled = busy;
    els.alertCancelBtn.disabled = busy;
    els.alertCloseBtn.disabled = busy;
    els.alertSaveLabel.textContent = busy ? state.alertBusyLabel : state.alertIdleLabel;
  }

  function openAddAlertDialog() {
    if (!state.data) return;
    state.editingAlertId = null;
    state.alertIdleLabel = 'Publish alert';
    state.alertBusyLabel = 'Publishing…';
    els.alertDialogEyebrow.textContent = 'Publish an alert';
    els.alertDialogTitle.textContent = 'Add disruption alert';
    els.alertDialogDesc.textContent = 'This alert appears under Disruption alerts on the commuter portal for the selected route as soon as you save.';
    els.alertSaveLabel.textContent = state.alertIdleLabel;
    els.alertForm.reset();
    els.alertCorridor.disabled = false;
    const preferred = state.alertsFilter !== 'all'
      ? state.alertsFilter
      : (state.data.corridors[0] ? state.data.corridors[0].id : '');
    populateAlertCorridorSelect(preferred);
    els.alertImpactField.classList.remove('hidden');
    els.alertImpactHint.textContent = 'Shown as the small note under the message on the commuter portal.';
    setFieldError(els.alertError, '');
    openDialog(els.alertDialog, els.alertLocation);
  }

  function openEditAlertDialog(alertId) {
    const alert = findAlert(alertId);
    if (!alert) {
      notify('That alert is no longer available. Refreshing the console.', 'error');
      loadData({ silent: true });
      return;
    }
    state.editingAlertId = alert.id;
    state.alertIdleLabel = 'Save changes';
    state.alertBusyLabel = 'Saving…';
    els.alertDialogEyebrow.textContent = 'Edit published alert';
    els.alertDialogTitle.textContent = 'Edit disruption alert';
    els.alertDialogDesc.textContent = 'Changes go live on the commuter portal for this route as soon as you save.';
    els.alertSaveLabel.textContent = state.alertIdleLabel;
    els.alertForm.reset();
    populateAlertCorridorSelect(alert.corridorId);
    els.alertCorridor.disabled = true;
    setRadioIn(els.alertForm, 'alertType', alert.type);
    setRadioIn(els.alertForm, 'alertSeverity', alert.severity);
    els.alertLocation.value = alert.location || '';
    els.alertTitle.value = alert.title || '';
    els.alertMessage.value = alert.message || '';
    els.alertImpact.value = alert.impact || '';
    const isReportAlert = alert.source === 'report';
    els.alertImpactField.classList.toggle('hidden', isReportAlert);
    els.alertImpactHint.textContent = isReportAlert
      ? ''
      : 'Shown as the small note under the message on the commuter portal.';
    setFieldError(els.alertError, '');
    openDialog(els.alertDialog, els.alertLocation);
  }

  async function handleAlertSubmit(event) {
    event.preventDefault();
    if (state.alertBusy) return;

    const editingId = state.editingAlertId;
    const corridorId = els.alertCorridor.value;
    const type = readRadio(els.alertForm, 'alertType') || 'other';
    const severity = readRadio(els.alertForm, 'alertSeverity') || 'medium';
    const location = cleanText(els.alertLocation.value, 80);
    const title = cleanText(els.alertTitle.value, 80);
    const message = cleanText(els.alertMessage.value, 240);
    const impact = cleanText(els.alertImpact.value, 140);

    if (!editingId && !corridorId) {
      setFieldError(els.alertError, 'Choose a route for this alert.');
      focusInputNow(els.alertCorridor);
      return;
    }
    if (location.length < 3) {
      setFieldError(els.alertError, 'Add a street, stop, or landmark with at least 3 characters.');
      focusInputNow(els.alertLocation);
      return;
    }

    setFieldError(els.alertError, '');
    setAlertBusy(true);

    try {
      const fields = { type, severity, location, title, message, impact };
      if (editingId) {
        const result = await apiRequest(`/alerts/${encodeURIComponent(editingId)}`, { method: 'PUT', body: fields });
        closeDialog(els.alertDialog);
        notify(result.message || 'Alert changes saved and live on the commuter portal.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      } else {
        const result = await apiRequest('/alerts', { method: 'POST', body: { corridorId, ...fields } });
        closeDialog(els.alertDialog);
        if (state.alertsFilter !== 'all' && state.alertsFilter !== corridorId) {
          state.alertsFilter = 'all';
        }
        state.activeTab = 'alerts';
        applyTabUi();
        notify(result.message || 'Alert published on the commuter portal.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 404) {
        closeDialog(els.alertDialog);
        notify(`${error.message} Refreshing the console.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.alertError, error.message);
      if (error.fields && error.fields.location) focusInputNow(els.alertLocation);
      announce(error.message);
    } finally {
      setAlertBusy(false);
    }
  }

  /* ---------- Edit & review pending report dialog ---------- */

  function setReviewBusy(busy) {
    state.reviewBusy = busy;
    els.reviewApproveBtn.disabled = busy;
    els.reviewCancelBtn.disabled = busy;
    els.reviewCloseBtn.disabled = busy;
    els.reviewApproveLabel.textContent = busy ? 'Approving…' : 'Approve & post';
  }

  function openReviewDialog(reportId) {
    const report = findPendingReport(reportId);
    if (!report) {
      notify('That report was already reviewed. Refreshing the console.', 'error');
      loadData({ silent: true });
      return;
    }
    state.reviewReportId = report.id;
    const route = report.corridorLabel || corridorLabelFor(report.corridorId);
    els.reviewOriginal.innerHTML = `<strong>Ticket <span class="ticket-code">#${esc(report.ticket || '-')}</span></strong> · Submitted ${timeTag(report.createdAt)}` +
      (report.details ? `<br><strong>Original note:</strong> ${esc(report.details)}` : '');
    els.reviewRoute.innerHTML = `${icon('pin', 13)}<span>${esc(route)}</span>`;
    els.reviewForm.reset();
    setRadioIn(els.reviewForm, 'reviewType', report.type);
    setRadioIn(els.reviewForm, 'reviewSeverity', report.severity);
    els.reviewLocation.value = report.location || '';
    els.reviewTitle.value = report.title || '';
    els.reviewMessage.value = report.message || '';
    setFieldError(els.reviewError, '');
    openDialog(els.reviewDialog, els.reviewLocation);
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    if (state.reviewBusy) return;

    const report = findPendingReport(state.reviewReportId);
    if (!report) {
      closeDialog(els.reviewDialog);
      notify('That report has already been reviewed. Refreshing the console.', 'error');
      await loadData({ silent: true });
      focusActiveTabIfNeeded();
      return;
    }

    const type = readRadio(els.reviewForm, 'reviewType') || 'other';
    const severity = readRadio(els.reviewForm, 'reviewSeverity') || 'medium';
    const location = cleanText(els.reviewLocation.value, 80);
    const title = cleanText(els.reviewTitle.value, 80);
    const message = cleanText(els.reviewMessage.value, 240);

    if (location.length < 3) {
      setFieldError(els.reviewError, 'Add a location with at least 3 characters.');
      focusInputNow(els.reviewLocation);
      return;
    }

    setFieldError(els.reviewError, '');
    setReviewBusy(true);

    try {
      const result = await apiRequest(`/reports/${encodeURIComponent(report.id)}/approve`, {
        method: 'POST',
        body: { type, severity, location, title, message }
      });
      const ticket = result.report && result.report.ticket ? result.report.ticket : report.ticket;
      closeDialog(els.reviewDialog);
      notify(`Report ${ticket || ''} approved and posted below the disruption alerts.`, 'ok');
      await loadData({ silent: true });
      focusActiveTabIfNeeded();
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409 || error.status === 404) {
        closeDialog(els.reviewDialog);
        notify(`${error.message} Refreshing the console.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.reviewError, error.message);
      if (error.fields && error.fields.location) focusInputNow(els.reviewLocation);
      announce(error.message);
    } finally {
      setReviewBusy(false);
    }
  }

  /* ---------- Reject report dialog ---------- */

  function setRejectBusy(busy) {
    state.rejectBusy = busy;
    els.rejectSubmitBtn.disabled = busy;
    els.rejectCancelBtn.disabled = busy;
    els.rejectCloseBtn.disabled = busy;
    els.rejectSubmitLabel.textContent = busy ? 'Rejecting…' : 'Reject report';
  }

  function openRejectDialog(reportId) {
    const report = findPendingReport(reportId);
    if (!report) {
      notify('That report was already reviewed. Refreshing the console.', 'error');
      loadData({ silent: true });
      return;
    }
    state.rejectReportId = report.id;
    const route = report.corridorLabel || corridorLabelFor(report.corridorId);
    els.rejectSummary.innerHTML = `<strong>Ticket <span class="ticket-code">#${esc(report.ticket || '-')}</span></strong> · ${esc(report.title || 'Road problem reported')}<br>${esc(report.location || 'Location not given')} · ${esc(route)}`;
    els.rejectReason.value = '';
    setFieldError(els.rejectError, '');
    openDialog(els.rejectDialog, els.rejectReason);
  }

  async function handleRejectSubmit(event) {
    event.preventDefault();
    if (state.rejectBusy) return;

    const report = findPendingReport(state.rejectReportId);
    if (!report) {
      closeDialog(els.rejectDialog);
      notify('That report has already been reviewed. Refreshing the console.', 'error');
      await loadData({ silent: true });
      focusActiveTabIfNeeded();
      return;
    }

    const reason = cleanText(els.rejectReason.value, 120);
    setFieldError(els.rejectError, '');
    setRejectBusy(true);

    try {
      await apiRequest(`/reports/${encodeURIComponent(report.id)}/reject`, { method: 'POST', body: { reason } });
      closeDialog(els.rejectDialog);
      notify(`Report ${report.ticket || ''} rejected. It was not posted on the commuter portal.`, 'ok');
      await loadData({ silent: true });
      focusActiveTabIfNeeded();
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409 || error.status === 404) {
        closeDialog(els.rejectDialog);
        notify(`${error.message} Refreshing the console.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.rejectError, error.message);
      announce(error.message);
    } finally {
      setRejectBusy(false);
    }
  }

  /* ---------- Bus dialog ---------- */

  function setBusBusy(busy) {
    state.busBusy = busy;
    els.busSaveBtn.disabled = busy;
    els.busCancelBtn.disabled = busy;
    els.busCloseBtn.disabled = busy;
    els.busSaveLabel.textContent = busy ? 'Saving…' : 'Save bus';
  }

  function openBusDialog(itemId) {
    state.editingBusId = itemId;
    if (itemId) {
      const bus = (state.data.buses || []).find((b) => b.id === itemId);
      if (!bus) {
        notify('Bus not found. Refreshing.', 'error');
        loadData({ silent: true });
        return;
      }
      els.busDialogEyebrow.textContent = 'Edit bus';
      els.busDialogTitle.textContent = 'Edit bus route';
      els.busDialogDesc.textContent = 'Changes appear in the commuter portal as soon as you save.';
      els.busSaveLabel.textContent = 'Save changes';
      els.busId.value = bus.id || '';
      els.busNumber.value = bus.number || '';
      els.busStart.value = bus.start || '';
      els.busDest.value = bus.destination || '';
      els.busStops.value = Array.isArray(bus.stops) ? bus.stops.join(', ') : (bus.stops || '');
      els.busSchedule.value = bus.schedule || '';
      els.busStatus.value = bus.status || 'active';
    } else {
      els.busDialogEyebrow.textContent = 'Add bus';
      els.busDialogTitle.textContent = 'Add bus route';
      els.busDialogDesc.textContent = 'Bus information appears in the commuter portal.';
      els.busSaveLabel.textContent = 'Save bus';
      els.busForm.reset();
      els.busStatus.value = 'active';
    }
    setFieldError(els.busError, '');
    openDialog(els.busDialog, els.busNumber);
  }

  async function handleBusSubmit(event) {
    event.preventDefault();
    if (state.busBusy) return;

    const id = cleanText(els.busId.value, 60);
    const number = cleanText(els.busNumber.value, 30);
    const start = cleanText(els.busStart.value, 60);
    const destination = cleanText(els.busDest.value, 60);
    const stopsRaw = cleanText(els.busStops.value, 200);
    const stops = stopsRaw ? stopsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const schedule = cleanText(els.busSchedule.value, 80);
    const status = els.busStatus.value || 'active';

    if (!id || !number || !start || !destination) {
      setFieldError(els.busError, 'Please fill in all required fields.');
      focusInputNow(els.busId);
      return;
    }

    setFieldError(els.busError, '');
    setBusBusy(true);

    try {
      const body = { id, number, start, destination, stops, schedule, status };
      if (state.editingBusId) {
        const result = await apiRequest(`/buses/${encodeURIComponent(state.editingBusId)}`, {
          method: 'PUT', body
        });
        closeDialog(els.busDialog);
        notify(result.message || 'Bus updated.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      } else {
        const result = await apiRequest('/buses', { method: 'POST', body });
        closeDialog(els.busDialog);
        notify(result.message || 'Bus created.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409) {
        closeDialog(els.busDialog);
        notify(`${error.message} Refreshing.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.busError, error.message);
      announce(error.message);
    } finally {
      setBusBusy(false);
    }
  }

  /* ---------- Metro dialog ---------- */

  function setMetroBusy(busy) {
    state.metroBusy = busy;
    els.metroSaveBtn.disabled = busy;
    els.metroCancelBtn.disabled = busy;
    els.metroCloseBtn.disabled = busy;
    els.metroSaveLabel.textContent = busy ? 'Saving…' : 'Save metro';
  }

  function openMetroDialog(itemId) {
    state.editingMetroId = itemId;
    if (itemId) {
      const metro = (state.data.metros || []).find((m) => m.id === itemId);
      if (!metro) {
        notify('Metro not found. Refreshing.', 'error');
        loadData({ silent: true });
        return;
      }
      els.metroDialogEyebrow.textContent = 'Edit metro';
      els.metroDialogTitle.textContent = 'Edit metro route';
      els.metroDialogDesc.textContent = 'Changes appear in the commuter portal as soon as you save.';
      els.metroSaveLabel.textContent = 'Save changes';
      els.metroId.value = metro.id || '';
      els.metroName.value = metro.name || '';
      els.metroStations.value = Array.isArray(metro.stations) ? metro.stations.join(', ') : (metro.stations || '');
      els.metroStatus.value = metro.status || 'active';
    } else {
      els.metroDialogEyebrow.textContent = 'Add metro';
      els.metroDialogTitle.textContent = 'Add metro route';
      els.metroDialogDesc.textContent = 'Metro information appears in the commuter portal.';
      els.metroSaveLabel.textContent = 'Save metro';
      els.metroForm.reset();
      els.metroStatus.value = 'active';
    }
    setFieldError(els.metroError, '');
    openDialog(els.metroDialog, els.metroName);
  }

  async function handleMetroSubmit(event) {
    event.preventDefault();
    if (state.metroBusy) return;

    const id = cleanText(els.metroId.value, 60);
    const name = cleanText(els.metroName.value, 60);
    const stationsRaw = cleanText(els.metroStations.value, 200);
    const stations = stationsRaw ? stationsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const status = els.metroStatus.value || 'active';

    if (!id || !name || stations.length === 0) {
      setFieldError(els.metroError, 'Please fill in all required fields.');
      focusInputNow(els.metroId);
      return;
    }

    setFieldError(els.metroError, '');
    setMetroBusy(true);

    try {
      const body = { id, name, stations, status };
      if (state.editingMetroId) {
        const result = await apiRequest(`/metros/${encodeURIComponent(state.editingMetroId)}`, {
          method: 'PUT', body
        });
        closeDialog(els.metroDialog);
        notify(result.message || 'Metro updated.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      } else {
        const result = await apiRequest('/metros', { method: 'POST', body });
        closeDialog(els.metroDialog);
        notify(result.message || 'Metro created.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409) {
        closeDialog(els.metroDialog);
        notify(`${error.message} Refreshing.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.metroError, error.message);
      announce(error.message);
    } finally {
      setMetroBusy(false);
    }
  }

  /* ---------- Transport dialog ---------- */

  function setTransportBusy(busy) {
    state.transportBusy = busy;
    els.transportSaveBtn.disabled = busy;
    els.transportCancelBtn.disabled = busy;
    els.transportCloseBtn.disabled = busy;
    els.transportSaveLabel.textContent = busy ? 'Saving…' : 'Save transport';
  }

  function openTransportDialog(itemId) {
    state.editingTransportId = itemId;
    if (itemId) {
      const item = (state.data.transport || []).find((t) => t.id === itemId);
      if (!item) {
        notify('Transport not found. Refreshing.', 'error');
        loadData({ silent: true });
        return;
      }
      els.transportDialogEyebrow.textContent = 'Edit transport';
      els.transportDialogTitle.textContent = 'Edit transport route';
      els.transportDialogDesc.textContent = 'Changes appear in the commuter portal as soon as you save.';
      els.transportSaveLabel.textContent = 'Save changes';
      els.transportId.value = item.id || '';
      els.transportType.value = item.type || 'ferry';
      els.transportName.value = item.name || '';
      els.transportRoute.value = item.route || '';
      els.transportStatus.value = item.status || 'active';
    } else {
      els.transportDialogEyebrow.textContent = 'Add transport';
      els.transportDialogTitle.textContent = 'Add transport route';
      els.transportDialogDesc.textContent = 'Transport information appears in the commuter portal.';
      els.transportSaveLabel.textContent = 'Save transport';
      els.transportForm.reset();
      els.transportStatus.value = 'active';
    }
    setFieldError(els.transportError, '');
    openDialog(els.transportDialog, els.transportName);
  }

  async function handleTransportSubmit(event) {
    event.preventDefault();
    if (state.transportBusy) return;

    const id = cleanText(els.transportId.value, 60);
    const type = els.transportType.value || 'ferry';
    const name = cleanText(els.transportName.value, 60);
    const route = cleanText(els.transportRoute.value, 120);
    const status = els.transportStatus.value || 'active';

    if (!id || !name) {
      setFieldError(els.transportError, 'Please fill in all required fields.');
      focusInputNow(els.transportId);
      return;
    }

    setFieldError(els.transportError, '');
    setTransportBusy(true);

    try {
      const body = { id, type, name, route, status };
      if (state.editingTransportId) {
        const result = await apiRequest(`/transport/${encodeURIComponent(state.editingTransportId)}`, {
          method: 'PUT', body
        });
        closeDialog(els.transportDialog);
        notify(result.message || 'Transport updated.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      } else {
        const result = await apiRequest('/transport', { method: 'POST', body });
        closeDialog(els.transportDialog);
        notify(result.message || 'Transport created.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409) {
        closeDialog(els.transportDialog);
        notify(`${error.message} Refreshing.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.transportError, error.message);
      announce(error.message);
    } finally {
      setTransportBusy(false);
    }
  }

  /* ---------- Map dialog ---------- */

  function setMapBusy(busy) {
    state.mapBusy = busy;
    els.mapSaveBtn.disabled = busy;
    els.mapCancelBtn.disabled = busy;
    els.mapCloseBtn.disabled = busy;
    els.mapSaveLabel.textContent = busy ? 'Saving…' : 'Save location';
  }

  function openMapDialog(itemId) {
    state.editingMapId = itemId;
    if (itemId) {
      const loc = (state.data.mapLocations || []).find((m) => m.id === itemId);
      if (!loc) {
        notify('Location not found. Refreshing.', 'error');
        loadData({ silent: true });
        return;
      }
      els.mapDialogEyebrow.textContent = 'Edit map location';
      els.mapDialogTitle.textContent = 'Edit map location';
      els.mapDialogDesc.textContent = 'Changes appear in the commuter portal map as soon as you save.';
      els.mapSaveLabel.textContent = 'Save changes';
      els.mapId.value = loc.id || '';
      els.mapName.value = loc.name || '';
      els.mapType.value = loc.type || 'bus_stop';
      els.mapLat.value = loc.lat || '';
      els.mapLng.value = loc.lng || '';
      els.mapStatus.value = loc.status || 'active';
    } else {
      els.mapDialogEyebrow.textContent = 'Add map location';
      els.mapDialogTitle.textContent = 'Add map location';
      els.mapDialogDesc.textContent = 'Map locations appear in the commuter portal map.';
      els.mapSaveLabel.textContent = 'Save location';
      els.mapForm.reset();
      els.mapStatus.value = 'active';
    }
    setFieldError(els.mapError, '');
    openDialog(els.mapDialog, els.mapName);
  }

  async function handleMapSubmit(event) {
    event.preventDefault();
    if (state.mapBusy) return;

    const id = cleanText(els.mapId.value, 60);
    const name = cleanText(els.mapName.value, 60);
    const type = els.mapType.value || 'bus_stop';
    const lat = parseFloat(els.mapLat.value);
    const lng = parseFloat(els.mapLng.value);
    const status = els.mapStatus.value || 'active';

    if (!id || !name || isNaN(lat) || isNaN(lng)) {
      setFieldError(els.mapError, 'Please fill in all required fields with valid coordinates.');
      focusInputNow(els.mapId);
      return;
    }

    setFieldError(els.mapError, '');
    setMapBusy(true);

    try {
      const body = { id, name, type, lat, lng, status };
      if (state.editingMapId) {
        const result = await apiRequest(`/mapLocations/${encodeURIComponent(state.editingMapId)}`, {
          method: 'PUT', body
        });
        closeDialog(els.mapDialog);
        notify(result.message || 'Location updated.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      } else {
        const result = await apiRequest('/mapLocations', { method: 'POST', body });
        closeDialog(els.mapDialog);
        notify(result.message || 'Location created.', 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409) {
        closeDialog(els.mapDialog);
        notify(`${error.message} Refreshing.`, 'error');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
        return;
      }
      setFieldError(els.mapError, error.message);
      announce(error.message);
    } finally {
      setMapBusy(false);
    }
  }

  /* ---------- Generic delete for management items ---------- */

  async function deleteManagementItem(collection, itemId, displayName) {
    const item = (state.data[collection] || []).find((i) => i.id === itemId);
    if (!item) {
      notify('Item not found. Refreshing.', 'error');
      loadData({ silent: true });
      return;
    }

    openConfirm({
      title: `Delete ${displayName}?`,
      desc: `“${esc(item.name || item.number || item.title || item.id)}” will be removed and will no longer appear in the commuter portal. This cannot be undone.`,
      confirmLabel: 'Delete',
      busyLabel: 'Deleting…',
      tone: 'danger',
      onConfirm: async () => {
        await apiRequest(`/${collection}/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
        notify(`${displayName} deleted.`, 'ok');
        await loadData({ silent: true });
        focusActiveTabIfNeeded();
      }
    });
  }

  /* ---------- Direct approve (from pending card) ---------- */

  function setButtonBusy(button, busy, busyLabel) {
    if (!button) return;
    const label = button.querySelector('.btn-label');
    if (label) {
      if (!button.dataset.idleLabel) button.dataset.idleLabel = label.textContent;
      label.textContent = busy ? (busyLabel || 'Working…') : button.dataset.idleLabel;
    }
    button.disabled = busy;
    button.classList.toggle('is-busy', busy);
  }

  async function approveReportDirect(reportId, button) {
    if (state.actionBusy) return;
    const report = findPendingReport(reportId);
    if (!report) {
      notify('That report was already reviewed. Refreshing the queue.', 'error');
      await loadData({ silent: true });
      return;
    }

    state.actionBusy = true;
    const card = button ? button.closest('.review-card') : null;
    if (card) {
      card.setAttribute('aria-busy', 'true');
      card.querySelectorAll('button').forEach((node) => {
        if (node !== button) node.disabled = true;
      });
    }
    setButtonBusy(button, true, 'Approving…');

    let shouldReload = false;
    try {
      await apiRequest(`/reports/${encodeURIComponent(report.id)}/approve`, { method: 'POST', body: {} });
      notify(`Report ${report.ticket || ''} approved and posted below the disruption alerts.`, 'ok');
      shouldReload = true;
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error.status === 409 || error.status === 404) {
        notify(`${error.message} Refreshing the queue.`, 'error');
        shouldReload = true;
      } else {
        notify(error.message, 'error');
      }
    } finally {
      state.actionBusy = false;
    }

    if (shouldReload) {
      await loadData({ silent: true });
    } else if (card) {
      card.removeAttribute('aria-busy');
      card.querySelectorAll('button').forEach((node) => { node.disabled = false; });
      setButtonBusy(button, false);
      focusInputNow(button);
    }
    focusActiveTabIfNeeded();
  }

  /* ---------- Confirm dialog: delete alert / reset demo data ---------- */

  function setConfirmBusy(busy) {
    state.confirmBusy = busy;
    els.confirmCancelBtn.disabled = busy;
    els.confirmActionBtn.disabled = busy;
    els.confirmActionLabel.textContent = busy
      ? (state.confirmLabels.busy || 'Working…')
      : (state.confirmLabels.idle || 'Confirm');
  }

  function openConfirm(options) {
    state.confirmAction = typeof options.onConfirm === 'function' ? options.onConfirm : null;
    state.confirmLabels = {
      idle: options.confirmLabel || 'Confirm',
      busy: options.busyLabel || 'Working…'
    };
    els.confirmTitle.textContent = options.title || 'Are you sure?';
    els.confirmDesc.textContent = options.desc || '';
    els.confirmIcon.dataset.tone = options.tone === 'warn' ? 'warn' : 'danger';
    els.confirmIcon.innerHTML = icon(options.tone === 'warn' ? 'refresh' : 'trash', 22);
    els.confirmActionLabel.textContent = state.confirmLabels.idle;
    setFieldError(els.confirmError, '');
    setConfirmBusy(false);
    openDialog(els.confirmDialog, els.confirmCancelBtn);
  }

  async function handleConfirmAction() {
    if (state.confirmBusy || typeof state.confirmAction !== 'function') return;
    const action = state.confirmAction;
    setConfirmBusy(true);

    try {
      await action();
    } catch (error) {
      if (error && error.status === 401) {
        handleUnauthorized();
        return;
      }
      const message = error && error.message ? error.message : 'The action could not be completed. Please try again.';
      setFieldError(els.confirmError, message);
      announce(message);
      setConfirmBusy(false);
      return;
    }

    closeDialog(els.confirmDialog);
    setConfirmBusy(false);
    await loadData({ silent: true });
    focusActiveTabIfNeeded();
  }

  function requestDeleteAlert(alertId) {
    const alert = findAlert(alertId);
    if (!alert) {
      notify('That alert was already removed. Refreshing the console.', 'error');
      loadData({ silent: true });
      return;
    }
    const route = alert.corridorLabel || corridorLabelFor(alert.corridorId);
    const extra = alert.source === 'report'
      ? ' The commuter report stays in history, but its verified alert will no longer be shown.'
      : (alert.source === 'sample' ? ' Reset demo data restores the original sample alerts later.' : '');
    openConfirm({
      title: 'Delete this alert?',
      desc: `“${alert.title || 'Disruption alert'}” for ${route} will be removed from the commuter portal immediately.${extra}`,
      confirmLabel: 'Delete alert',
      busyLabel: 'Deleting…',
      tone: 'danger',
      onConfirm: async () => {
        const result = await apiRequest(`/alerts/${encodeURIComponent(alert.id)}`, { method: 'DELETE' });
        notify(result.message || 'Alert deleted from the commuter portal.', 'ok');
      }
    });
  }

  function requestResetDemo() {
    openConfirm({
      title: 'Reset demo data?',
      desc: 'This restores the original sample alerts for all 30 routes and clears every commuter report, including pending ones. Admin-added alerts and approved reports will be removed. This cannot be undone.',
      confirmLabel: 'Reset demo data',
      busyLabel: 'Resetting…',
      tone: 'warn',
      onConfirm: async () => {
        const result = await apiRequest('/reset', { method: 'POST' });
        state.pendingFilter = 'all';
        state.alertsFilter = 'all';
        state.historyFilter = 'all';
        notify(result.message || 'Demo data reset to the original sample alerts.', 'ok');
      }
    });
  }

  /* ---------- Delegated list actions ---------- */

  function handlePendingClick(event) {
    const goto = event.target.closest('[data-goto-tab]');
    if (goto && els.pendingList.contains(goto)) {
      setTab(goto.dataset.gotoTab, { focus: true });
      return;
    }
    const trigger = event.target.closest('[data-action]');
    if (!trigger || !els.pendingList.contains(trigger)) return;
    const action = trigger.dataset.action;
    const id = trigger.dataset.id;

    if (action === 'approve') {
      approveReportDirect(id, trigger);
    } else if (action === 'review') {
      openReviewDialog(id);
    } else if (action === 'reject') {
      openRejectDialog(id);
    } else if (action === 'clear-pending-filter') {
      state.pendingFilter = 'all';
      els.pendingCorridorFilter.value = 'all';
      renderPending();
      focusInputNow(els.pendingCorridorFilter);
      announce('Showing pending reports for all routes.');
    } else if (action === 'add-alert') {
      openAddAlertDialog();
    }
  }

  function handleAlertsClick(event) {
    const trigger = event.target.closest('[data-action]');
    if (!trigger || !els.alertsList.contains(trigger)) return;
    const action = trigger.dataset.action;
    const id = trigger.dataset.id;

    if (action === 'edit-alert') {
      openEditAlertDialog(id);
    } else if (action === 'delete-alert') {
      requestDeleteAlert(id);
    } else if (action === 'clear-alerts-filter') {
      state.alertsFilter = 'all';
      els.alertsCorridorFilter.value = 'all';
      renderAlerts();
      focusInputNow(els.alertsCorridorFilter);
      announce('Showing published alerts for all routes.');
    } else if (action === 'add-alert') {
      openAddAlertDialog();
    }
  }

  function handleHistoryClick(event) {
    const trigger = event.target.closest('[data-action]');
    if (!trigger || !els.historyList.contains(trigger)) return;
    if (trigger.dataset.action === 'clear-history-filter') {
      state.historyFilter = 'all';
      els.historyStatusFilter.value = 'all';
      renderHistory();
      focusInputNow(els.historyStatusFilter);
      announce('Showing all report history.');
    }
  }

  function handleManagementClick(event) {
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;

    const listEl = trigger.closest('.transport-list');
    if (!listEl) return;

    const collection = listEl.id.replace('List', '').toLowerCase();
    const validCollections = ['bus', 'metro', 'transport', 'map'];
    if (!validCollections.includes(collection)) return;

    const action = trigger.dataset.action;
    const id = trigger.dataset.id;

    if (action === 'edit-bus' || action === 'edit-metro' || action === 'edit-transport' || action === 'edit-map') {
      const openers = {
        'edit-bus': () => openBusDialog(id),
        'edit-metro': () => openMetroDialog(id),
        'edit-transport': () => openTransportDialog(id),
        'edit-map': () => openMapDialog(id)
      };
      openers[action]();
    } else if (action === 'delete-bus' || action === 'delete-metro' || action === 'delete-transport' || action === 'delete-map') {
      const deletes = {
        'delete-bus': () => deleteManagementItem('buses', id, 'Bus'),
        'delete-metro': () => deleteManagementItem('metros', id, 'Metro'),
        'delete-transport': () => deleteManagementItem('transport', id, 'Transport'),
        'delete-map': () => deleteManagementItem('mapLocations', id, 'Map location')
      };
      deletes[action]();
    } else if (action === 'add-bus') {
      openBusDialog(null);
    } else if (action === 'add-metro') {
      openMetroDialog(null);
    } else if (action === 'add-transport') {
      openTransportDialog(null);
    } else if (action === 'add-map') {
      openMapDialog(null);
    }
  }

  /* ---------- Auto refresh when returning to the console ---------- */

  let autoRefreshAt = 0;

  function maybeAutoRefresh() {
    if (!state.authenticated || !state.data || state.loadingData) return;
    if (openDialogCount() > 0) return;
    if (state.actionBusy || state.loginBusy || state.signOutBusy) return;
    const now = Date.now();
    if (now - state.lastLoadedAt < 4000 || now - autoRefreshAt < 3000) return;
    autoRefreshAt = now;
    loadData({ silent: true, quiet: true });
  }

  /* ---------- Event wiring ---------- */

  function wireDialog(dialog, isBusy) {
    dialog.addEventListener('cancel', (event) => {
      if (isBusy()) event.preventDefault();
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && !isBusy()) closeDialog(dialog);
    });
  }

  function bindEvents() {
    els.loginForm.addEventListener('submit', handleLoginSubmit);
    els.loginForm.addEventListener('input', () => setFieldError(els.loginError, ''));
    els.signOutBtn.addEventListener('click', handleLogout);

    els.refreshBtn.addEventListener('click', () => { loadData(); });
    els.addAlertBtn.addEventListener('click', openAddAlertDialog);
    els.resetBtn.addEventListener('click', requestResetDemo);

    els.addBusBtn.addEventListener('click', () => openBusDialog(null));
    els.addMetroBtn.addEventListener('click', () => openMetroDialog(null));
    els.addTransportBtn.addEventListener('click', () => openTransportDialog(null));
    els.addMapBtn.addEventListener('click', () => openMapDialog(null));

    els.consoleState.addEventListener('click', (event) => {
      if (event.target.closest('#consoleRetryBtn')) loadData();
    });

    els.adminTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (!tab) return;
      const key = Object.keys(TABS).find((name) => els[TABS[name].tab] === tab);
      if (key) setTab(key);
    });
    els.adminTabs.addEventListener('keydown', handleTabKeydown);

    els.pendingCorridorFilter.addEventListener('change', () => {
      state.pendingFilter = els.pendingCorridorFilter.value;
      renderPending();
    });
    els.alertsCorridorFilter.addEventListener('change', () => {
      state.alertsFilter = els.alertsCorridorFilter.value;
      renderAlerts();
    });
    els.historyStatusFilter.addEventListener('change', () => {
      state.historyFilter = els.historyStatusFilter.value;
      renderHistory();
    });

    els.pendingList.addEventListener('click', handlePendingClick);
    els.alertsList.addEventListener('click', handleAlertsClick);
    els.historyList.addEventListener('click', handleHistoryClick);
    els.busList.addEventListener('click', handleManagementClick);
    els.metroList.addEventListener('click', handleManagementClick);
    els.transportList.addEventListener('click', handleManagementClick);
    els.mapList.addEventListener('click', handleManagementClick);

    /* Alert editor */
    els.alertForm.addEventListener('submit', handleAlertSubmit);
    els.alertForm.addEventListener('input', (event) => {
      if (event.target === els.alertLocation || event.target === els.alertTitle || event.target === els.alertMessage) {
        setFieldError(els.alertError, '');
      }
    });
    els.alertCloseBtn.addEventListener('click', () => closeDialog(els.alertDialog));
    els.alertCancelBtn.addEventListener('click', () => closeDialog(els.alertDialog));
    els.alertDialog.addEventListener('close', () => {
      if (els.alertDialog.open) return;
      state.editingAlertId = null;
      els.alertCorridor.disabled = false;
      setFieldError(els.alertError, '');
    });

    /* Review editor */
    els.reviewForm.addEventListener('submit', handleReviewSubmit);
    els.reviewForm.addEventListener('input', (event) => {
      if (event.target === els.reviewLocation || event.target === els.reviewTitle || event.target === els.reviewMessage) {
        setFieldError(els.reviewError, '');
      }
    });
    els.reviewCloseBtn.addEventListener('click', () => closeDialog(els.reviewDialog));
    els.reviewCancelBtn.addEventListener('click', () => closeDialog(els.reviewDialog));
    els.reviewDialog.addEventListener('close', () => {
      if (els.reviewDialog.open) return;
      state.reviewReportId = null;
      setFieldError(els.reviewError, '');
    });

    /* Reject dialog */
    els.rejectForm.addEventListener('submit', handleRejectSubmit);
    els.rejectCloseBtn.addEventListener('click', () => closeDialog(els.rejectDialog));
    els.rejectCancelBtn.addEventListener('click', () => closeDialog(els.rejectDialog));
    els.rejectDialog.addEventListener('close', () => {
      if (els.rejectDialog.open) return;
      state.rejectReportId = null;
      setFieldError(els.rejectError, '');
    });

    /* Bus dialog */
    els.busForm.addEventListener('submit', handleBusSubmit);
    els.busForm.addEventListener('input', () => setFieldError(els.busError, ''));
    els.busCloseBtn.addEventListener('click', () => closeDialog(els.busDialog));
    els.busCancelBtn.addEventListener('click', () => closeDialog(els.busDialog));
    els.busDialog.addEventListener('close', () => {
      if (els.busDialog.open) return;
      state.editingBusId = null;
      setFieldError(els.busError, '');
    });

    /* Metro dialog */
    els.metroForm.addEventListener('submit', handleMetroSubmit);
    els.metroForm.addEventListener('input', () => setFieldError(els.metroError, ''));
    els.metroCloseBtn.addEventListener('click', () => closeDialog(els.metroDialog));
    els.metroCancelBtn.addEventListener('click', () => closeDialog(els.metroDialog));
    els.metroDialog.addEventListener('close', () => {
      if (els.metroDialog.open) return;
      state.editingMetroId = null;
      setFieldError(els.metroError, '');
    });

    /* Transport dialog */
    els.transportForm.addEventListener('submit', handleTransportSubmit);
    els.transportForm.addEventListener('input', () => setFieldError(els.transportError, ''));
    els.transportCloseBtn.addEventListener('click', () => closeDialog(els.transportDialog));
    els.transportCancelBtn.addEventListener('click', () => closeDialog(els.transportDialog));
    els.transportDialog.addEventListener('close', () => {
      if (els.transportDialog.open) return;
      state.editingTransportId = null;
      setFieldError(els.transportError, '');
    });

    /* Map dialog */
    els.mapForm.addEventListener('submit', handleMapSubmit);
    els.mapForm.addEventListener('input', () => setFieldError(els.mapError, ''));
    els.mapCloseBtn.addEventListener('click', () => closeDialog(els.mapDialog));
    els.mapCancelBtn.addEventListener('click', () => closeDialog(els.mapDialog));
    els.mapDialog.addEventListener('close', () => {
      if (els.mapDialog.open) return;
      state.editingMapId = null;
      setFieldError(els.mapError, '');
    });

    /* Confirm dialog */
    els.confirmActionBtn.addEventListener('click', handleConfirmAction);
    els.confirmCancelBtn.addEventListener('click', () => closeDialog(els.confirmDialog));
    els.confirmDialog.addEventListener('close', () => {
      if (els.confirmDialog.open) return;
      state.confirmAction = null;
      setFieldError(els.confirmError, '');
    });

    wireDialog(els.alertDialog, () => state.alertBusy);
    wireDialog(els.reviewDialog, () => state.reviewBusy);
    wireDialog(els.rejectDialog, () => state.rejectBusy);
    wireDialog(els.busDialog, () => state.busBusy);
    wireDialog(els.metroDialog, () => state.metroBusy);
    wireDialog(els.transportDialog, () => state.transportBusy);
    wireDialog(els.mapDialog, () => state.mapBusy);
    wireDialog(els.confirmDialog, () => state.confirmBusy);

    window.addEventListener('focus', maybeAutoRefresh);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') maybeAutoRefresh();
    });
  }

  /* ---------- Init ---------- */

  bindEvents();
  boot();

})();
