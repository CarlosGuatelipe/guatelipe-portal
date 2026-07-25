import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, verifyCsrf, validate } from '../middleware.js';
import { messageSchema, requestSchema, profileSchema, settingsSchema } from '../validation.js';
import { buildPortalPayload } from '../lib/serialize.js';
import { emitToUser } from '../realtime.js';

const router = Router();
router.use(requireAuth);

// Empurra o estado agregado atualizado para as conexões do usuário.
async function pushChange(userId, extraEvent, extraPayload) {
  const payload = await buildPortalPayload(userId);
  emitToUser(userId, 'portal:change', payload);
  if (extraEvent) emitToUser(userId, extraEvent, extraPayload);
  return payload;
}

// GET /api/portal — estado completo do portal do cliente
router.get('/', async (req, res, next) => {
  try {
    const payload = await buildPortalPayload(req.userId);
    if (!payload) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json(payload);
  } catch (e) { next(e); }
});

// POST /api/portal/messages — cliente envia mensagem
router.post('/messages', verifyCsrf, validate(messageSchema), async (req, res, next) => {
  try {
    const msg = await prisma.message.create({
      data: { userId: req.userId, from: 'me', text: req.data.text, at: new Date().toISOString(), read: true },
    });
    await pushChange(req.userId, 'portal:message', { id: msg.id, from: 'me', text: msg.text, at: msg.at, read: true });
    res.status(201).json({ message: { id: msg.id, from: msg.from, text: msg.text, at: msg.at, read: msg.read } });
  } catch (e) { next(e); }
});

// POST /api/portal/messages/read — marca mensagens do time como lidas
router.post('/messages/read', verifyCsrf, async (req, res, next) => {
  try {
    await prisma.message.updateMany({ where: { userId: req.userId, from: 'them', read: false }, data: { read: true } });
    await prisma.notification.updateMany({ where: { userId: req.userId, type: 'message', read: false }, data: { read: true } });
    await pushChange(req.userId);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// POST /api/portal/requests — abre solicitação (aparece no CRM do admin)
router.post('/requests', verifyCsrf, validate(requestSchema), async (req, res, next) => {
  try {
    const r = await prisma.request.create({
      data: {
        userId: req.userId, title: req.data.title, desc: req.data.desc,
        category: req.data.category, priority: req.data.priority, status: 'Em análise',
        at: new Date().toISOString().slice(0, 10),
      },
    });
    await prisma.notification.create({
      data: { userId: req.userId, type: 'update', text: `Solicitação enviada: <b>${r.title}</b>.`, at: new Date().toISOString(), read: false, order: 0 },
    });
    await pushChange(req.userId, 'portal:request', r);
    res.status(201).json({ request: r });
  } catch (e) { next(e); }
});

// POST /api/portal/notifications/read
router.post('/notifications/read', verifyCsrf, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.userId, read: false }, data: { read: true } });
    await pushChange(req.userId);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// PATCH /api/portal/profile — cliente atualiza dados
router.patch('/profile', verifyCsrf, validate(profileSchema), async (req, res, next) => {
  try {
    const { fullName, company, email, phone, password } = req.data;
    const initials = fullName.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const data = { fullName, company, email: email.toLowerCase(), phone, avatarInitials: initials, name: fullName.split(/\s+/)[0] };
    if (password) data.passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id: req.userId }, data });
    const payload = await pushChange(req.userId);
    res.json({ client: payload.client });
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'E-mail já em uso.' });
    next(e);
  }
});

// PATCH /api/portal/settings — preferências/notificações
router.patch('/settings', verifyCsrf, validate(settingsSchema), async (req, res, next) => {
  try {
    await prisma.user.update({ where: { id: req.userId }, data: req.data });
    const payload = await pushChange(req.userId);
    res.json({ client: payload.client });
  } catch (e) { next(e); }
});

export default router;
