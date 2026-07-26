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

// POST /api/auth/register — cadastro público DESATIVADO por segurança.
// Clientes são criados pelo administrador (/api/admin/clients). Para reabrir,
// defina ALLOW_PUBLIC_REGISTER=true no ambiente.
router.post('/register', validate(registerSchema), issueCsrf, async (req, res, next) => {
  try {
    if (String(process.env.ALLOW_PUBLIC_REGISTER || 'false').toLowerCase() !== 'true') {
      return res.status(403).json({ error: 'Cadastro fechado. Fale com o administrador para criar seu acesso.' });
    }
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

// Verifica o ID token do Google e loga/cria o cliente. Lança { status, message }.
async function resolveGoogleUser(credential) {
  if (!config.googleClientId) throw { status: 503, message: 'Login com Google não configurado.' };
  if (!credential || typeof credential !== 'string') throw { status: 400, message: 'Token do Google ausente.' };

  const resp = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!resp.ok) throw { status: 401, message: 'Token do Google inválido.' };
  const info = await resp.json();

  const audOk = info.aud === config.googleClientId;
  const emailOk = info.email && (info.email_verified === true || info.email_verified === 'true');
  if (!audOk || !emailOk) throw { status: 401, message: 'Não foi possível validar sua conta Google.' };

  const email = info.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    if (config.googleRestrictToExisting) throw { status: 403, message: 'Sua conta ainda não foi liberada. Fale com o Guatelipe.' };
    const fullName = info.name || email.split('@')[0];
    const initials = fullName.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const passwordHash = await bcrypt.hash('google:' + info.sub + ':' + Date.now(), 10);
    user = await prisma.user.create({
      data: { email, passwordHash, fullName, name: fullName.split(/\s+/)[0], avatarInitials: initials, memberSince: new Date().toISOString().slice(0, 10) },
    });
  }
  return user;
}

// POST /api/auth/google — login Google via fetch (modo popup; fallback JSON).
router.post('/google', issueCsrf, async (req, res, next) => {
  try {
    const user = await resolveGoogleUser(req.body?.credential);
    setAuthCookie(res, signToken({ sub: user.id, email: user.email, role: user.role }));
    res.json({ user: publicUser(user), csrfToken: req.csrfToken });
  } catch (e) {
    if (e && e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

// POST /api/auth/google/callback — retorno do Google no MODO REDIRECIONAMENTO
// (sem popup; à prova de bloqueio de cookies de terceiros). O Google faz um
// POST form com { credential, g_csrf_token }. Verifica CSRF (double-submit do
// Google), loga, e redireciona pro front finalizar a sessão.
router.post('/google/callback', async (req, res) => {
  try {
    const bodyCsrf = req.body?.g_csrf_token;
    const cookieCsrf = req.cookies?.g_csrf_token;
    // Se ambos existirem, precisam bater (o ID token já é verificado no servidor).
    if (bodyCsrf && cookieCsrf && bodyCsrf !== cookieCsrf) return res.redirect('/login.html?gerr=csrf');
    const user = await resolveGoogleUser(req.body?.credential);
    setAuthCookie(res, signToken({ sub: user.id, email: user.email, role: user.role }));
    res.redirect('/login.html?ga=1');
  } catch (e) {
    res.redirect('/login.html?gerr=' + encodeURIComponent((e && e.message) || 'falha'));
  }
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
