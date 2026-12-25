'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const DEMO_DATA = require('./demo-data.js');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const API_DELAY_MS = 450;

// Demo mode: when true, admin login accepts empty credentials (temporary development bypass).
// Controlled via TRANSITX_DEMO_MODE env var. Do not enable in production.
const DEMO_MODE = process.env.TRANSITX_DEMO_MODE !== 'false';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'transitx-admin';
const USING_DEFAULT_ADMIN = !process.env.ADMIN_USERNAME && !process.env.ADMIN_PASSWORD;
const SESSION_COOKIE = 'transitx_admin';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const MAX_JSON_BYTES = 16 * 1024;
const REPORT_RATE_WINDOW_MS = 10 * 60 * 1000;
const REPORT_RATE_MAX = 12;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 60 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://*.tile.openstreetmap.org https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; script-src 'self' 'unsafe-inline' https://unpkg.com; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};

const PUBLIC_CORS = {
  'Access-Control-Allow-Origin': '*'
};

const PUBLIC_PREFLIGHT_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Max-Age': '600'
};

/* ---------- Static allowlist ---------- */

const STATIC_FILES = {
  '/': path.join(__dirname, 'splash.html'),
  '/splash.html': path.join(__dirname, 'splash.html'),
  '/index.html': path.join(__dirname, 'index.html'),
  '/user': path.join(__dirname, 'index.html'),
  '/user/': path.join(__dirname, 'index.html'),
  '/welcome': path.join(__dirname, 'welcome.html'),
  '/welcome.html': path.join(__dirname, 'welcome.html'),
  '/landing.html': path.join(__dirname, 'landing.html'),
  '/landing': path.join(__dirname, 'landing.html'),
  '/privacy': path.join(__dirname, 'privacy.html'),
  '/privacy.html': path.join(__dirname, 'privacy.html'),
  '/terms': path.join(__dirname, 'terms.html'),
  '/terms.html': path.join(__dirname, 'terms.html'),
  '/style.css': path.join(__dirname, 'style.css'),
  '/script.js': path.join(__dirname, 'script.js'),
  '/demo-data.js': path.join(__dirname, 'demo-data.js'),
  '/admin': path.join(__dirname, 'admin.html'),
  '/admin/': path.join(__dirname, 'admin.html'),
  '/admin.html': path.join(__dirname, 'admin.html'),
  '/admin.css': path.join(__dirname, 'admin.css'),
  '/admin.js': path.join(__dirname, 'admin.js')
};

/* ---------- Domain tables ---------- */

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

const SEVERITIES = { low: 'Low', medium: 'Medium', high: 'High' };

/* ---------- Small helpers ---------- */

function nowIso() {
  return new Date().toISOString();
}

function cleanText(value, maxLength) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return text.slice(0, maxLength);
}

function randomId(prefix) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function corridorLabel(corridorId) {
  const corridor = DEMO_DATA.corridors[corridorId];
  if (!corridor) return corridorId || 'Unknown route';
  return `${corridor.summary.from.name} → ${corridor.summary.to.name}`;
}

function sendText(res, statusCode, text, extraHeaders) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    ...(extraHeaders || {})
  });
  res.end(text);
}

function sendJson(res, statusCode, payload, extraHeaders) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...(extraHeaders || {})
  });
  res.end(body);
}

function sendError(res, statusCode, code, message, extra) {
  const payload = { error: { code, message, ...(extra || {}) } };
  sendJson(res, statusCode, payload);
}

function methodNotAllowed(res, allow) {
  sendJson(
    res,
    405,
    { error: { code: 'METHOD_NOT_ALLOWED', message: `Method not allowed. Use ${allow}.` } },
    { Allow: allow }
  );
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    return value;
  }
}

function readJsonBody(req, res, callback) {
  let size = 0;
  let tooLarge = false;
  const chunks = [];

  req.on('data', (chunk) => {
    if (tooLarge) return;
    size += chunk.length;
    if (size > MAX_JSON_BYTES) {
      tooLarge = true;
      sendJson(res, 413, { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
      req.resume();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (tooLarge) return;
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) {
      callback({});
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      sendJson(res, 400, { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } });
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      sendJson(res, 400, { error: { code: 'INVALID_JSON', message: 'Request body must be a JSON object.' } });
      return;
    }
    callback(parsed);
  });

  req.on('error', () => {
    if (!res.writableEnded) {
      sendJson(res, 400, { error: { code: 'BAD_REQUEST', message: 'Could not read the request body.' } });
    }
  });
}

/* ---------- Store: alerts + reports (server-side, single source of truth) ---------- */

let store = null;

function seedStore() {
  const stamp = nowIso();
  const alerts = [];

  Object.keys(DEMO_DATA.corridors).forEach((corridorId) => {
    const corridor = DEMO_DATA.corridors[corridorId];
    (corridor.alerts || []).forEach((alert, index) => {
      const severity = SEVERITIES[alert.severity] ? alert.severity : 'medium';
      const type = REPORT_TYPES[alert.type] ? alert.type : 'other';
      alerts.push({
        id: alert.id || `${corridorId}-alert-${index + 1}`,
        corridorId,
        order: index,
        status: 'published',
        source: 'sample',
        type,
        title: alert.title || `Sample ${REPORT_TYPES[type].label.toLowerCase()} alert`,
        location: alert.location || '',
        message: alert.message || '',
        severity,
        severityLabel: SEVERITIES[severity],
        sample: true,
        userReport: false,
        verified: false,
        impact: alert.impact || '',
        createdAt: stamp,
        updatedAt: stamp,
        publishedAt: stamp
      });
    });
  });

  return { version: 1, seededAt: stamp, alerts, reports: [], buses: [], metros: [], transport: [], mapLocations: [], activities: [] };
}

function normalizeStoredAlert(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.corridorId !== 'string' || !DEMO_DATA.corridors[raw.corridorId]) return null;
  const source = ['sample', 'report', 'admin'].includes(raw.source) ? raw.source : raw.sample ? 'sample' : 'admin';
  const type = REPORT_TYPES[raw.type] ? raw.type : 'other';
  const severity = SEVERITIES[raw.severity] ? raw.severity : 'medium';
  const stamp = typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `${raw.corridorId}-alert-${index + 1}`,
    corridorId: raw.corridorId,
    order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : index,
    status: 'published',
    source,
    type,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 120) : REPORT_TYPES[type].title,
    location: typeof raw.location === 'string' ? raw.location.slice(0, 80) : '',
    message: typeof raw.message === 'string' ? raw.message.slice(0, 300) : '',
    severity,
    severityLabel: SEVERITIES[severity],
    sample: source === 'sample',
    userReport: source === 'report',
    verified: source === 'report',
    impact: typeof raw.impact === 'string' ? raw.impact.slice(0, 160) : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : stamp,
    updatedAt: stamp,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : stamp,
    reportId: typeof raw.reportId === 'string' ? raw.reportId : undefined,
    ticket: typeof raw.ticket === 'string' ? raw.ticket : undefined
  };
}

