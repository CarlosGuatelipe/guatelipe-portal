/**
 * Seed do Portal do Cliente — cria o cliente demo e todos os dados do projeto,
 * espelhando o mock do frontend. Idempotente: limpa e recria o cliente demo.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'severecorp1@gmail.com';
const DEMO_PASSWORD = 'demo1234';

async function main() {
  // --- Admin (sempre garantido; upsert). Faça sua conta Google virar admin
  // definindo ADMIN_EMAIL no ambiente com o mesmo e-mail do seu Google. ---
  const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'guatelipe.dev@gmail.com').toLowerCase();
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin1234';
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: 'admin' },
    create: {
      email: ADMIN_EMAIL, passwordHash: adminHash, role: 'admin',
      fullName: 'Carlos Guatelipe', name: 'Carlos', company: 'Guatelipe Web Development',
      avatarInitials: 'CG', plan: 'Admin', memberSince: new Date().toISOString().slice(0, 10),
    },
  });
  // Segurança: só o ADMIN_EMAIL é admin — rebaixa qualquer outro admin acidental
  // (ex.: variação de e-mail com/sem ponto criada por engano).
  await prisma.user.updateMany({ where: { role: 'admin', email: { not: ADMIN_EMAIL } }, data: { role: 'client' } });
  console.log(`   Admin: ${ADMIN_EMAIL}` + (process.env.ADMIN_PASSWORD ? '' : ` / ${ADMIN_PASSWORD}`));

  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    // Não-destrutivo: se o cliente demo já existe, não recria (preserva dados
    // acumulados entre redeploys). Para recriar do zero: FORCE_SEED=true.
    if (process.env.FORCE_SEED !== 'true') {
      console.log(`↷ Cliente demo já existe — seed ignorado (use FORCE_SEED=true para recriar).`);
      return;
    }
    await prisma.user.delete({ where: { email: DEMO_EMAIL } }); // cascade limpa tudo
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL, passwordHash, role: 'client',
      name: 'Carlos', fullName: 'Carlos Andrade', company: 'Severe Corp',
      phone: '(31) 99999-1234', avatarInitials: 'CA', plan: 'Premium',
      memberSince: '2026-01-14', theme: 'dark', language: 'pt-BR',
      notifyEmail: true, notifyPush: true,

      payment: { create: { total: 6800, entry: 3400, installments: 2, method: 'PIX' } },
      paymentItems: { create: [
        { label: 'Entrada (50%)', amount: 3400, date: '2026-06-02', status: 'paid', method: 'PIX', order: 0 },
        { label: 'Parcela final (50%)', amount: 3400, date: '2026-08-10', status: 'pending', method: 'PIX', order: 1 },
      ]},
      domain: { create: {
        name: 'severecorp.com', dns: 'Ativo', ssl: 'Válido', cloudflare: 'Conectado',
        registrar: 'Registro.br', validUntil: '2027-06-01', sslValidUntil: '2026-09-15',
      }},
      hosting: { create: {
        server: 'Render — São Paulo', status: 'Online', uptime: 99.98,
        storageUsed: 2.4, storageTotal: 10, bandwidthUsed: 34, bandwidthTotal: 100,
        lastDeploy: '2026-07-24T18:31:00', backups: 'Diário',
      }},
      analytics: { create: {
        visitorsToday: 214, visitorsTrend: 12.4, conversions: 5.8, avgTime: '2m 41s',
        weekly: JSON.stringify([120, 180, 150, 210, 260, 190, 214]),
        devices: JSON.stringify([{ label: 'Desktop', value: 58, color: '#1479ff' }, { label: 'Mobile', value: 36, color: '#68d7ff' }, { label: 'Tablet', value: 6, color: '#9b8cff' }]),
        sources: JSON.stringify([{ label: 'Direto', value: 42 }, { label: 'Instagram', value: 28 }, { label: 'Google', value: 22 }, { label: 'Outros', value: 8 }]),
        countries: JSON.stringify([{ label: 'Brasil', value: 82 }, { label: 'Portugal', value: 9 }, { label: 'EUA', value: 5 }, { label: 'Outros', value: 4 }]),
        topPages: JSON.stringify([{ label: '/', value: 41 }, { label: '/servicos', value: 23 }, { label: '/portfolio', value: 19 }, { label: '/contato', value: 17 }]),
      }},
      seo: { create: {
        performance: 96, accessibility: 92, bestPractices: 100, seo: 98,
        lcp: '1.4s', cls: '0.02', fid: '18ms', indexed: true, robots: 'OK', sitemap: 'OK',
      }},
      files: { create: [
        { name: 'logo-severe-corp.svg', category: 'Logo', size: '48 KB', type: 'image', date: '2026-06-15' },
        { name: 'manual-da-marca.pdf', category: 'Manual', size: '2.4 MB', type: 'pdf', date: '2026-06-16' },
        { name: 'contrato-severe-corp.pdf', category: 'Contrato', size: '312 KB', type: 'pdf', date: '2026-06-02' },
        { name: 'nota-fiscal-001.pdf', category: 'Nota Fiscal', size: '96 KB', type: 'pdf', date: '2026-06-05' },
        { name: 'home-mockup-v3.png', category: 'Mockups', size: '3.1 MB', type: 'image', date: '2026-07-01' },
        { name: 'sobre-mockup.png', category: 'Mockups', size: '2.7 MB', type: 'image', date: '2026-07-01' },
        { name: 'foto-equipe.jpg', category: 'Imagens', size: '4.2 MB', type: 'image', date: '2026-06-28' },
        { name: 'apresentacao.mp4', category: 'Vídeos', size: '18 MB', type: 'video', date: '2026-07-10' },
        { name: 'briefing-preenchido.pdf', category: 'Documentos', size: '140 KB', type: 'pdf', date: '2026-06-03' },
      ]},
      messages: { create: [
        { from: 'them', text: 'Olá Carlos! Acabei de subir a nova versão da home para revisão. 🚀', at: '2026-07-24T09:12:00', read: true },
        { from: 'me', text: 'Ficou excelente! Só um ajuste no espaçamento do hero.', at: '2026-07-24T09:20:00', read: true },
        { from: 'them', text: 'Perfeito, já corrijo e te aviso. Enquanto isso, deixei os mockups da página Sobre nos arquivos.', at: '2026-07-24T09:24:00', read: true },
        { from: 'them', text: 'Ajuste do hero aplicado ✅ Pode conferir quando puder!', at: '2026-07-24T18:30:00', read: false },
      ]},
      requests: { create: [
        { title: 'Adicionar seção de depoimentos', category: 'Alteração', priority: 'Média', status: 'Em análise', desc: 'Gostaria de incluir uma seção com depoimentos de clientes na home.', at: '2026-07-20' },
        { title: 'Trocar cor do botão principal', category: 'Ajuste', priority: 'Baixa', status: 'Concluída', desc: 'O azul podia ser um pouco mais vibrante.', at: '2026-07-12' },
      ]},
      schedule: { create: [
        { title: 'Reunião de alinhamento', type: 'meeting', date: '2026-07-28', desc: 'Revisão da home e próximos passos.' },
        { title: 'Entrega da fase de Design', type: 'delivery', date: '2026-07-02', desc: 'Concluído.' },
        { title: 'Início dos testes', type: 'milestone', date: '2026-08-01', desc: 'QA e performance.' },
        { title: 'Entrega final prevista', type: 'deadline', date: '2026-08-10', desc: 'Publicação e handoff.' },
      ]},
      notifications: { create: [
        { type: 'update', text: 'Fase de <b>Desenvolvimento</b> atualizada para 68%.', at: '2026-07-24T18:30:00', read: false, order: 0 },
        { type: 'message', text: 'Nova mensagem de <b>Carlos Guatelipe</b>.', at: '2026-07-24T18:30:00', read: false, order: 1 },
        { type: 'file', text: 'Novo arquivo: <b>home-mockup-v3.png</b>.', at: '2026-07-01T10:00:00', read: true, order: 2 },
        { type: 'payment', text: 'Entrada de <b>R$ 3.400</b> confirmada.', at: '2026-06-02T14:00:00', read: true, order: 3 },
      ]},
    },
  });

  // Projeto 1 (com timeline, checklist, equipe)
  await prisma.project.create({
    data: {
      userId: user.id, name: 'Severe Corp — Website', category: 'Site Institucional + Branding',
      description: 'Site institucional premium com identidade visual, animações e SEO avançado para o estúdio criativo Severe Corp.',
      status: 'in_progress', progress: 68, start: '2026-06-02', due: '2026-08-10',
      updatedAt: '2026-07-24T18:30:00', cover: 'SEVERE', order: 0,
      tech: JSON.stringify(['HTML5', 'CSS3', 'JavaScript', 'GSAP', 'SEO']),
      notes: 'Aguardando aprovação final da home antes de iniciar a fase de testes. Domínio já apontado para a Cloudflare.',
      team: { create: [
        { name: 'Carlos Guatelipe', role: 'Dev & Design', initials: 'CG' },
        { name: 'Tato', role: 'IA Assistente', initials: 'AI' },
      ]},
      timeline: { create: [
        { key: 'briefing', label: 'Briefing', desc: 'Levantamento de objetivos, público e referências.', date: '2026-06-04', state: 'done', order: 0 },
        { key: 'planning', label: 'Planejamento', desc: 'Arquitetura de informação e escopo aprovado.', date: '2026-06-10', state: 'done', order: 1 },
        { key: 'wireframe', label: 'Wireframe', desc: 'Estrutura de baixa fidelidade validada.', date: '2026-06-18', state: 'done', order: 2 },
        { key: 'design', label: 'Design', desc: 'UI premium, identidade e protótipo aprovados.', date: '2026-07-02', state: 'done', order: 3 },
        { key: 'dev', label: 'Desenvolvimento', desc: 'Codificação responsiva e integrações em andamento.', date: '2026-07-24', state: 'active', order: 4 },
        { key: 'tests', label: 'Testes', desc: 'QA, performance e responsividade.', date: '', state: 'todo', order: 5 },
        { key: 'publish', label: 'Publicação', desc: 'Deploy, domínio e SSL.', date: '', state: 'todo', order: 6 },
        { key: 'done', label: 'Finalizado', desc: 'Entrega e handoff.', date: '', state: 'todo', order: 7 },
      ]},
      checklist: { create: [
        { label: 'Aprovar identidade visual', done: true, order: 0 },
        { label: 'Enviar textos institucionais', done: true, order: 1 },
        { label: 'Enviar fotos em alta resolução', done: true, order: 2 },
        { label: 'Revisar página inicial', done: false, order: 3 },
        { label: 'Aprovar cronograma de publicação', done: false, order: 4 },
      ]},
    },
  });

  // Projeto 2 (concluído)
  await prisma.project.create({
    data: {
      userId: user.id, name: 'RBXForge — Marketplace', category: 'Loja Virtual',
      description: 'Marketplace digital para venda de assets, com catálogo, carrinho e painel de vendedor.',
      status: 'done', progress: 100, start: '2026-03-01', due: '2026-05-20',
      updatedAt: '2026-05-20T12:00:00', cover: 'RBXFORGE', order: 1,
      tech: JSON.stringify(['HTML5', 'CSS3', 'JavaScript', 'LocalStorage']),
      notes: 'Projeto entregue e no ar.',
      team: { create: [{ name: 'Carlos Guatelipe', role: 'Dev & Design', initials: 'CG' }] },
      timeline: { create: [
        { key: 'briefing', label: 'Briefing', desc: '', date: '2026-03-02', state: 'done', order: 0 },
        { key: 'design', label: 'Design', desc: '', date: '2026-03-20', state: 'done', order: 1 },
        { key: 'dev', label: 'Desenvolvimento', desc: '', date: '2026-04-28', state: 'done', order: 2 },
        { key: 'publish', label: 'Publicação', desc: '', date: '2026-05-20', state: 'done', order: 3 },
        { key: 'done', label: 'Finalizado', desc: '', date: '2026-05-20', state: 'done', order: 4 },
      ]},
    },
  });

  console.log(`\n✅ Seed concluído.`);
  console.log(`   Cliente demo: ${DEMO_EMAIL}`);
  console.log(`   Senha:        ${DEMO_PASSWORD}\n`);
}

main()
  .catch((e) => { console.error('❌ Seed falhou:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
