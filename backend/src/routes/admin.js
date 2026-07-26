/**
 * Rotas de administração (/api/admin/*). Só admin (requireAdmin).
 * O admin gerencia clientes e todos os dados do portal deles; cada mutação
 * emite `portal:change` para o cliente correspondente (atualização em tempo real).
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { config } from '../config.js';
import { escHtml } from '../lib/util.js';
import { requireAuth, requireAdmin, verifyCsrf } from '../middleware.js';
import { buildPortalPayload } from '../lib/serialize.js';
import { emitToUser } from '../realtime.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const nowISO = () => new Date().toISOString();
const initials = (name) => name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

// Empurra o estado atualizado para o cliente (realtime) e devolve o payload.
async function push(clientId, evt, extra) {
  const payload = await buildPortalPayload(clientId);
  emitToUser(clientId, 'portal:change', payload);
  if (evt) emitToUser(clientId, evt, extra);
  return payload;
}
// Descobre o userId (cliente) dono de uma entidade.
const ownerOfProject = async (id) => (await prisma.project.findUnique({ where: { id }, select: { userId: true } }))?.userId;

/* --------------------------------------------------------- CLIENTES ------ */
router.get('/clients', async (req, res, next) => {
  try {
    const clients = await prisma.user.findMany({
      where: { role: 'client' },
      orderBy: { createdAt: 'desc' },
      include: { projects: { select: { name: true, progress: true, status: true }, orderBy: { order: 'asc' } } },
    });
    res.json(clients.map((c) => ({
      id: c.id, fullName: c.fullName, email: c.email, company: c.company,
      avatarInitials: c.avatarInitials, plan: c.plan, memberSince: c.memberSince,
      projectCount: c.projects.length,
      progress: c.projects[0]?.progress ?? 0,
      projectName: c.projects[0]?.name || '—',
    })));
  } catch (e) { next(e); }
});

router.post('/clients', verifyCsrf, async (req, res, next) => {
  try {
    const { fullName, email, company, phone, plan } = req.body || {};
    if (!fullName || !email) return res.status(400).json({ error: 'Nome e e-mail são obrigatórios.' });
    const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (exists) return res.status(409).json({ error: 'Já existe um cliente com esse e-mail.' });

    const passwordHash = await bcrypt.hash('trocar-' + Math.random().toString(36).slice(2), 10);
    const client = await prisma.user.create({
      data: {
        email: email.toLowerCase(), passwordHash, role: 'client',
        fullName, name: fullName.split(/\s+/)[0], company: company || '', phone: phone || '',
        avatarInitials: initials(fullName), plan: plan || 'Standard',
        memberSince: nowISO().slice(0, 10),
        // Scaffolding para o portal não quebrar (o admin edita depois)
        payment: { create: { total: 0, entry: 0, installments: 0, method: 'PIX' } },
        domain: { create: { name: '—', dns: 'Pendente', ssl: 'Pendente', cloudflare: 'Pendente', registrar: '—', validUntil: '', sslValidUntil: '' } },
        hosting: { create: { server: 'A definir', status: 'Pendente', uptime: 0, storageUsed: 0, storageTotal: 10, bandwidthUsed: 0, bandwidthTotal: 100, lastDeploy: '', backups: '—' } },
        analytics: { create: { visitorsToday: 0, visitorsTrend: 0, conversions: 0, avgTime: '0m', weekly: '[0,0,0,0,0,0,0]', devices: '[]', sources: '[]', countries: '[]', topPages: '[]' } },
        seo: { create: { performance: 0, accessibility: 0, bestPractices: 0, seo: 0, lcp: '—', cls: '—', fid: '—', indexed: false, robots: '—', sitemap: '—' } },
      },
    });
    res.status(201).json({ id: client.id });
  } catch (e) { next(e); }
});

router.get('/clients/:id', async (req, res, next) => {
  try {
    const payload = await buildPortalPayload(req.params.id);
    if (!payload) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json({ id: req.params.id, ...payload });
  } catch (e) { next(e); }
});

