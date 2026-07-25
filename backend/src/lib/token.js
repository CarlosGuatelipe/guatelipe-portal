import jwt from 'jsonwebtoken';
import { config, COOKIE_NAME } from '../config.js';

export function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpires });
}

export function verifyToken(token) {
  try { return jwt.verify(token, config.jwtSecret); } catch { return null; }
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/', sameSite: config.cookieSameSite, secure: config.cookieSecure });
}

// Extrai token dos cookies (usado tanto no HTTP quanto no handshake do Socket.IO)
export function tokenFromCookieHeader(cookieHeader, cookieParser) {
  if (!cookieHeader) return null;
  const parsed = cookieParser(cookieHeader);
  return parsed[COOKIE_NAME] || null;
}