function normalizeStoredReport(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.corridorId !== 'string' || !DEMO_DATA.corridors[raw.corridorId]) return null;
  const type = REPORT_TYPES[raw.type] ? raw.type : 'other';
  const severity = SEVERITIES[raw.severity] ? raw.severity : 'medium';
  const status = ['pending', 'approved', 'rejected'].includes(raw.status) ? raw.status : 'pending';
  const location = typeof raw.location === 'string' ? raw.location.slice(0, 80) : '';
  const details = typeof raw.details === 'string' ? raw.details.slice(0, 240) : '';
  return {
    id: raw.id,
    ticket: typeof raw.ticket === 'string' && raw.ticket ? raw.ticket : freshTicket(),
    corridorId: raw.corridorId,
    type,
    typeLabel: REPORT_TYPES[type].label,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 80) : REPORT_TYPES[type].title,
    location,
    severity,
    severityLabel: SEVERITIES[severity],
    details,
    message: typeof raw.message === 'string' && raw.message.trim()
      ? raw.message.slice(0, 240)
      : REPORT_TYPES[type].defaultMessage.replace('{location}', location || 'this location'),
    status,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso(),
    reviewedAt: typeof raw.reviewedAt === 'string' ? raw.reviewedAt : null,
    reviewedBy: typeof raw.reviewedBy === 'string' ? raw.reviewedBy : null,
    alertId: typeof raw.alertId === 'string' ? raw.alertId : null,
    rejectReason: typeof raw.rejectReason === 'string' ? raw.rejectReason.slice(0, 120) : ''
  };
}

function persistStore() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const serialized = JSON.stringify(store, null, 2);
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, serialized, 'utf8');
    try {
      fs.renameSync(tmp, STORE_FILE);
    } catch (renameError) {
      fs.writeFileSync(STORE_FILE, serialized, 'utf8');
      try { fs.unlinkSync(tmp); } catch (unlinkError) { /* ignore */ }
    }
  } catch (error) {
    console.error('[store] Could not save data/store.json:', error.message);
  }
}

function loadStore() {
  if (store) return store;

  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.alerts) && Array.isArray(parsed.reports)) {
      store = {
        version: 1,
        seededAt: typeof parsed.seededAt === 'string' ? parsed.seededAt : nowIso(),
        alerts: parsed.alerts.map(normalizeStoredAlert).filter(Boolean),
        reports: parsed.reports.map(normalizeStoredReport).filter(Boolean)
      };
      return store;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('[store] data/store.json was unreadable, reseeding:', error.message);
    }
  }

  store = seedStore();
  persistStore();
  return store;
}

function publishedAlertsFor(corridorId) {
  return loadStore()
    .alerts
    .filter((alert) => alert.corridorId === corridorId && alert.status === 'published')
    .sort((a, b) => (a.order - b.order) || String(a.publishedAt).localeCompare(String(b.publishedAt)));
}

function nextOrder(corridorId) {
  return loadStore()
    .alerts
    .filter((alert) => alert.corridorId === corridorId)
    .reduce((max, alert) => Math.max(max, Number(alert.order) || 0), -1) + 1;
}

function toPublicAlert(alert) {
  const out = {
    id: alert.id,
    type: alert.type,
    title: alert.title,
    location: alert.location,
    message: alert.message,
    severity: alert.severity,
    severityLabel: alert.severityLabel
  };
  if (alert.sample) {
    out.sample = true;
    if (alert.impact) out.impact = alert.impact;
  } else if (alert.userReport) {
    out.userReport = true;
    out.verified = true;
    out.publishedAt = alert.publishedAt || alert.updatedAt || alert.createdAt;
  } else if (alert.impact) {
    out.impact = alert.impact;
  }
  return out;
}

function decorateAlert(alert) {
  return { ...alert, corridorLabel: corridorLabel(alert.corridorId) };
}

function decorateReport(report) {
  return { ...report, corridorLabel: corridorLabel(report.corridorId) };
}

