/**
 * Monta o payload agregado do portal (mesma forma que o mock do frontend
 * consumia via PortalStore.get()), a partir do banco. Assim o frontend
 * praticamente não muda ao trocar mock → API.
 */
import { prisma } from './prisma.js';

const parse = (s, fallback) => { try { return JSON.parse(s); } catch { return fallback; } };

export async function buildPortalPayload(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      projects: {
        orderBy: { order: 'asc' },
        include: {
          timeline: { orderBy: { order: 'asc' } },
          checklist: { orderBy: { order: 'asc' } },
          team: true,
        },
      },
      files: { orderBy: { date: 'desc' } },
      messages: true,
      requests: { orderBy: { at: 'desc' } },
      paymentItems: { orderBy: { order: 'asc' } },
      schedule: true,
      notifications: { orderBy: { order: 'asc' } },
      payment: true,
      domain: true,
      hosting: true,
      analytics: true,
      seo: true,
    },
  });
  if (!user) return null;

  return {
    client: {
      name: user.name, fullName: user.fullName, company: user.company, email: user.email,
      phone: user.phone, avatarInitials: user.avatarInitials, plan: user.plan,
      memberSince: user.memberSince, theme: user.theme, language: user.language,
      notifyEmail: user.notifyEmail, notifyPush: user.notifyPush,
    },
    projects: user.projects.map((p) => ({
      id: p.id, name: p.name, category: p.category, description: p.description,
      status: p.status, progress: p.progress, start: p.start, due: p.due,
      updatedAt: p.updatedAt, cover: p.cover, notes: p.notes,
      tech: parse(p.tech, []),
      team: p.team.map((t) => ({ name: t.name, role: t.role, initials: t.initials })),
      timeline: p.timeline.map((t) => ({ key: t.key, label: t.label, desc: t.desc, date: t.date, state: t.state })),
      checklist: p.checklist.map((c) => ({ label: c.label, done: c.done })),
    })),
    files: user.files.map((f) => ({ id: f.id, name: f.name, category: f.category, size: f.size, type: f.type, date: f.date, url: f.url })),
    messages: user.messages.map((m) => ({ id: m.id, from: m.from, text: m.text, at: m.at, read: m.read })),
    requests: user.requests.map((r) => ({ id: r.id, title: r.title, category: r.category, priority: r.priority, status: r.status, desc: r.desc, at: r.at })),
    payments: {
      total: user.payment?.total ?? 0, entry: user.payment?.entry ?? 0,
      installments: user.payment?.installments ?? 0, method: user.payment?.method ?? 'PIX',
      history: user.paymentItems.map((h) => ({ id: h.id, label: h.label, amount: h.amount, date: h.date, status: h.status, method: h.method })),
    },
    schedule: user.schedule.map((s) => ({ id: s.id, title: s.title, type: s.type, date: s.date, desc: s.desc })),
    domain: user.domain ? {
      name: user.domain.name, dns: user.domain.dns, ssl: user.domain.ssl, cloudflare: user.domain.cloudflare,
      registrar: user.domain.registrar, validUntil: user.domain.validUntil, sslValidUntil: user.domain.sslValidUntil,
    } : null,
    hosting: user.hosting ? {
      server: user.hosting.server, status: user.hosting.status, uptime: user.hosting.uptime,
      storageUsed: user.hosting.storageUsed, storageTotal: user.hosting.storageTotal,
      bandwidthUsed: user.hosting.bandwidthUsed, bandwidthTotal: user.hosting.bandwidthTotal,
      lastDeploy: user.hosting.lastDeploy, backups: user.hosting.backups,
    } : null,
    analytics: user.analytics ? {
      visitorsToday: user.analytics.visitorsToday, visitorsTrend: user.analytics.visitorsTrend,
      conversions: user.analytics.conversions, avgTime: user.analytics.avgTime,
      weekly: parse(user.analytics.weekly, []), devices: parse(user.analytics.devices, []),
      sources: parse(user.analytics.sources, []), countries: parse(user.analytics.countries, []),
      topPages: parse(user.analytics.topPages, []),
    } : null,
    seo: user.seo ? {
      performance: user.seo.performance, accessibility: user.seo.accessibility,
      bestPractices: user.seo.bestPractices, seo: user.seo.seo,
      lcp: user.seo.lcp, cls: user.seo.cls, fid: user.seo.fid,
      indexed: user.seo.indexed, robots: user.seo.robots, sitemap: user.seo.sitemap,
    } : null,
    notifications: user.notifications.map((n) => ({ id: n.id, type: n.type, text: n.text, at: n.at, read: n.read })),
  };
}
