/**
 * ==========================================================================
 * PORTAL DO CLIENTE — DATA LAYER (mock CRM + realtime bus)
 * --------------------------------------------------------------------------
 * Simula a "fonte da verdade" que o CRM alimentaria. Persiste em localStorage
 * e expõe um bus de eventos (pub/sub) que simula updates em tempo real
 * (WebSocket / Socket.IO no backend real). Quando o backend existir, basta
 * trocar `seed()` por chamadas fetch e o bus por um socket — a UI não muda.
 * ==========================================================================
 */
(function () {
  'use strict';

  // Se o backend real estiver configurado, o api-store.js assume — mock desligado.
  if (window.PORTAL_CONFIG && window.PORTAL_CONFIG.apiBase) return;

  const KEY = 'guatelipe_portal_db_v1';

  /* -------- Seed (o que o admin teria cadastrado no CRM) ------------------ */
  function seed() {
    return {
      client: {
        name: 'Carlos',
        fullName: 'Carlos Andrade',
        company: 'Severe Corp',
        email: 'severecorp1@gmail.com',
        phone: '(31) 99999-1234',
        avatarInitials: 'CA',
        plan: 'Premium',
        memberSince: '2026-01-14',
        theme: 'dark',
        language: 'pt-BR',
        notifyEmail: true,
        notifyPush: true
      },
      projects: [
        {
          id: 'p1',
          name: 'Severe Corp — Website',
          category: 'Site Institucional + Branding',
          description: 'Site institucional premium com identidade visual, animações e SEO avançado para o estúdio criativo Severe Corp.',
          status: 'in_progress',      // in_progress | done | paused
          progress: 68,
          start: '2026-06-02',
          due: '2026-08-10',
          updatedAt: '2026-07-24T18:30:00',
          cover: 'SEVERE',
          team: [
            { name: 'Carlos Guatelipe', role: 'Dev & Design', initials: 'CG' },
            { name: 'Tato', role: 'IA Assistente', initials: 'AI' }
          ],
          tech: ['HTML5', 'CSS3', 'JavaScript', 'GSAP', 'SEO'],
          timeline: [
            { key: 'briefing',   label: 'Briefing',       desc: 'Levantamento de objetivos, público e referências.', date: '2026-06-04', state: 'done' },
            { key: 'planning',   label: 'Planejamento',   desc: 'Arquitetura de informação e escopo aprovado.',       date: '2026-06-10', state: 'done' },
            { key: 'wireframe',  label: 'Wireframe',      desc: 'Estrutura de baixa fidelidade validada.',            date: '2026-06-18', state: 'done' },
            { key: 'design',     label: 'Design',         desc: 'UI premium, identidade e protótipo aprovados.',      date: '2026-07-02', state: 'done' },
            { key: 'dev',        label: 'Desenvolvimento',desc: 'Codificação responsiva e integrações em andamento.', date: '2026-07-24', state: 'active' },
            { key: 'tests',      label: 'Testes',         desc: 'QA, performance e responsividade.',                  date: '', state: 'todo' },
            { key: 'publish',    label: 'Publicação',     desc: 'Deploy, domínio e SSL.',                             date: '', state: 'todo' },
            { key: 'done',       label: 'Finalizado',     desc: 'Entrega e handoff.',                                date: '', state: 'todo' }
          ],
          checklist: [
            { label: 'Aprovar identidade visual', done: true },
            { label: 'Enviar textos institucionais', done: true },
            { label: 'Enviar fotos em alta resolução', done: true },
            { label: 'Revisar página inicial', done: false },
            { label: 'Aprovar cronograma de publicação', done: false }
          ],
          notes: 'Aguardando aprovação final da home antes de iniciar a fase de testes. Domínio já apontado para a Cloudflare.'
        },
        {
          id: 'p2',
          name: 'RBXForge — Marketplace',
          category: 'Loja Virtual',
          description: 'Marketplace digital para venda de assets, com catálogo, carrinho e painel de vendedor.',
          status: 'done',
          progress: 100,
          start: '2026-03-01',
          due: '2026-05-20',
          updatedAt: '2026-05-20T12:00:00',
          cover: 'RBXFORGE',
          team: [{ name: 'Carlos Guatelipe', role: 'Dev & Design', initials: 'CG' }],
          tech: ['HTML5', 'CSS3', 'JavaScript', 'LocalStorage'],
          timeline: [
            { key: 'briefing', label: 'Briefing', desc: '', date: '2026-03-02', state: 'done' },
            { key: 'design', label: 'Design', desc: '', date: '2026-03-20', state: 'done' },
            { key: 'dev', label: 'Desenvolvimento', desc: '', date: '2026-04-28', state: 'done' },
            { key: 'publish', label: 'Publicação', desc: '', date: '2026-05-20', state: 'done' },
            { key: 'done', label: 'Finalizado', desc: '', date: '2026-05-20', state: 'done' }
          ],
          checklist: [],
          notes: 'Projeto entregue e no ar.'
        }
      ],
      files: [
        { id: 'f1', name: 'logo-severe-corp.svg', category: 'Logo', size: '48 KB', type: 'image', date: '2026-06-15' },
        { id: 'f2', name: 'manual-da-marca.pdf', category: 'Manual', size: '2.4 MB', type: 'pdf', date: '2026-06-16' },
        { id: 'f3', name: 'contrato-severe-corp.pdf', category: 'Contrato', size: '312 KB', type: 'pdf', date: '2026-06-02' },
        { id: 'f4', name: 'nota-fiscal-001.pdf', category: 'Nota Fiscal', size: '96 KB', type: 'pdf', date: '2026-06-05' },
        { id: 'f5', name: 'home-mockup-v3.png', category: 'Mockups', size: '3.1 MB', type: 'image', date: '2026-07-01' },
        { id: 'f6', name: 'sobre-mockup.png', category: 'Mockups', size: '2.7 MB', type: 'image', date: '2026-07-01' },
        { id: 'f7', name: 'foto-equipe.jpg', category: 'Imagens', size: '4.2 MB', type: 'image', date: '2026-06-28' },
        { id: 'f8', name: 'apresentacao.mp4', category: 'Vídeos', size: '18 MB', type: 'video', date: '2026-07-10' },
        { id: 'f9', name: 'briefing-preenchido.pdf', category: 'Documentos', size: '140 KB', type: 'pdf', date: '2026-06-03' }
      ],
      messages: [
        { id: 'm1', from: 'them', text: 'Olá Carlos! Acabei de subir a nova versão da home para revisão. 🚀', at: '2026-07-24T09:12:00', read: true },
        { id: 'm2', from: 'me', text: 'Ficou excelente! Só um ajuste no espaçamento do hero.', at: '2026-07-24T09:20:00', read: true },
        { id: 'm3', from: 'them', text: 'Perfeito, já corrijo e te aviso. Enquanto isso, deixei os mockups da página Sobre nos arquivos.', at: '2026-07-24T09:24:00', read: true },
        { id: 'm4', from: 'them', text: 'Ajuste do hero aplicado ✅ Pode conferir quando puder!', at: '2026-07-24T18:30:00', read: false }
      ],
      requests: [
        { id: 'r1', title: 'Adicionar seção de depoimentos', category: 'Alteração', priority: 'Média', status: 'Em análise', desc: 'Gostaria de incluir uma seção com depoimentos de clientes na home.', at: '2026-07-20' },
        { id: 'r2', title: 'Trocar cor do botão principal', category: 'Ajuste', priority: 'Baixa', status: 'Concluída', desc: 'O azul podia ser um pouco mais vibrante.', at: '2026-07-12' }
      ],
      payments: {
        total: 6800,
        entry: 3400,
        installments: 2,
        method: 'PIX',
        history: [
          { id: 'pay1', label: 'Entrada (50%)', amount: 3400, date: '2026-06-02', status: 'paid', method: 'PIX' },
          { id: 'pay2', label: 'Parcela final (50%)', amount: 3400, date: '2026-08-10', status: 'pending', method: 'PIX' }
        ]
      },
      schedule: [
        { id: 's1', title: 'Reunião de alinhamento', type: 'meeting', date: '2026-07-28', desc: 'Revisão da home e próximos passos.' },
        { id: 's2', title: 'Entrega da fase de Design', type: 'delivery', date: '2026-07-02', desc: 'Concluído.' },
        { id: 's3', title: 'Início dos testes', type: 'milestone', date: '2026-08-01', desc: 'QA e performance.' },
        { id: 's4', title: 'Entrega final prevista', type: 'deadline', date: '2026-08-10', desc: 'Publicação e handoff.' }
      ],
      domain: {
        name: 'severecorp.com',
        dns: 'Ativo', ssl: 'Válido', cloudflare: 'Conectado',
        registrar: 'Registro.br', validUntil: '2027-06-01', sslValidUntil: '2026-09-15'
      },
      hosting: {
        server: 'Render — São Paulo', status: 'Online', uptime: 99.98,
        storageUsed: 2.4, storageTotal: 10, bandwidthUsed: 34, bandwidthTotal: 100,
        lastDeploy: '2026-07-24T18:31:00', backups: 'Diário'
      },
      analytics: {
        visitorsToday: 214, visitorsTrend: 12.4,
        conversions: 5.8, avgTime: '2m 41s',
        weekly: [120, 180, 150, 210, 260, 190, 214],
        devices: [ { label: 'Desktop', value: 58, color: '#1479ff' }, { label: 'Mobile', value: 36, color: '#68d7ff' }, { label: 'Tablet', value: 6, color: '#9b8cff' } ],
        sources: [ { label: 'Direto', value: 42 }, { label: 'Instagram', value: 28 }, { label: 'Google', value: 22 }, { label: 'Outros', value: 8 } ],
        countries: [ { label: 'Brasil', value: 82 }, { label: 'Portugal', value: 9 }, { label: 'EUA', value: 5 }, { label: 'Outros', value: 4 } ],
        topPages: [ { label: '/', value: 41 }, { label: '/servicos', value: 23 }, { label: '/portfolio', value: 19 }, { label: '/contato', value: 17 } ]
      },
      seo: {
        performance: 96, accessibility: 92, bestPractices: 100, seo: 98,
        lcp: '1.4s', cls: '0.02', fid: '18ms',
        indexed: true, robots: 'OK', sitemap: 'OK'
      },
      notifications: [
        { id: 'n1', type: 'update', text: 'Fase de <b>Desenvolvimento</b> atualizada para 68%.', at: '2026-07-24T18:30:00', read: false },
        { id: 'n2', type: 'message', text: 'Nova mensagem de <b>Carlos Guatelipe</b>.', at: '2026-07-24T18:30:00', read: false },
        { id: 'n3', type: 'file', text: 'Novo arquivo: <b>home-mockup-v3.png</b>.', at: '2026-07-01T10:00:00', read: true },
        { id: 'n4', type: 'payment', text: 'Entrada de <b>R$ 3.400</b> confirmada.', at: '2026-06-02T14:00:00', read: true }
      ]
    };
  }

  /* -------- Persistence --------------------------------------------------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const fresh = seed();
    save(fresh);
    return fresh;
  }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

  let db = load();

  /* -------- Event bus (simula realtime) ----------------------------------- */
  const listeners = {};
  function on(evt, cb) { (listeners[evt] = listeners[evt] || []).push(cb); return () => off(evt, cb); }
  function off(evt, cb) { if (listeners[evt]) listeners[evt] = listeners[evt].filter(f => f !== cb); }
  function emit(evt, payload) { (listeners[evt] || []).forEach(cb => { try { cb(payload); } catch (e) {} }); (listeners['*'] || []).forEach(cb => cb({ evt, payload })); }

  /* -------- Public API ---------------------------------------------------- */
  const Store = {
    on, off, emit,
    get: () => db,
    client: () => db.client,
    projects: () => db.projects,
    project: (id) => db.projects.find(p => p.id === id) || db.projects[0],
    unreadMessages: () => db.messages.filter(m => m.from === 'them' && !m.read).length,
    unreadNotifications: () => db.notifications.filter(n => !n.read).length,
    openRequests: () => db.requests.filter(r => r.status !== 'Concluída').length,
    pendingPayments: () => db.payments.history.filter(p => p.status === 'pending').length,

    update(mutator, evt) {
      mutator(db);
      save(db);
      if (evt) emit(evt, db);
      emit('change', db);
    },

    markMessagesRead() {
      db.messages.forEach(m => m.read = true);
      db.notifications.filter(n => n.type === 'message').forEach(n => n.read = true);
      save(db); emit('change', db);
    },
    markNotificationsRead() { db.notifications.forEach(n => n.read = true); save(db); emit('change', db); },

    saveProfile(data) {
      db.client.fullName = data.fullName; db.client.company = data.company || '';
      db.client.email = data.email; db.client.phone = data.phone || '';
      db.client.name = data.fullName.trim().split(/\s+/)[0];
      db.client.avatarInitials = data.fullName.trim().split(/\s+/).map(w => w[0]).slice(0,2).join('').toUpperCase();
      save(db); emit('change', db); return db.client;
    },
    saveSettings(data) {
      if ('notifyEmail' in data) db.client.notifyEmail = data.notifyEmail;
      if ('notifyPush' in data) db.client.notifyPush = data.notifyPush;
      if (data.theme) db.client.theme = data.theme;
      if (data.language) db.client.language = data.language;
      save(db); emit('change', db); return db.client;
    },
    logout() { /* no modo offline não há sessão de servidor */ },
    payPix() { return Promise.reject(new Error('PIX disponível apenas com o backend real.')); },
    checkPixStatus() { return Promise.resolve({ status: 'pending' }); },
    ready: Promise.resolve(),

    sendMessage(text) {
      const msg = { id: 'm' + Date.now(), from: 'me', text, at: new Date().toISOString(), read: true };
      db.messages.push(msg); save(db); emit('message', msg); emit('change', db);
      return msg;
    },
    addRequest(req) {
      const r = Object.assign({ id: 'r' + Date.now(), status: 'Em análise', at: new Date().toISOString().slice(0, 10) }, req);
      db.requests.unshift(r); save(db); emit('request', r); emit('change', db);
      return r;
    },
    reset() { localStorage.removeItem(KEY); db = load(); emit('change', db); }
  };

  /* -------- Realtime simulator (admin agindo no CRM) ---------------------- */
  // Injeta eventos esporádicos p/ demonstrar atualização sem refresh.
  const scenarios = [
    (d) => {
      const msg = { id: 'm' + Date.now(), from: 'them', text: 'Acabei de otimizar as imagens da home — o LCP caiu bastante! ⚡', at: new Date().toISOString(), read: false };
      d.messages.push(msg);
      d.notifications.unshift({ id: 'n' + Date.now(), type: 'message', text: 'Nova mensagem de <b>Carlos Guatelipe</b>.', at: new Date().toISOString(), read: false });
      return { evt: 'message', toast: { icon: 'message', text: 'Nova mensagem de Carlos Guatelipe' } };
    },
    (d) => {
      const p = d.projects[0];
      if (p.progress < 92) p.progress += 3;
      p.updatedAt = new Date().toISOString();
      d.notifications.unshift({ id: 'n' + Date.now(), type: 'update', text: `Progresso do projeto agora em <b>${p.progress}%</b>.`, at: new Date().toISOString(), read: false });
      return { evt: 'progress', toast: { icon: 'update', text: `Projeto atualizado — ${p.progress}% concluído` } };
    },
    (d) => {
      d.analytics.visitorsToday += Math.floor(Math.random() * 8) + 1;
      return { evt: 'analytics', toast: null };
    }
  ];

  let simTimer = null;
  function startSimulator() {
    if (simTimer) return;
    const tick = () => {
      const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
      const result = scenario(db);
      save(db);
      emit(result.evt, db);
      emit('change', db);
      if (result.toast) emit('toast', result.toast);
      simTimer = setTimeout(tick, 18000 + Math.random() * 22000);
    };
    simTimer = setTimeout(tick, 15000);
  }
  Store.startSimulator = startSimulator;

  window.PortalStore = Store;
})();
