import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import db from '../database/db.js';

// Read signing secret from environment or generate an in-memory fallback per process
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret() {
  return process.env.JWT_SECRET || EPHEMERAL_SECRET;
}

export const SESSION_COOKIE_NAME = 'panna_session';

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex > 0) {
      const key = part.slice(0, eqIndex).trim();
      const val = part.slice(eqIndex + 1).trim();
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function isMutatingMethod(method) {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function verifySameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!origin || !host) {
    // Allow non-browser or same-origin requests lacking Origin only if custom header is present
    return Boolean(req.headers['x-requested-with']);
  }
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function requireAuth(req, res, next) {
  let token = null;
  let usedCookieAuth = false;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      token = cookies[SESSION_COOKIE_NAME];
      usedCookieAuth = true;
    }
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  // Enforce Origin check on state-changing requests authenticated solely via cookie
  if (usedCookieAuth && isMutatingMethod(req.method) && !verifySameOrigin(req)) {
    return res.status(403).json({ error: 'Cross-origin request rejected.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = db
      .prepare('SELECT id, name, email, created_at FROM Users WHERE id = ?')
      .get(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'User account not found. Please sign in again.' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
