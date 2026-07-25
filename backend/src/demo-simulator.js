/**
 * Simulador de atividade do ADMIN no CRM (apenas para demonstração).
 * A cada ~25s escolhe um cliente e aplica uma mudança (nova mensagem do time,
 * avanço de progresso, ou pico de visitas) — e o portal do cliente atualiza
 * em tempo real, sem refresh. No mundo real, quem dispara isso é o CRM.
 */
import { prisma } from './lib/prisma.js';
import { buildPortalPayload } from './lib/serialize.js';
import { emitToUser } from './realtime.js';

const scenarios = [
  async (userId) => {
    const at = new Date().toISOString();
    await prisma.message.create({ data: { userId, from: 'them', text: 'Acabei de otimizar as imagens da home — o LCP caiu bastante! ⚡', at, read: false } });
    await prisma.notification.create({ data: { userId, type: 'message', text: 'Nova mensagem de <b>Carlos Guatelipe</b>.', at, read: false, order: 0 } });
    return { toast: { icon: 'message', text: 'Nova mensagem de Carlos Guatelipe' } };
  },
  async (userId) => {
    const p = await prisma.project.findFirst({ where: { userId, status: 'in_progress' }, orderBy: { order: 'asc' } });
    if (!p) return {};
    const progress = Math.min(92, p.progress + 3);
    await prisma.project.update({ where: { id: p.id }, data: { progress, updatedAt: new Date().toISOString() } });
    await prisma.notification.create({ data: { userId, type: 'update', text: `Progresso do projeto agora em <b>${progress}%</b>.`, at: new Date().toISOString(), read: false, order: 0 } });
    return { toast: { icon: 'update', text: `Projeto atualizado — ${progress}% concluído` } };
  },
  async (userId) => {
    const a = await prisma.analytics.findUnique({ where: { userId } });
    if (!a) return {};
    await prisma.analytics.update({ where: { userId }, data: { visitorsToday: a.visitorsToday + Math.floor(Math.random() * 8) + 1 } });
    return {};
  },
];

let timer = null;

export function startDemoSimulator() {
  if (timer) return;
  console.log('  ▸ Simulador de realtime ativo (DEMO_SIMULATOR).');
  const tick = async () => {
    try {
      const users = await prisma.user.findMany({ select: { id: true }, take: 25 });
      for (const u of users) {
        const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
        const result = await scenario(u.id);
        const payload = await buildPortalPayload(u.id);
        emitToUser(u.id, 'portal:change', payload);
        if (result?.toast) emitToUser(u.id, 'portal:toast', result.toast);
      }
    } catch (e) { /* silencioso em dev */ }
    timer = setTimeout(tick, 22000 + Math.random() * 16000);
  };
  timer = setTimeout(tick, 16000);
}

export function stopDemoSimulator() { if (timer) { clearTimeout(timer); timer = null; } }