function freshTicket() {
  return `R-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function makeTicket(existing) {
  const taken = existing || new Set(loadStore().reports.map((report) => report.ticket));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const ticket = freshTicket();
    if (!taken.has(ticket)) return ticket;
  }
  return `R-${Date.now().toString(36).toUpperCase()}`;
}

/* ---------- Journeys ---------- */

function buildJourneyResponse(corridorId) {
  const corridor = DEMO_DATA.corridors[corridorId];
  return {
    sampleData: true,
    generatedAt: nowIso(),
    corridorId,
    journey: corridor.summary,
    alternatives: corridor.alternatives,
    comparison: corridor.comparison,
    alerts: publishedAlertsFor(corridorId).map(toPublicAlert),
    weather: DEMO_DATA.weather,
    map: corridor.map
  };
}

function handleDemoJourney(req, res, url) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, PUBLIC_PREFLIGHT_HEADERS);
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    sendJson(
      res,
      405,
      { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET /journeys/demo-journey.' } },
      { ...PUBLIC_CORS, Allow: 'GET, OPTIONS' }
    );
    return;
  }

  const fail = url.searchParams.get('fail') === '1';
  const corridorParam = url.searchParams.get('corridor');
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');

  setTimeout(() => {
    if (fail) {
      sendJson(res, 503, {
        error: {
          code: 'JOURNEY_UNAVAILABLE',
          message: 'The demo journey service is temporarily unavailable. Please try again.'
        }
      }, PUBLIC_CORS);
      return;
    }

    let corridorId = null;

    if (from || to) {
      if (!from || !to) {
        sendJson(res, 400, {
          error: { code: 'INVALID_REQUEST', message: 'Choose both a starting point and a destination.' }
        }, PUBLIC_CORS);
        return;
      }

      if (from === to) {
        sendJson(res, 400, {
          error: {
            code: 'SAME_PLACE',
            message: 'Your start and destination are the same. Pick two different places to plan a journey.'
          }
        }, PUBLIC_CORS);
        return;
      }

      corridorId = DEMO_DATA.supportedPairs[`${from}|${to}`] || null;
      if (!corridorId) {
        const bothKnown = Boolean(DEMO_DATA.places[from] && DEMO_DATA.places[to]);
        sendJson(res, 404, {
          error: {
            code: 'JOURNEY_NOT_FOUND',
            message: bothKnown
              ? 'No demo journey is prepared for this pair yet. Pick one of the quick corridors or reset to the demo journey.'
              : 'Unknown location. Choose a start and destination from Howrah, Sealdah, Esplanade, Park Street, Salt Lake Sector V, or Airport.'
          }
        }, PUBLIC_CORS);
        return;
      }
    } else if (corridorParam) {
      const aliasTarget = DEMO_DATA.corridorAliases && DEMO_DATA.corridorAliases[corridorParam];
      const candidate = Object.prototype.hasOwnProperty.call(DEMO_DATA.corridors, corridorParam) ? corridorParam : aliasTarget;
      corridorId = candidate && Object.prototype.hasOwnProperty.call(DEMO_DATA.corridors, candidate) ? candidate : null;
      if (!corridorId) {
        sendJson(res, 404, {
          error: {
            code: 'JOURNEY_NOT_FOUND',
            message: 'That demo corridor was not found. Choose one of the 30 prepared journeys across the six locations.'
          }
        }, PUBLIC_CORS);
        return;
      }
    } else {
      corridorId = 'howrah-park-street';
    }

    loadStore();
    sendJson(res, 200, buildJourneyResponse(corridorId), PUBLIC_CORS);
  }, API_DELAY_MS);
}

/* ---------- Admin auth ---------- */

const sessions = new Map();
const loginFailures = new Map();

function parseCookies(req) {
  const header = req.headers.cookie;
  const jar = {};
  if (!header) return jar;
  header.split(';').forEach((part) => {
    const index = part.indexOf('=');
    if (index < 0) return;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) jar[key] = decodeURIComponent(value);
  });
  return jar;
}

function getSession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return { token, ...session };
}

function createSession(username) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { username, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function sessionCookie(token, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSeconds}`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

function clientKey(req) {
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch (error) {
    return false;
  }
}

function guardOrigin(req, res) {
  if (isAllowedOrigin(req)) return true;
  sendError(res, 403, 'FORBIDDEN_ORIGIN', 'Cross-origin admin requests are not allowed.');
  return false;
}

function handleAdminLogin(req, res) {
  readJsonBody(req, res, (body) => {
    const username = cleanText(body.username, 80);
    const password = typeof body.password === 'string' ? body.password : '';
    const key = clientKey(req);
    const now = Date.now();
    let record = loginFailures.get(key);

    if (record && record.lockedUntil && record.lockedUntil <= now) {
      loginFailures.delete(key);
      record = null;
    }

    if (record && record.lockedUntil > now) {
      const waitSeconds = Math.max(1, Math.ceil((record.lockedUntil - now) / 1000));
      sendJson(res, 429, {
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          message: `Too many failed sign-in attempts. Try again in ${waitSeconds}s.`
        }
      });
      return;
    }

    // Demo mode: accept any credentials (including empty) for temporary development access.
    // This is explicitly NOT production authentication.
    const demoBypass = DEMO_MODE;
    const okUser = demoBypass || safeEqual(username, ADMIN_USERNAME);
    const okPassword = demoBypass || safeEqual(password, ADMIN_PASSWORD);

    if (!okUser || !okPassword) {
      const count = (record ? record.count : 0) + 1;
      if (count >= LOGIN_MAX_FAILURES) {
        loginFailures.set(key, { count: 0, lockedUntil: now + LOGIN_LOCK_MS });
        sendJson(res, 429, {
          error: {
            code: 'TOO_MANY_ATTEMPTS',
            message: 'Too many failed sign-in attempts. Try again in 60s.'
          }
        });
        return;
      }
      loginFailures.set(key, { count, lockedUntil: 0 });
      sendJson(res, 401, {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: `Incorrect username or password. ${LOGIN_MAX_FAILURES - count} attempt${LOGIN_MAX_FAILURES - count === 1 ? '' : 's'} left.`
        }
      });
      return;
    }

    loginFailures.delete(key);
    const token = createSession(ADMIN_USERNAME);
    sendJson(
      res,
      200,
      { authenticated: true, username: ADMIN_USERNAME, demoMode: demoBypass },
      { 'Set-Cookie': sessionCookie(token, Math.floor(SESSION_TTL_MS / 1000)) }
    );
  });
}