router.patch('/clients/:id', verifyCsrf, async (req, res, next) => {
  try {
    const { fullName, company, phone, plan, email } = req.body || {};
    const data = {};
    if (fullName) { data.fullName = fullName; data.name = fullName.split(/\s+/)[0]; data.avatarInitials = initials(fullName); }
    if (company != null) data.company = company;
    if (phone != null) data.phone = phone;
    if (plan) data.plan = plan;
    if (email) data.email = email.toLowerCase();
    await prisma.user.update({ where: { id: req.params.id }, data });
    res.json(await push(req.params.id));
  } catch (e) { if (e.code === 'P2002') return res.status(409).json({ error: 'E-mail já em uso.' }); next(e); }
});

router.delete('/clients/:id', verifyCsrf, async (req, res, next) => {
  try { await prisma.user.delete({ where: { id: req.params.id } }); res.json({ ok: true }); }
  catch (e) { next(e); }
});

/* ---------------------------------------------------------- PROJETOS ------ */
const DEFAULT_TIMELINE = [
  ['briefing', 'Briefing'], ['planning', 'Planejamento'], ['wireframe', 'Wireframe'],
  ['design', 'Design'], ['dev', 'Desenvolvimento'], ['tests', 'Testes'],
  ['publish', 'Publicação'], ['done', 'Finalizado'],
];

router.post('/clients/:id/projects', verifyCsrf, async (req, res, next) => {
  try {
    const { name, category, description, start, due } = req.body || {};
    if (!name) return res.status(400).json({ error: 'Nome do projeto é obrigatório.' });
    const count = await prisma.project.count({ where: { userId: req.params.id } });
    await prisma.project.create({
      data: {
        userId: req.params.id, name, category: category || 'Projeto', description: description || '',
        status: 'in_progress', progress: 0, start: start || nowISO().slice(0, 10), due: due || '',
        updatedAt: nowISO(), cover: name.slice(0, 8).toUpperCase(), tech: '[]', notes: '', order: count,
        team: { create: [{ name: 'Carlos Guatelipe', role: 'Dev & Design', initials: 'CG' }] },
        timeline: { create: DEFAULT_TIMELINE.map(([key, label], i) => ({ key, label, desc: '', date: '', state: i === 0 ? 'active' : 'todo', order: i })) },
      },
    });
    res.status(201).json(await push(req.params.id, 'portal:toast', { icon: 'update', text: 'Novo projeto criado' }));
  } catch (e) { next(e); }
});

router.patch('/projects/:id', verifyCsrf, async (req, res, next) => {
  try {
    const userId = await ownerOfProject(req.params.id);
    if (!userId) return res.status(404).json({ error: 'Projeto não encontrado.' });
    const b = req.body || {};
    const data = { updatedAt: nowISO() };
    ['name', 'category', 'description', 'status', 'start', 'due', 'cover', 'notes'].forEach((k) => { if (b[k] != null) data[k] = b[k]; });
    if (b.progress != null) data.progress = Math.max(0, Math.min(100, parseInt(b.progress, 10) || 0));
    if (Array.isArray(b.tech)) data.tech = JSON.stringify(b.tech);
    await prisma.project.update({ where: { id: req.params.id }, data });
    res.json(await push(userId, 'portal:toast', { icon: 'update', text: 'Projeto atualizado' }));
  } catch (e) { next(e); }
});

router.delete('/projects/:id', verifyCsrf, async (req, res, next) => {
  try {
    const userId = await ownerOfProject(req.params.id);
    await prisma.project.delete({ where: { id: req.params.id } });
    res.json(await push(userId));
  } catch (e) { next(e); }
});

