import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;

// Server-side admin auth (override with ADMIN_EMAIL / ADMIN_PASSWORD_HASH env vars in production)
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'gramathukalam@gmail.com').toLowerCase();
const ADMIN_PASSWORD_HASH =
  process.env.ADMIN_PASSWORD_HASH ||
  '58ee4579c345c9e407ab8dfa1cb5e3c6:ffdb517c311afe4e16177b91159ebd699354812554a34927c62533adc8ac8d5416c0e4f144ff02ceff463a6cb6f9bbd78101702c2ab0a4ed0c0f9c2a6fa80d27';

// Server-side vendor demo auth (override with VENDOR_DEMO_PASSWORD_HASH env var in production)
const VENDOR_DEMO_PASSWORD_HASH =
  process.env.VENDOR_DEMO_PASSWORD_HASH ||
  'c8454549dfebbdf9dd2551aea132a794:5e5aa80ef6888114fbc4a380a942a88daa8497dc3d914b737d4a43cdc9b4931cc20e8ecd98a7603c78cb5ea9b25be83946fc9f9998f75c6b5c57e21d312ef4ca';

const sessions = new Map(); // token -> { email, expiresAt }
const vendorSessions = new Map(); // token -> { vendorId, email, expiresAt }
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function getSession(req) {
  const token = parseCookies(req).gk_admin;
  if (!token) return null;
  const s = sessions.get(token);
  if (!s) return null;
  if (Date.now() > s.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return { token, ...s };
}

function getVendorSession(req) {
  const token = parseCookies(req).gk_vendor;
  if (!token) return null;
  const s = vendorSessions.get(token);
  if (!s) return null;
  if (Date.now() > s.expiresAt) {
    vendorSessions.delete(token);
    return null;
  }
  return { token, ...s };
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(String(password || ''), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 65536) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/admin/me' && req.method === 'GET') {
    const s = getSession(req);
    if (!s) {
      sendJson(res, 200, { authenticated: false });
      return;
    }
    sendJson(res, 200, { authenticated: true, email: s.email });
    return;
  }

  if (urlPath === '/api/admin/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const emailBuf = Buffer.from(email);
      const targetBuf = Buffer.from(ADMIN_EMAIL);
      const emailMatch = emailBuf.length === targetBuf.length && crypto.timingSafeEqual(emailBuf, targetBuf);
      const passMatch = verifyPassword(password, ADMIN_PASSWORD_HASH);

      if (!emailMatch || !passMatch) {
        sendJson(res, 401, { ok: false, error: 'Invalid admin email or password.' });
        return;
      }

      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { email: ADMIN_EMAIL, expiresAt: Date.now() + SESSION_TTL_MS });
      sendJson(
        res,
        200,
        { ok: true, email: ADMIN_EMAIL },
        { 'Set-Cookie': `gk_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_MS / 1000}` }
      );
      return;
    } catch {
      sendJson(res, 400, { ok: false, error: 'Bad request.' });
      return;
    }
  }

  if (urlPath === '/api/admin/logout' && req.method === 'POST') {
    const s = getSession(req);
    if (s) sessions.delete(s.token);
    sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'gk_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' }
    );
    return;
  }

  // Vendor Portal Auth Routes
  if (urlPath === '/api/vendor/me' && req.method === 'GET') {
    const s = getVendorSession(req);
    if (!s) {
      sendJson(res, 200, { authenticated: false });
      return;
    }
    sendJson(res, 200, { authenticated: true, vendorId: s.vendorId, email: s.email });
    return;
  }

  if (urlPath === '/api/vendor/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const vendorIdRaw = String(body.vendorId || '').trim().toLowerCase();
      const password = String(body.password || '');

      let resolvedVendorId = vendorIdRaw;
      let resolvedEmail = email;
      if (!resolvedVendorId && email.includes('@')) {
        resolvedVendorId = email.split('@')[0];
      }
      if (!resolvedEmail && resolvedVendorId) {
        resolvedEmail = `${resolvedVendorId}@gramathukalam.in`;
      }

      if (!resolvedVendorId || !/^[a-z0-9-]{2,60}$/.test(resolvedVendorId)) {
        sendJson(res, 400, { ok: false, error: 'Select a valid vendor or enter a vendor email.' });
        return;
      }

      if (!verifyPassword(password, VENDOR_DEMO_PASSWORD_HASH)) {
        sendJson(res, 401, { ok: false, error: 'Invalid vendor credentials.' });
        return;
      }

      const token = crypto.randomBytes(24).toString('hex');
      vendorSessions.set(token, {
        vendorId: resolvedVendorId,
        email: resolvedEmail,
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      sendJson(
        res,
        200,
        { ok: true, vendorId: resolvedVendorId, email: resolvedEmail },
        { 'Set-Cookie': `gk_vendor=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_MS / 1000}` }
      );
      return;
    } catch {
      sendJson(res, 400, { ok: false, error: 'Bad request.' });
      return;
    }
  }

  if (urlPath === '/api/vendor/logout' && req.method === 'POST') {
    const s = getVendorSession(req);
    if (s) vendorSessions.delete(s.token);
    sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'gk_vendor=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' }
    );
    return;
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (relPath.startsWith('images/')) {
    relPath = path.join('public', relPath);
  }
  const filePath = path.resolve(__dirname, relPath);
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Pandamartru Vanigam running at http://127.0.0.1:${PORT}`);
});