/* ---------- Public reports API ---------- */

const reportSubmissions = new Map();

function allowReportSubmission(ip) {
  const now = Date.now();
  const recent = (reportSubmissions.get(ip) || []).filter((stamp) => now - stamp < REPORT_RATE_WINDOW_MS);
  if (recent.length >= REPORT_RATE_MAX) {
    reportSubmissions.set(ip, recent);
    return false;
  }
  recent.push(now);
  reportSubmissions.set(ip, recent);
  return true;
}

function validateReportInput(body) {
  const errors = {};
  const corridorId = typeof body.corridorId === 'string' ? body.corridorId : '';
  if (!corridorId || !DEMO_DATA.corridors[corridorId]) {
    errors.corridorId = 'Unknown route. Reload the journey and try again.';
  }
  const type = typeof body.type === 'string' ? body.type : '';
  if (!REPORT_TYPES[type]) errors.type = 'Choose a valid problem type.';
  const location = cleanText(body.location, 80);
  if (location.length < 3) {
    errors.location = 'Add a street, stop, or landmark so other commuters can find the problem.';
  }
  const severity = typeof body.severity === 'string' ? body.severity : '';
  if (!SEVERITIES[severity]) errors.severity = 'Choose a severity level.';
  const details = cleanText(body.details, 240);
  return { errors, values: { corridorId, type, location, severity, details } };
}

function sendValidationError(res, errors, extraHeaders) {
  const firstKey = Object.keys(errors)[0];
  sendJson(
    res,
    400,
    { error: { code: 'VALIDATION_ERROR', message: errors[firstKey], fields: errors } },
    extraHeaders
  );
}

function handleReportCreate(req, res) {
  if (!allowReportSubmission(clientKey(req))) {
    sendJson(
      res,
      429,
      { error: { code: 'RATE_LIMITED', message: 'Too many reports sent from this device. Please wait a few minutes and try again.' } },
      PUBLIC_CORS
    );
    return;
  }

  readJsonBody(req, res, (body) => {
    const { errors, values } = validateReportInput(body);
    if (Object.keys(errors).length) {
      sendValidationError(res, errors, PUBLIC_CORS);
      return;
    }

    const data = loadStore();
    const meta = REPORT_TYPES[values.type];
    const existingTickets = new Set(data.reports.map((report) => report.ticket));
    const report = {
      id: randomId('report'),
      ticket: makeTicket(existingTickets),
      corridorId: values.corridorId,
      type: values.type,
      typeLabel: meta.label,
      title: meta.title,
      location: values.location,
      severity: values.severity,
      severityLabel: SEVERITIES[values.severity],
      details: values.details,
      message: values.details || meta.defaultMessage.replace('{location}', values.location),
      status: 'pending',
      createdAt: nowIso(),
      reviewedAt: null,
      reviewedBy: null,
      alertId: null,
      rejectReason: ''
    };
    data.reports.push(report);
    persistStore();

    sendJson(
      res,
      201,
      {
        message: 'Report received. An admin will review it before it is posted.',
        report: {
          id: report.id,
          ticket: report.ticket,
          corridorId: report.corridorId,
          status: report.status,
          type: report.type,
          typeLabel: report.typeLabel,
          location: report.location,
          severity: report.severity,
          severityLabel: report.severityLabel,
          message: report.message,
          createdAt: report.createdAt
        }
      },
      PUBLIC_CORS
    );
  });
}

function handleReportLookup(req, res, url) {
  const ids = String(url.searchParams.get('ids') || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 25);
  const wanted = new Set(ids);
  const reports = wanted.size
    ? loadStore()
        .reports
        .filter((report) => wanted.has(report.id))
        .map((report) => ({
          id: report.id,
          ticket: report.ticket,
          corridorId: report.corridorId,
          status: report.status,
          type: report.type,
          typeLabel: report.typeLabel,
          location: report.location,
          severity: report.severity,
          severityLabel: report.severityLabel,
          createdAt: report.createdAt,
          reviewedAt: report.reviewedAt,
          alertId: report.alertId
        }))
    : [];
  sendJson(res, 200, { reports }, PUBLIC_CORS);
}

/* ---------- Admin API ---------- */

