import 'dotenv/config';

const bool = (v, d = false) => (v == null ? d : String(v).toLowerCase() === 'true');

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret',
  cookieSecret: process.env.COOKIE_SECRET || 'dev-insecure-cookie-secret',
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  cookieSecure: bool(process.env.COOKIE_SECURE, false),
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:8000')
    .split(',').map((s) => s.trim()).filter(Boolean),
};

export const COOKIE_NAME = 'portal_token';
export const CSRF_COOKIE = 'portal_csrf';