// Atualiza uma etapa da timeline por projeto + chave (state/date/desc).
// Progresso do projeto recalcula automático pelo % de etapas concluídas.
router.patch('/projects/:pid/timeline/:key', verifyCsrf, async (req, res, next) => {
  try {
    const proj = await prisma.project.findUnique({ where: { id: req.params.pid }, select: { id: true, userId: true } });
    if (!proj) return res.status(404).json({ error: 'Projeto não encontrado.' });
    const step = await prisma.timelineStep.findFirst({ where: { projectId: proj.id, key: req.params.key } });
    if (!step) return res.status(404).json({ error: 'Etapa não encontrada.' });
    const b = req.body || {};
    const data = {};
    if (b.state) data.state = b.state;
    if (b.date != null) data.date = b.date;
    if (b.desc != null) data.desc = b.desc;
    await prisma.timelineStep.update({ where: { id: step.id }, data });
    const steps = await prisma.timelineStep.findMany({ where: { projectId: proj.id } });
    const done = steps.filter((s) => s.state === 'done').length;
    await prisma.project.update({ where: { id: proj.id }, data: { progress: Math.round((done / steps.length) * 100), updatedAt: nowISO() } });
    res.json(await push(proj.userId, 'portal:toast', { icon: 'update', text: 'Cronograma atualizado' }));
  } catch (e) { next(e); }
});

/* ----------------------------------------------------------- ARQUIVOS ----- */
// Assinatura para upload direto ao Cloudinary (o secret nunca sai do servidor).
router.post('/clients/:id/upload-signature', verifyCsrf, (req, res) => {
  const cl = config.cloudinary;
  if (!cl.apiSecret || !cl.cloudName) return res.status(503).json({ error: 'Upload não configurado.' });
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'portal/' + req.params.id;
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto.createHash('sha1').update(toSign + cl.apiSecret).digest('hex');
  res.json({ signature, timestamp, folder, apiKey: cl.apiKey, cloudName: cl.cloudName });
});

router.post('/clients/:id/files', verifyCsrf, async (req, res, next) => {
  try {
    const { name, category, size, type, url } = req.body || {};
    if (!name) return res.status(400).json({ error: 'Nome do arquivo é obrigatório.' });
    await prisma.file.create({ data: { userId: req.params.id, name, category: category || 'Documentos', size: size || '—', type: type || 'doc', date: nowISO().slice(0, 10), url: url || '' } });
    await prisma.notification.create({ data: { userId: req.params.id, type: 'file', text: `Novo arquivo: <b>${escHtml(name)}</b>.`, at: nowISO(), read: false, order: 0 } });
    res.status(201).json(await push(req.params.id, 'portal:toast', { icon: 'files', text: 'Arquivo enviado ao cliente' }));
  } catch (e) { next(e); }
});
router.delete('/files/:id', verifyCsrf, async (req, res, next) => {
  try {
    const f = await prisma.file.findUnique({ where: { id: req.params.id }, select: { userId: true } });
    await prisma.file.delete({ where: { id: req.params.id } });
    res.json(await push(f?.userId));
  } catch (e) { next(e); }
});

