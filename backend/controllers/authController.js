import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../database/db.js';
import { getJwtSecret, SESSION_COOKIE_NAME } from '../middleware/authMiddleware.js';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '7d';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
}

function setSessionCookie(req, res, token) {
  const secure = isSecureRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(COOKIE_MAX_AGE_MS / 1000)}`,
  ];

  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const secure = isSecureRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];

  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

function createToken(userId) {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: TOKEN_EXPIRY });
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = db
      .prepare('SELECT id FROM Users WHERE email = ?')
      .get(cleanEmail);

    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const result = db
      .prepare('INSERT INTO Users (name, email, password) VALUES (?, ?, ?)')
      .run(cleanName, cleanEmail, hashedPassword);

    const user = db
      .prepare('SELECT id, name, email, created_at FROM Users WHERE id = ?')
      .get(result.lastInsertRowid);

    const token = createToken(user.id);
    setSessionCookie(req, res, token);

    return res.status(201).json({
      message: 'Account created successfully.',
      user,
      token,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!isValidEmail(email) || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Please provide both a valid email and password.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRow = db
      .prepare('SELECT id, name, email, password, created_at FROM Users WHERE email = ?')
      .get(cleanEmail);

    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      created_at: userRow.created_at,
    };

    const token = createToken(user.id);
    setSessionCookie(req, res, token);

    return res.json({
      message: 'Signed in successfully.',
      user,
      token,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  clearSessionCookie(req, res);
  return res.json({ message: 'Logged out successfully.' });
}

export function getMe(req, res) {
  const token = createToken(req.user.id);
  return res.json({
    user: req.user,
    token,
  });
}
