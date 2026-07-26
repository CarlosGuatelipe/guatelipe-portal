import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { config } from './config.js';
import { errorHandler, notFound } from './middleware.js';
import authRoutes from './routes/auth.js';
import portalRoutes from './routes/portal.js';
import adminRoutes from './routes/admin.js';
import webhookRoutes from './routes/webhooks.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
  const hasFrontend = existsSync(publicDir);

  // Segurança de cabeçalhos. CSP desligado porque o mesmo serviço serve o
  // frontend (scripts inline + Google Fonts); a API é JSON e não depende de CSP.
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  // CORS com credenciais (cookies) — só origens permitidas
  app.use(cors({
    origin(origin, cb) {
      // Sem origin (same-origin/navegação/curl) ou na allowlist: libera headers CORS.
      // Origens fora da lista: NÃO bloqueia a requisição (só não envia os headers),
      // permitindo navegações top-level (ex.: o POST de retorno do Google) e mantendo
      // a proteção — o browser bloqueia a leitura de respostas por fetch de outra origem.
      if (!origin || !config.isProd || config.allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  }));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' })); // retorno do Google (redirect mode)
  app.use(cookieParser(config.cookieSecret));

  // Rate limit global
  app.use('/api', rateLimit({ windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false }));
  // Rate limit mais rígido no login (anti brute-force)
  app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60_000, max: 10, message: { error: 'Muitas tentativas. Tente novamente em alguns minutos.' } }));

  // Health
  app.get('/health', (req, res) => res.json({ ok: true, service: 'portal-backend', ts: Date.now() }));
  if (!hasFrontend) app.get('/', (req, res) => res.json({ service: 'Guatelipe — Portal do Cliente API', status: 'online' }));

  // Rotas da API
  app.use('/api/auth', authRoutes);
  app.use('/api/portal', portalRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/webhooks', webhookRoutes); // públicas (Mercado Pago)
  app.use('/api', notFound);

  // Frontend na mesma origem (produção): serve public/ e index.html na raiz
  if (hasFrontend) {
    app.use(express.static(publicDir, { extensions: ['html'] }));
    app.get('/', (req, res) => res.sendFile(join(publicDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