function buildAdminData(username) {
  const data = loadStore();
  const alerts = data.alerts
    .filter((alert) => alert.status === 'published')
    .map(decorateAlert)
    .sort((a, b) => a.corridorId.localeCompare(b.corridorId) || (a.order - b.order));
  const reports = data.reports
    .map(decorateReport)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const corridors = Object.keys(DEMO_DATA.corridors).map((id) => ({
    id,
    label: corridorLabel(id),
    from: DEMO_DATA.corridors[id].summary.from.name,
    to: DEMO_DATA.corridors[id].summary.to.name,
    pendingCount: reports.filter((report) => report.corridorId === id && report.status === 'pending').length,
    publishedCount: alerts.filter((alert) => alert.corridorId === id).length
  }));
  const stats = {
    pending: reports.filter((report) => report.status === 'pending').length,
    approved: reports.filter((report) => report.status === 'approved').length,
    rejected: reports.filter((report) => report.status === 'rejected').length,
    published: alerts.length,
    sample: alerts.filter((alert) => alert.sample).length,
    admin: alerts.filter((alert) => alert.source === 'admin').length,
    reportsLive: alerts.filter((alert) => alert.source === 'report').length,
    buses: data.buses ? data.buses.length : 0,
    metros: data.metros ? data.metros.length : 0,
    transport: data.transport ? data.transport.length : 0,
    mapLocations: data.mapLocations ? data.mapLocations.length : 0
  };
  return { username, corridors, stats, alerts, reports, buses: data.buses || [], metros: data.metros || [], transport: data.transport || [], mapLocations: data.mapLocations || [], activities: data.activities || [], generatedAt: nowIso() };
}

function pickEnum(value, fallback, table) {
  if (value === undefined || value === null) return fallback;
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value) ? value : null;
}

function pickText(value, fallback, maxLength) {
  if (value === undefined || value === null) return fallback;
  return cleanText(value, maxLength);
}

function handleReportApprove(req, res, session, reportId, body) {
  const data = loadStore();
  const report = data.reports.find((item) => item.id === reportId);
  if (!report) {
    sendError(res, 404, 'REPORT_NOT_FOUND', 'That report was not found.');
    return;
  }
  if (report.status !== 'pending') {
    sendError(res, 409, 'REPORT_NOT_PENDING', 'This report has already been reviewed.');
    return;
  }

  const type = pickEnum(body.type, report.type, REPORT_TYPES);
  const severity = pickEnum(body.severity, report.severity, SEVERITIES);
  const location = pickText(body.location, report.location, 80);
  const rawTitle = pickText(body.title, '', 80);
  const rawMessage = pickText(body.message, report.message, 240);

  const fields = {};
  if (!type) fields.type = 'Choose a valid problem type.';
  if (!severity) fields.severity = 'Choose a severity level.';
  if (location.length < 3) fields.location = 'Add a location with at least 3 characters.';
  if (Object.keys(fields).length) {
    sendValidationError(res, fields);
    return;
  }

  const meta = REPORT_TYPES[type];
  const title = rawTitle.length >= 3 ? rawTitle : meta.title;
  const autoMessage = meta.defaultMessage.replace('{location}', location);
  const message = rawMessage.length >= 5 ? rawMessage : autoMessage;
  const stamp = nowIso();

  const alert = {
    id: randomId('alert'),
    corridorId: report.corridorId,
    order: nextOrder(report.corridorId),
    status: 'published',
    source: 'report',
    type,
    title,
    location,
    message,
    severity,
    severityLabel: SEVERITIES[severity],
    sample: false,
    userReport: true,
    verified: true,
    impact: '',
    reportId: report.id,
    ticket: report.ticket,
    createdAt: report.createdAt,
    updatedAt: stamp,
    publishedAt: stamp
  };

  report.type = type;
  report.typeLabel = meta.label;
  report.title = title;
  report.location = location;
  report.message = message;
  report.severity = severity;
  report.severityLabel = SEVERITIES[severity];
  report.status = 'approved';
  report.reviewedAt = stamp;
  report.reviewedBy = session.username;
  report.alertId = alert.id;
  report.rejectReason = '';

  data.alerts.push(alert);
  persistStore();

  sendJson(res, 200, {
    message: 'Report approved and posted below the disruption alerts.',
    report: decorateReport(report),
    alert: decorateAlert(alert)
  });
}

function handleReportReject(req, res, session, reportId, body) {
  const data = loadStore();
  const report = data.reports.find((item) => item.id === reportId);
  if (!report) {
    sendError(res, 404, 'REPORT_NOT_FOUND', 'That report was not found.');
    return;
  }
  if (report.status !== 'pending') {
    sendError(res, 409, 'REPORT_NOT_PENDING', 'This report has already been reviewed.');
    return;
  }

  report.status = 'rejected';
  report.reviewedAt = nowIso();
  report.reviewedBy = session.username;
  report.rejectReason = pickText(body.reason, '', 120);
  report.alertId = null;
  persistStore();

  sendJson(res, 200, {
    message: 'Report rejected. It was not posted to the commuter portal.',
    report: decorateReport(report)
  });
}

