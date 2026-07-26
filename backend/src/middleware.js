import crypto from 'node:crypto';
import { COOKIE_NAME, CSRF_COOKIE, config } from './config.js';
import { verifyToken } from './lib/token.js';

/** Exige um JWT válido no cookie HttpOnly. Popula req.userId. */
export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const payload = token && verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Não autenticado.' });
  req.userId = payload.sub;
  req.userEmail = payload.email;
  req.userRole = payload.role;
  next();
}

/** Exige que o usuário autenticado seja admin. */
export function requireAdmin(req, res, next) {
  if (req.userRole !== 'admin') return res.status(403).json({ error: 'Acesso restrito ao administrador.' });
  next();
}

/** Emite/garante o cookie CSRF (double-submit). Não HttpOnly: o JS precisa lê-lo. */
export function issueCsrf(req, res, next) {
  let token = req.cookies?.[CSRF_COOKIE];
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false, secure: config.cookieSecure, sameSite: config.cookieSameSite, path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
  req.csrfToken = token;
  next();
}

/** Valida o header X-CSRF-Token contra o cookie (proteção CSRF em mutações). */
export function verifyCsrf(req, res, next) {
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Token CSRF inválido.' });
  }
  next();
}

/** Valida o body com um schema Zod. */
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Dados inválidos.', details: result.error.flatten().fieldErrors });
    }
    req.data = result.data;
    next();
  };
}

/** Handler de erro central. */
export function errorHandler(err, req, res, _next) {
  console.error('[erro]', err?.message || err);
  if (res.headersSent) return;
  res.status(err.status || 500).json({ error: err.publicMessage || 'Erro interno do servidor.' });
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Recurso não encontrado.' });
}
