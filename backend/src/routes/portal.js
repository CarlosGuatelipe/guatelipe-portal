import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, verifyCsrf, validate } from '../middleware.js';
import { messageSchema, requestSchema, profileSchema, settingsSchema } from '../validation.js';
import { buildPortalPayload } from '../lib/serialize.js';
import { emitToUser } from '../realtime.js';
import { config } from '../config.js';
import { escHtml } from '../lib/util.js';
import { createPixPayment, getPaymentStatus } from '../lib/mercadopago.js';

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
      data: { userId: req.userId, type: 'update', text: `Solicitação enviada: <b>${escHtml(r.title)}</b>.`, at: new Date().toISOString(), read: false, order: 0 },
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

// POST /api/portal/payments/:id/pix — cliente gera cobrança PIX (Mercado Pago)
router.post('/payments/:id/pix', verifyCsrf, async (req, res, next) => {
  try {
    if (!config.mercadoPagoToken) return res.status(503).json({ error: 'Pagamento por PIX não configurado.' });
    const item = await prisma.paymentItem.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!item) return res.status(404).json({ error: 'Cobrança não encontrada.' });
    if (item.status === 'paid') return res.status(400).json({ error: 'Esta cobrança já foi paga.' });
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    const pix = await createPixPayment({
      amount: item.amount, description: item.label + ' — Guatelipe Web Development',
      email: user.email, idempotencyKey: item.id + '-' + Date.now(),
    });
    await prisma.paymentItem.update({ where: { id: item.id }, data: { providerId: pix.id } });
    res.json({ qrCode: pix.qrCode, qrCodeBase64: pix.qrCodeBase64, ticketUrl: pix.ticketUrl });
  } catch (e) { next(e); }
});

// GET /api/portal/payments/:id/pix-status — verifica e confirma o pagamento
router.get('/payments/:id/pix-status', async (req, res, next) => {
  try {
    const item = await prisma.paymentItem.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!item) return res.status(404).json({ error: 'Cobrança não encontrada.' });
    if (item.status === 'paid') return res.json({ status: 'paid' });
    if (!item.providerId) return res.json({ status: 'pending' });
    const st = await getPaymentStatus(item.providerId);
    if (st === 'approved') {
      await prisma.paymentItem.update({ where: { id: item.id }, data: { status: 'paid' } });
      await prisma.notification.create({ data: { userId: req.userId, type: 'payment', text: 'Pagamento confirmado. ✅', at: new Date().toISOString(), read: false, order: 0 } });
      await pushChange(req.userId, 'portal:toast', { icon: 'money', text: 'Pagamento confirmado!' });
      return res.json({ status: 'paid' });
    }
    res.json({ status: st });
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