/* ---------------------------------------------------------- MENSAGENS ----- */
router.post('/clients/:id/messages', verifyCsrf, async (req, res, next) => {
  try {
    const { text } = req.body || {};
    if (!text) return res.status(400).json({ error: 'Mensagem vazia.' });
    const msg = await prisma.message.create({ data: { userId: req.params.id, from: 'them', text, at: nowISO(), read: false } });
    await prisma.notification.create({ data: { userId: req.params.id, type: 'message', text: 'Nova mensagem de <b>Carlos Guatelipe</b>.', at: nowISO(), read: false, order: 0 } });
    await push(req.params.id, 'portal:message', { id: msg.id, from: 'them', text: msg.text, at: msg.at, read: false });
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});

/* --------------------------------------------------------- SOLICITAÇÕES --- */
router.patch('/requests/:id', verifyCsrf, async (req, res, next) => {
  try {
    const r = await prisma.request.findUnique({ where: { id: req.params.id }, select: { userId: true } });
    if (!r) return res.status(404).json({ error: 'Solicitação não encontrada.' });
    await prisma.request.update({ where: { id: req.params.id }, data: { status: req.body?.status || 'Em análise' } });
    res.json(await push(r.userId));
  } catch (e) { next(e); }
});

/* ---------------------------------------------------------- PAGAMENTOS ---- */
router.patch('/clients/:id/payment', verifyCsrf, async (req, res, next) => {
  try {
    const { total, entry, installments, method } = req.body || {};
    const data = {};
    if (total != null) data.total = parseInt(total, 10) || 0;
    if (entry != null) data.entry = parseInt(entry, 10) || 0;
    if (installments != null) data.installments = parseInt(installments, 10) || 0;
    if (method) data.method = method;
    await prisma.payment.update({ where: { userId: req.params.id }, data });
    res.json(await push(req.params.id));
  } catch (e) { next(e); }
});
router.post('/clients/:id/payments', verifyCsrf, async (req, res, next) => {
  try {
    const { label, amount, date, status, method } = req.body || {};
    if (!label || amount == null) return res.status(400).json({ error: 'Descrição e valor são obrigatórios.' });
    const count = await prisma.paymentItem.count({ where: { userId: req.params.id } });
    await prisma.paymentItem.create({ data: { userId: req.params.id, label, amount: parseInt(amount, 10) || 0, date: date || '', status: status || 'pending', method: method || 'PIX', order: count } });
    res.status(201).json(await push(req.params.id));
  } catch (e) { next(e); }
});
router.patch('/payments/:id', verifyCsrf, async (req, res, next) => {
  try {
    const p = await prisma.paymentItem.findUnique({ where: { id: req.params.id }, select: { userId: true } });
    await prisma.paymentItem.update({ where: { id: req.params.id }, data: { status: req.body?.status || 'paid' } });
    if (req.body?.status === 'paid') await prisma.notification.create({ data: { userId: p.userId, type: 'payment', text: 'Pagamento confirmado. ✅', at: nowISO(), read: false, order: 0 } });
    res.json(await push(p.userId));
  } catch (e) { next(e); }
});

/* --------------------------------------------------- INFRA (singletons) --- */
router.patch('/clients/:id/domain', verifyCsrf, async (req, res, next) => {
  try { await prisma.domain.update({ where: { userId: req.params.id }, data: pick(req.body, ['name', 'dns', 'ssl', 'cloudflare', 'registrar', 'validUntil', 'sslValidUntil']) }); res.json(await push(req.params.id)); }
  catch (e) { next(e); }
});
router.patch('/clients/:id/hosting', verifyCsrf, async (req, res, next) => {
  try {
    const data = pick(req.body, ['server', 'status', 'backups', 'lastDeploy']);
    ['uptime', 'storageUsed', 'storageTotal', 'bandwidthUsed', 'bandwidthTotal'].forEach((k) => { if (req.body?.[k] != null) data[k] = parseFloat(req.body[k]) || 0; });
    await prisma.hosting.update({ where: { userId: req.params.id }, data });
    res.json(await push(req.params.id));
  } catch (e) { next(e); }
});
router.patch('/clients/:id/seo', verifyCsrf, async (req, res, next) => {
  try {
    const data = pick(req.body, ['lcp', 'cls', 'fid', 'robots', 'sitemap']);
    ['performance', 'accessibility', 'bestPractices', 'seo'].forEach((k) => { if (req.body?.[k] != null) data[k] = parseInt(req.body[k], 10) || 0; });
    if (req.body?.indexed != null) data.indexed = !!req.body.indexed;
    await prisma.seo.update({ where: { userId: req.params.id }, data });
    res.json(await push(req.params.id));
  } catch (e) { next(e); }
});

function pick(obj, keys) { const out = {}; keys.forEach((k) => { if (obj?.[k] != null) out[k] = obj[k]; }); return out; }

export default router;