function handleAlertCreate(req, res, session, body) {
  const corridorId = typeof body.corridorId === 'string' ? body.corridorId : '';
  const type = pickEnum(body.type, undefined, REPORT_TYPES);
  const severity = pickEnum(body.severity, 'medium', SEVERITIES);
  const location = pickText(body.location, '', 80);
  const rawTitle = pickText(body.title, '', 80);
  const rawMessage = pickText(body.message, '', 240);
  const impact = pickText(body.impact, '', 140);

  const fields = {};
  if (!corridorId || !DEMO_DATA.corridors[corridorId]) fields.corridorId = 'Choose a valid route.';
  if (!type) fields.type = 'Choose a valid problem type.';
  if (!severity) fields.severity = 'Choose a severity level.';
  if (location.length < 3) fields.location = 'Add a location with at least 3 characters.';
  if (Object.keys(fields).length) {
    sendValidationError(res, fields);
    return;
  }

  const meta = REPORT_TYPES[type];
  const stamp = nowIso();
  const alert = {
    id: randomId('alert'),
    corridorId,
    order: nextOrder(corridorId),
    status: 'published',
    source: 'admin',
    type,
    title: rawTitle.length >= 3 ? rawTitle : meta.title,
    location,
    message: rawMessage.length >= 5 ? rawMessage : meta.defaultMessage.replace('{location}', location),
    severity,
    severityLabel: SEVERITIES[severity],
    sample: false,
    userReport: false,
    verified: false,
    impact,
    createdAt: stamp,
    updatedAt: stamp,
    publishedAt: stamp
  };

  loadStore().alerts.push(alert);
  persistStore();

  sendJson(res, 201, {
    message: 'Alert published on the commuter portal.',
    alert: decorateAlert(alert)
  });
}

function handleAlertUpdate(req, res, alertId, body) {
  const data = loadStore();
  const alert = data.alerts.find((item) => item.id === alertId);
  if (!alert) {
    sendError(res, 404, 'ALERT_NOT_FOUND', 'That alert was not found. It may have been deleted.');
    return;
  }

  const type = pickEnum(body.type, alert.type, REPORT_TYPES);
  const severity = pickEnum(body.severity, alert.severity, SEVERITIES);
  const title = pickText(body.title, alert.title, 80);
  const location = pickText(body.location, alert.location, 80);
  const message = pickText(body.message, alert.message, 240);
  const impact = pickText(body.impact, alert.impact, 140);

  const fields = {};
  if (!type) fields.type = 'Choose a valid problem type.';
  if (!severity) fields.severity = 'Choose a severity level.';
  if (title.length < 3) fields.title = 'Add a title with at least 3 characters.';
  if (location.length < 3) fields.location = 'Add a location with at least 3 characters.';
  if (message.length < 5) fields.message = 'Add a message with at least 5 characters.';
  if (Object.keys(fields).length) {
    sendValidationError(res, fields);
    return;
  }

  alert.type = type;
  alert.title = title;
  alert.location = location;
  alert.message = message;
  alert.severity = severity;
  alert.severityLabel = SEVERITIES[severity];
  alert.impact = impact;
  alert.updatedAt = nowIso();
  persistStore();

  sendJson(res, 200, {
    message: 'Alert changes saved and live on the commuter portal.',
    alert: decorateAlert(alert)
  });
}

function handleAlertDelete(req, res, alertId) {
  const data = loadStore();
  const index = data.alerts.findIndex((item) => item.id === alertId);
  if (index < 0) {
    sendError(res, 404, 'ALERT_NOT_FOUND', 'That alert was not found. It may already have been deleted.');
    return;
  }
  const [removed] = data.alerts.splice(index, 1);
  if (removed.source === 'report' && removed.reportId) {
    const sourceReport = data.reports.find((report) => report.id === removed.reportId);
    if (sourceReport) sourceReport.alertId = null;
  }
  persistStore();
  sendJson(res, 200, {
    message: 'Alert deleted from the commuter portal.',
    deleted: removed.id
  });
}

/* ---------- Generic CRUD helpers for transport / map collections ---------- */

function collectionNameFromPath(pathname) {
  const match = pathname.match(/^\/api\/admin\/(buses|metros|transport|mapLocations)$/);
  return match ? match[1] : null;
}

function itemIdFromPath(pathname) {
  const match = pathname.match(/^\/api\/admin\/(buses|metros|transport|mapLocations)\/([^/]+)$/);
  return match ? { collection: match[1], id: safeDecode(match[2]) } : null;
}

function validateCollection(collection) {
  return ['buses', 'metros', 'transport', 'mapLocations'].includes(collection);
}

function collectionDisplayName(collection) {
  const map = { buses: 'bus', metros: 'metro', transport: 'transport', mapLocations: 'map location' };
  return map[collection] || collection.slice(0, -1);
}

function findItem(data, collection, id) {
  return (data[collection] || []).find((item) => item.id === id) || null;
}

function handleGenericCreate(req, res, session, collection, body) {
  if (!validateCollection(collection)) {
    sendError(res, 400, 'INVALID_COLLECTION', 'Unknown collection.');
    return;
  }

  const id = typeof body.id === 'string' && body.id ? body.id : randomId(collection.slice(0, -1));
  const existing = loadStore();
  if ((existing[collection] || []).some((item) => item.id === id)) {
    sendError(res, 409, 'ITEM_EXISTS', 'An item with this ID already exists.');
    return;
  }

  const item = {
    id,
    ...body,
    createdAt: body.createdAt || nowIso(),
    updatedAt: nowIso(),
    createdBy: session.username,
    updatedBy: session.username
  };

  const data = loadStore();
  if (!data[collection]) data[collection] = [];
  data[collection].push(item);
  persistStore();

  logActivity(session.username, 'create', collection, id, null, item);

  sendJson(res, 201, {
    message: `${collectionDisplayName(collection)} created.`,
    item: decorateGenericItem(item)
  });
}

