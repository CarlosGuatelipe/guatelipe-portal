import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../lib/token.js';
import { requireAuth, validate, issueCsrf } from '../middleware.js';
import { loginSchema, registerSchema } from '../validation.js';
import { config } from '../config.js';

const router = Router();

const publicUser = (u) => ({
  name: u.name, fullName: u.fullName, email: u.email, company: u.company,
  avatarInitials: u.avatarInitials, plan: u.plan, role: u.role,
});

// GET /api/auth/csrf — entrega/renova o cookie CSRF e devolve o token
router.get('/csrf', issueCsrf, (req, res) => res.json({ csrfToken: req.csrfToken }));

// POST /api/auth/login
router.post('/login', validate(loginSchema), issueCsrf, async (req, res, next) => {
  try {
    const { email, password } = req.data;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Comparação sempre executada (evita user-enumeration por timing)
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidin');
    if (!user || !ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);
    res.json({ user: publicUser(user), csrfToken: req.csrfToken });
  } catch (e) { next(e); }
});

// POST /api/auth/register (opcional — cria novo cliente)
router.post('/register', validate(registerSchema), issueCsrf, async (req, res, next) => {
  try {
    const { email, password, fullName, company } = req.data;
    const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (exists) return res.status(409).json({ error: 'E-mail já cadastrado.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const initials = fullName.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(), passwordHash, fullName, name: fullName.split(/\s+/)[0],
        company: company || '', avatarInitials: initials, memberSince: new Date().toISOString().slice(0, 10),
      },
    });
    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);
    res.status(201).json({ user: publicUser(user), csrfToken: req.csrfToken });
  } catch (e) { next(e); }
});

// POST /api/auth/google — login com Google (Sign in with Google)
// Recebe o ID token do Google (credential), verifica no servidor e loga/cria o cliente.
router.post('/google', issueCsrf, async (req, res, next) => {
  try {
    if (!config.googleClientId) return res.status(503).json({ error: 'Login com Google não configurado.' });
    const credential = req.body?.credential;
    if (!credential || typeof credential !== 'string') return res.status(400).json({ error: 'Token do Google ausente.' });

    // Verificação server-side do ID token junto ao Google
    const resp = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
    if (!resp.ok) return res.status(401).json({ error: 'Token do Google inválido.' });
    const info = await resp.json();

    const audOk = info.aud === config.googleClientId;
    const emailOk = info.email && (info.email_verified === true || info.email_verified === 'true');
    if (!audOk || !emailOk) return res.status(401).json({ error: 'Não foi possível validar sua conta Google.' });

    const email = info.email.toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      if (config.googleRestrictToExisting) {
        return res.status(403).json({ error: 'Sua conta ainda não foi liberada. Fale com o Guatelipe para criar seu acesso.' });
      }
      const fullName = info.name || email.split('@')[0];
      const initials = fullName.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      // Sem senha utilizável (login só por Google): hash aleatório
      const passwordHash = await bcrypt.hash('google:' + info.sub + ':' + Date.now(), 10);
      user = await prisma.user.create({
        data: {
          email, passwordHash, fullName, name: fullName.split(/\s+/)[0],
          avatarInitials: initials, memberSince: new Date().toISOString().slice(0, 10),
        },
      });
    }

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);
    res.json({ user: publicUser(user), csrfToken: req.csrfToken });
  } catch (e) { next(e); }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => { clearAuthCookie(res); res.json({ ok: true }); });

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(401).json({ error: 'Sessão inválida.' });
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
});

export default router;
