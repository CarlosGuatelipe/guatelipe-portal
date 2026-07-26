/**
 * Webhooks públicos (sem auth). O Mercado Pago chama /api/webhooks/mercadopago
 * quando um pagamento muda de status. Confirmamos consultando a API e, se
 * aprovado, marcamos a cobrança como paga e avisamos o cliente em tempo real.
 */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { getPaymentStatus } from '../lib/mercadopago.js';
import { buildPortalPayload } from '../lib/serialize.js';
import { emitToUser } from '../realtime.js';

const router = Router();

router.post('/mercadopago', async (req, res) => {
  res.sendStatus(200); // responde rápido; processa depois
  try {
    const paymentId = (req.body && req.body.data && req.body.data.id) || req.query.id || req.query['data.id'];
    const type = (req.body && req.body.type) || req.query.type || req.query.topic;
    if ((type && type !== 'payment') || !paymentId) return;

    const status = await getPaymentStatus(paymentId);
    if (status !== 'approved') return;

    const item = await prisma.paymentItem.findFirst({ where: { providerId: String(paymentId) } });
    if (!item || item.status === 'paid') return;

    await prisma.paymentItem.update({ where: { id: item.id }, data: { status: 'paid' } });
    await prisma.notification.create({ data: { userId: item.userId, type: 'payment', text: 'Pagamento confirmado. ✅', at: new Date().toISOString(), read: false, order: 0 } });
    const payload = await buildPortalPayload(item.userId);
    emitToUser(item.userId, 'portal:change', payload);
    emitToUser(item.userId, 'portal:toast', { icon: 'money', text: 'Pagamento confirmado!' });
  } catch (e) { /* silencioso */ }
});

// GET usado pelo Mercado Pago em alguns modos de notificação (IPN)
router.get('/mercadopago', (req, res) => res.sendStatus(200));

export default router;