function handleGenericUpdate(req, res, session, collection, id, body) {
  if (!validateCollection(collection)) {
    sendError(res, 400, 'INVALID_COLLECTION', 'Unknown collection.');
    return;
  }

  const data = loadStore();
  const item = findItem(data, collection, id);
  if (!item) {
    sendError(res, 404, 'ITEM_NOT_FOUND', 'That item was not found.');
    return;
  }

  const previous = { ...item };
  const updates = { ...body };
  delete updates.id;
  delete updates.createdAt;
  delete updates.createdBy;

  Object.assign(item, updates, { updatedAt: nowIso(), updatedBy: session.username });
  persistStore();

  logActivity(session.username, 'update', collection, id, previous, item);

  sendJson(res, 200, {
    message: `${collectionDisplayName(collection)} updated.`,
    item: decorateGenericItem(item)
  });
}

function handleGenericDelete(req, res, session, collection, id) {
  if (!validateCollection(collection)) {
    sendError(res, 400, 'INVALID_COLLECTION', 'Unknown collection.');
    return;
  }

  const data = loadStore();
  const index = (data[collection] || []).findIndex((item) => item.id === id);
  if (index < 0) {
    sendError(res, 404, 'ITEM_NOT_FOUND', 'That item was not found.');
    return;
  }
  const [removed] = data[collection].splice(index, 1);
  persistStore();

  logActivity(session.username, 'delete', collection, id, removed, null);

  sendJson(res, 200, {
    message: `${collectionDisplayName(collection)} deleted.`,
    deleted: removed.id
  });
}

function decorateGenericItem(item) {
  return {
    ...item,
    typeLabel: item.typeLabel || item.type || item.category || 'Item'
  };
}

function logActivity(username, action, collection, itemId, previous, current) {
  const activity = {
    id: randomId('activity'),
    username,
    action,
    collection,
    itemId,
    previous,
    current,
    createdAt: nowIso()
  };
  const data = loadStore();
  if (!data.activities) data.activities = [];
  data.activities.unshift(activity);
  // Keep only last 500 activities
  if (data.activities.length > 500) data.activities.length = 500;
  persistStore();
}

/* ---------- Admin route extensions ---------- */

function handleAdminRoute(req, res, url) {
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (pathname === '/api/admin/session') {
    if (method !== 'GET') {
      methodNotAllowed(res, 'GET');
      return;
    }
    const session = getSession(req);
    sendJson(res, 200, {
      authenticated: Boolean(session),
      username: session ? session.username : undefined,
      defaultLogin: USING_DEFAULT_ADMIN
    });
    return;
  }

  if (pathname === '/api/admin/login') {
    if (method !== 'POST') {
      methodNotAllowed(res, 'POST');
      return;
    }
    if (!guardOrigin(req, res)) return;
    handleAdminLogin(req, res);
    return;
  }

  if (pathname === '/api/admin/logout') {
    if (method !== 'POST') {
      methodNotAllowed(res, 'POST');
      return;
    }
    if (!guardOrigin(req, res)) return;
    const session = getSession(req);
    if (session) sessions.delete(session.token);
    sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
    return;
  }

  /* Everything below requires a signed-in admin. */
  const session = getSession(req);
  if (!session) {
    sendError(res, 401, 'UNAUTHORIZED', 'Admin sign-in required.');
    return;
  }

  if (pathname === '/api/admin/data') {
    if (method !== 'GET') {
      methodNotAllowed(res, 'GET');
      return;
    }
    sendJson(res, 200, buildAdminData(session.username));
    return;
  }

  if (pathname === '/api/admin/alerts') {
    if (method !== 'POST') {
      methodNotAllowed(res, 'POST');
      return;
    }
    if (!guardOrigin(req, res)) return;
    readJsonBody(req, res, (body) => handleAlertCreate(req, res, session, body));
    return;
  }

  if (pathname === '/api/admin/reset') {
    if (method !== 'POST') {
      methodNotAllowed(res, 'POST');
      return;
    }
    if (!guardOrigin(req, res)) return;
    store = seedStore();
    persistStore();
    sendJson(res, 200, {
      message: 'Demo data reset to the original sample alerts.',
      alerts: store.alerts.length,
      reports: 0
    });
    return;
  }

  const reportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)\/(approve|reject)$/);
  if (reportMatch) {
    const reportId = safeDecode(reportMatch[1]);
    const action = reportMatch[2];
    if (method !== 'POST') {
      methodNotAllowed(res, 'POST');
      return;
    }
    if (!guardOrigin(req, res)) return;
    readJsonBody(req, res, (body) => {
      if (action === 'approve') handleReportApprove(req, res, session, reportId, body);
      else handleReportReject(req, res, session, reportId, body);
    });
    return;
  }

  const alertMatch = pathname.match(/^\/api\/admin\/alerts\/([^/]+)$/);
  if (alertMatch) {
    const alertId = safeDecode(alertMatch[1]);
    if (method === 'PUT' || method === 'PATCH') {
      if (!guardOrigin(req, res)) return;
      readJsonBody(req, res, (body) => handleAlertUpdate(req, res, alertId, body));
      return;
    }
    if (method === 'DELETE') {
      if (!guardOrigin(req, res)) return;
      handleAlertDelete(req, res, alertId);
      return;
    }
    methodNotAllowed(res, 'PUT, PATCH, DELETE');
    return;
  }

  /* ---------- Generic collection CRUD: buses, metros, transport, mapLocations ---------- */

  const collection = collectionNameFromPath(pathname);
  if (collection) {
    if (method === 'GET') {
      if (!guardOrigin(req, res)) return;
      const data = loadStore();
      const items = (data[collection] || []).map(decorateGenericItem);
      sendJson(res, 200, { items, count: items.length });
      return;
    }
    if (method === 'POST') {
      if (!guardOrigin(req, res)) return;
      readJsonBody(req, res, (body) => handleGenericCreate(req, res, session, collection, body));
      return;
    }
  }

  const itemMatch = itemIdFromPath(pathname);
  if (itemMatch) {
    const { collection: coll, id: itemId } = itemMatch;
    if (method === 'PUT' || method === 'PATCH') {
      if (!guardOrigin(req, res)) return;
      readJsonBody(req, res, (body) => handleGenericUpdate(req, res, session, coll, itemId, body));
      return;
    }
    if (method === 'DELETE') {
      if (!guardOrigin(req, res)) return;
      handleGenericDelete(req, res, session, coll, itemId);
      return;
    }
    methodNotAllowed(res, 'PUT, PATCH, DELETE');
    return;
  }

  /* ---------- Activities ---------- */

  if (pathname === '/api/admin/activities') {
    if (method === 'GET') {
      if (!guardOrigin(req, res)) return;
      const data = loadStore();
      sendJson(res, 200, { activities: data.activities || [], count: (data.activities || []).length });
      return;
    }
    if (method === 'POST') {
      if (!guardOrigin(req, res)) return;
      readJsonBody(req, res, (body) => {
        logActivity(session.username, body.action || 'note', body.collection || 'system', body.itemId || null, body.previous || null, body.current || null);
        sendJson(res, 201, { message: 'Activity logged.' });
      });
      return;
    }
    methodNotAllowed(res, 'GET, POST');
    return;
  }

  sendError(res, 404, 'NOT_FOUND', 'Admin API endpoint not found.');
}

/* ---------- Static files ---------- */

function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (error) {
    sendText(res, 400, 'Bad request');
    return;
  }

  const mappedPath = STATIC_FILES[pathname];
  if (!mappedPath) {
    sendText(res, 404, 'Not found');
    return;
  }

  const filePath = fs.existsSync(mappedPath) ? mappedPath : path.join(process.cwd(), path.basename(mappedPath));
  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendText(res, 404, 'Not found');
      return;
    }

    const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache'
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Unable to read file');
    });
    stream.pipe(res);
  });
}

/* ---------- HTTP server ---------- */

function handleRequest(req, res) {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.searchParams.has('__path')) {
      const rawPath = (url.searchParams.get('__path') || '').replace(/^\/+/, '');
      url.pathname = `/${rawPath}`;
      url.searchParams.delete('__path');
    } else if (url.pathname === '/api/index.js' || url.pathname === '/api/index') {
      url.pathname = '/';
    }
  } catch (error) {
    sendText(res, 400, 'Bad request');
    return;
  }

  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (pathname === '/journeys/demo-journey') {
    handleDemoJourney(req, res, url);
    return;
  }

  if (pathname === '/api/reports') {
    if (method === 'OPTIONS') {
      res.writeHead(204, PUBLIC_PREFLIGHT_HEADERS);
      res.end();
      return;
    }
    if (method !== 'POST') {
      sendJson(
        res,
        405,
        { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST /api/reports to submit a report for admin verification.' } },
        { ...PUBLIC_CORS, Allow: 'POST, OPTIONS' }
      );
      return;
    }
    handleReportCreate(req, res);
    return;
  }

  if (pathname === '/api/reports/lookup') {
    if (method === 'OPTIONS') {
      res.writeHead(204, PUBLIC_PREFLIGHT_HEADERS);
      res.end();
      return;
    }
    if (method !== 'GET') {
      sendJson(
        res,
        405,
        { error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET /api/reports/lookup.' } },
        { ...PUBLIC_CORS, Allow: 'GET, OPTIONS' }
      );
      return;
    }
    handleReportLookup(req, res, url);
    return;
  }

  if (pathname.startsWith('/api/admin/')) {
    handleAdminRoute(req, res, url);
    return;
  }

  if (pathname.startsWith('/api/')) {
    sendError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }

  serveStatic(req, res, url);
}

const server = http.createServer(handleRequest);

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Try: $env:PORT=3001; npm start`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

if (require.main === module) {
  server.listen(PORT, () => {
    const saved = loadStore();
    console.log(`TRANSITX running at http://localhost:${PORT}`);
    console.log(`App entry:    http://localhost:${PORT}/  (splash → welcome → role selection)`);
    console.log(`User portal:  http://localhost:${PORT}/user`);
    console.log(`Admin portal: http://localhost:${PORT}/admin`);
    console.log(`API endpoint: http://localhost:${PORT}/journeys/demo-journey`);
    console.log(`Prepared journeys: ${Object.keys(DEMO_DATA.corridors).length} across ${Object.keys(DEMO_DATA.places).length} locations`);
    console.log(`Store: ${saved.alerts.length} published alerts, ${saved.reports.length} reports (${STORE_FILE})`);
    console.log(`Admin login: ${ADMIN_USERNAME} / ${ADMIN_PASSWORD} (demo defaults; override with ADMIN_USERNAME and ADMIN_PASSWORD)`);
    if (DEMO_MODE) {
      console.log('Demo mode: ON — admin login accepts any credentials (temporary development bypass)');
    } else {
      console.log('Demo mode: OFF — admin login requires valid credentials');
    }
  });
}

module.exports = handleRequest;
