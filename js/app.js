/**
 * ==========================================================================
 * PORTAL DO CLIENTE — APP SHELL, ROUTER & VIEWS
 * SPA vanilla: sidebar recolhível, roteador por hash, e todos os módulos
 * renderizados a partir do PortalStore (com atualização em tempo real).
 * ==========================================================================
 */
(function () {
  'use strict';
  if (!window.PortalAuth.requireAuth()) return;
  if (window.PortalAuth.role() === 'admin') { location.replace('admin.html'); return; }

  const S = window.PortalStore;

  /* ---------------------------------------------------------------- icons */
  const I = {
    dashboard: '<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>',
    projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    timeline: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    files: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M13 2v7h7"/>',
    requests: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
    messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    payments: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>',
    domain: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    hosting: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    seo: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6M8 11h6"/>',
    analytics: '<path d="M3 3v18h18"/><path d="M7 15l3-4 3 3 4-6"/>',
    tato: '<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 2v4"/><circle cx="9" cy="14" r="1.3" fill="currentColor"/><circle cx="15" cy="14" r="1.3" fill="currentColor"/><path d="M10 18h4"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2M16 3.1a4 4 0 0 1 0 7.8M22 21v-1a5 5 0 0 0-4-4.9"/>',
    file: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M13 2v7h7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m22 8-5 4 5 4z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    shield: '<path d="M12 2 4 5v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V5z"/><polyline points="9 12 11 14 15 10"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    money: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5a2.5 2 0 0 1 5 0c0 2.5-5 1.5-5 4a2.5 2 0 0 0 5 0"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    trend: '<polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/>',
    arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>'
  };
  const svg = (name, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="${w||20}" height="${w||20}" stroke-linecap="round" stroke-linejoin="round">${I[name]||''}</svg>`;

  /* -------------------------------------------------------------- helpers */
  const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const fmtDate = (iso) => { if (!iso) return '—'; const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtDateShort = (iso) => { if (!iso) return '—'; const d = new Date(iso); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`; };
  const fmtMoney = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const fmtTime = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'agora';
    if (diff < 3600) return `há ${Math.floor(diff/60)} min`;
    if (diff < 86400) return `há ${Math.floor(diff/3600)}h`;
    return `há ${Math.floor(diff/86400)}d`;
  }
  function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000); }
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

  const statusBadge = (status) => {
    if (status === 'done') return '<span class="badge badge-green"><span class="dot"></span>Concluído</span>';
    if (status === 'paused') return '<span class="badge badge-amber"><span class="dot"></span>Pausado</span>';
    return '<span class="badge badge-blue"><span class="dot"></span>Em andamento</span>';
  };

  /* ------------------------------------------------------------- sidebar */
  const NAV = [
    { group: 'PRINCIPAL', items: [
      { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { route: 'projects', label: 'Projetos', icon: 'projects' },
      { route: 'timeline', label: 'Cronograma', icon: 'timeline' },
      { route: 'files', label: 'Arquivos', icon: 'files' },
    ]},
    { group: 'COMUNICAÇÃO', items: [
      { route: 'requests', label: 'Solicitações', icon: 'requests', badge: () => S.openRequests() },
      { route: 'messages', label: 'Mensagens', icon: 'messages', badge: () => S.unreadMessages() },
      { route: 'payments', label: 'Pagamentos', icon: 'payments', badge: () => S.pendingPayments() },
    ]},
    { group: 'INFRAESTRUTURA', items: [
      { route: 'domain', label: 'Domínio', icon: 'domain' },
      { route: 'hosting', label: 'Hospedagem', icon: 'hosting' },
      { route: 'seo', label: 'SEO', icon: 'seo' },
      { route: 'analytics', label: 'Analytics', icon: 'analytics' },
    ]},
    { group: 'CONTA', items: [
      { route: 'tato', label: 'TATO.ia', icon: 'tato' },
      { route: 'profile', label: 'Perfil', icon: 'profile' },
      { route: 'settings', label: 'Configurações', icon: 'settings' },
    ]},
  ];

  function renderSidebar() {
    const c = S.client();
    const active = currentRoute();
    let html = `
      <div class="side-brand">
        <img src="images/guatelipe-badge.jpg" alt="Guatelipe">
        <span class="bt"><strong>GUATELIPE</strong><small>PORTAL DO CLIENTE</small></span>
      </div>
      <nav class="side-nav">`;
    NAV.forEach(g => {
      html += `<div class="nav-group-label">${g.group}</div>`;
      g.items.forEach(it => {
        const badgeVal = it.badge ? it.badge() : 0;
        const badge = badgeVal > 0 ? `<span class="ni-badge">${badgeVal}</span>` : '';
        html += `<a class="nav-item ${it.route === active ? 'active' : ''}" href="#/${it.route}" data-route="${it.route}">
          <span class="ni-ico">${svg(it.icon, 19)}</span><span class="ni-label">${it.label}</span>${badge}</a>`;
      });
    });
    html += `</nav>
      <div class="side-foot">
        <a class="nav-item" href="#/logout" id="logoutBtn"><span class="ni-ico">${svg('logout',19)}</span><span class="ni-label">Sair</span></a>
        <div class="side-user" data-route="profile">
          <span class="av">${c.avatarInitials}</span>
          <span class="su-t"><strong>${esc(c.fullName)}</strong><small>${esc(c.plan)}</small></span>
        </div>
      </div>`;
    sidebar.innerHTML = html;
  }

  /* --------------------------------------------------------------- views */
  const V = {};

  V.dashboard = () => {
    const c = S.client(), p = S.project();
    const remaining = daysBetween(new Date().toISOString(), p.due);
    const stats = [
      { icon: 'projects', cls: 'ico-blue', val: S.projects().filter(x=>x.status!=='done').length, label: 'Projetos ativos' },
      { icon: 'check', cls: 'ico-green', val: S.projects().filter(x=>x.status==='done').length, label: 'Projetos concluídos' },
      { icon: 'files', cls: 'ico-cyan', val: S.get().files.length, label: 'Arquivos enviados' },
      { icon: 'requests', cls: 'ico-violet', val: S.openRequests(), label: 'Solicitações abertas' },
      { icon: 'messages', cls: 'ico-amber', val: S.unreadMessages(), label: 'Mensagens não lidas' },
      { icon: 'money', cls: 'ico-red', val: S.pendingPayments(), label: 'Faturas pendentes' },
    ];
    return `
      <div class="view-head">
        <p class="eyebrow"><span></span> ${fmtDate(new Date().toISOString()).toUpperCase()}</p>
        <h2>Olá, ${esc(c.name)}. <span class="gradient-text">Bem-vindo novamente.</span></h2>
        <p>Aqui está o resumo do seu projeto, atualizado em tempo real.</p>
      </div>

      <div class="card glow-card" style="margin-bottom:18px">
        <div class="proj-hero">
          <div>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
              <h3 style="font:800 22px Montserrat">${esc(p.name)}</h3>${statusBadge(p.status)}
            </div>
            <p style="color:var(--muted);margin-top:8px;max-width:560px;line-height:1.6">${esc(p.description)}</p>
            <div class="ph-meta">
              <div class="m"><span>Entrega prevista</span><strong>${fmtDate(p.due)}</strong></div>
              <div class="m"><span>Tempo restante</span><strong>${remaining > 0 ? remaining + ' dias' : 'Concluído'}</strong></div>
              <div class="m"><span>Última atualização</span><strong>${timeAgo(p.updatedAt)}</strong></div>
            </div>
            <a href="#/project/${p.id}" class="btn btn-primary btn-sm" style="margin-top:22px">Ver projeto ${svg('arrow',15)}</a>
          </div>
          <div class="progress-ring" style="--p:${p.progress}">
            <span class="pr-val">${p.progress}%<small>CONCLUÍDO</small></span>
          </div>
        </div>
      </div>

      <div class="grid grid-3">
        ${stats.map(s => `
          <div class="card glow-card stat">
            <div class="st-top"><span class="st-ico ${s.cls}">${svg(s.icon,21)}</span></div>
            <div><div class="st-val">${s.val}</div><div class="st-label">${s.label}</div></div>
          </div>`).join('')}
      </div>

      <div class="grid grid-2" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><div class="card-title"><span class="ico">${svg('timeline',18)}</span>Progresso do projeto</div>
            <a href="#/timeline" class="badge badge-muted">Ver cronograma</a></div>
          ${miniTimeline(p)}
        </div>
        <div class="card">
          <div class="card-head"><div class="card-title"><span class="ico">${svg('messages',18)}</span>Atividade recente</div></div>
          ${recentActivity()}
        </div>
      </div>`;
  };

  function miniTimeline(p) {
    return `<div class="timeline">${p.timeline.map(t => `
      <div class="tl-item ${t.state === 'done' ? 'done' : t.state === 'active' ? 'active' : ''}">
        <span class="tl-dot">${t.state === 'done' ? svg('check',12) : t.state === 'active' ? '' : ''}</span>
        <h4>${t.label}</h4>${t.desc ? `<p>${esc(t.desc)}</p>` : ''}
        ${t.date ? `<span class="tl-date">${svg('clock',12)} ${fmtDate(t.date)}</span>` : ''}
      </div>`).join('')}</div>`;
  }

  function recentActivity() {
    const notifs = S.get().notifications.slice(0, 6);
    const iconFor = { update: 'trend', message: 'messages', file: 'files', payment: 'money' };
    const clsFor = { update: 'ico-blue', message: 'ico-amber', file: 'ico-cyan', payment: 'ico-green' };
    return `<div style="display:flex;flex-direction:column;gap:2px">${notifs.map(n => `
      <div style="display:flex;gap:13px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)">
        <span class="st-ico ${clsFor[n.type]||'ico-blue'}" style="width:38px;height:38px">${svg(iconFor[n.type]||'bolt',17)}</span>
        <div style="flex:1"><div style="font-size:13.5px">${n.text}</div>
          <small style="color:var(--muted2)">${timeAgo(n.at)}</small></div>
      </div>`).join('')}</div>`;
  }

  V.projects = () => {
    const ps = S.projects();
    return `
      <div class="view-head"><h2>Projetos</h2><p>Todos os seus projetos com a Guatelipe Web Development.</p></div>
      <div class="grid grid-3">
        ${ps.map(p => `
          <div class="card glow-card project-card" data-nav="project/${p.id}">
            <div class="pc-cover"><span class="pc-logo gradient-text">${esc(p.cover)}</span></div>
            <div class="pc-body">
              <span class="pc-cat">${esc(p.category)}</span>
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.description)}</p>
              <div class="progress" style="margin-top:16px"><span style="width:${p.progress}%"></span></div>
              <div class="pc-foot">
                <span class="pc-prog">${p.progress}% concluído</span>${statusBadge(p.status)}
              </div>
            </div>
          </div>`).join('')}
      </div>`;
  };

  V.project = (id) => {
    const p = S.project(id);
    const c = S.get();
    const relFiles = c.files.slice(0, 6);
    return `
      <a href="#/projects" class="btn btn-ghost btn-sm" style="margin-bottom:18px">${svg('back',15)} Voltar</a>
      <div class="view-head">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
          <h2>${esc(p.name)}</h2>${statusBadge(p.status)}
        </div>
        <p>${esc(p.category)} · Início ${fmtDate(p.start)} · Entrega ${fmtDate(p.due)}</p>
      </div>

      <div class="grid grid-3" style="margin-bottom:18px">
        <div class="card col-span-2">
          <div class="card-head"><div class="card-title">Descrição</div></div>
          <p style="color:var(--muted);line-height:1.7">${esc(p.description)}</p>
          <div style="margin-top:20px"><div class="card-title" style="margin-bottom:12px">Tecnologias</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">${p.tech.map(t=>`<span class="badge badge-muted">${esc(t)}</span>`).join('')}</div></div>
          ${p.notes ? `<div style="margin-top:20px"><div class="card-title" style="margin-bottom:8px">Observações</div>
            <p style="color:var(--muted);line-height:1.6;font-size:13.5px">${esc(p.notes)}</p></div>` : ''}
        </div>
        <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">
          <div class="progress-ring" style="--p:${p.progress}"><span class="pr-val">${p.progress}%<small>CONCLUÍDO</small></span></div>
          <div style="text-align:center"><div style="font-size:12px;color:var(--muted2)">Tempo restante</div>
            <strong style="font:700 18px Montserrat">${daysBetween(new Date().toISOString(), p.due) > 0 ? daysBetween(new Date().toISOString(), p.due) + ' dias' : 'Concluído'}</strong></div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-head"><div class="card-title"><span class="ico">${svg('timeline',18)}</span>Linha do tempo</div></div>
          ${miniTimeline(p)}
        </div>
        <div style="display:flex;flex-direction:column;gap:18px">
          <div class="card">
            <div class="card-head"><div class="card-title"><span class="ico">${svg('check',18)}</span>Checklist</div></div>
            ${p.checklist.length ? p.checklist.map(ck=>`
              <label style="display:flex;align-items:center;gap:11px;padding:9px 0;border-bottom:1px solid var(--line);cursor:default">
                <span style="width:20px;height:20px;border-radius:6px;display:grid;place-items:center;flex:none;${ck.done?'background:rgba(0,224,138,.16);border:1px solid var(--green);color:var(--green)':'border:1.5px solid var(--line2)'}">${ck.done?svg('check',12):''}</span>
                <span style="font-size:13.5px;${ck.done?'color:var(--muted2);text-decoration:line-through':''}">${esc(ck.label)}</span>
              </label>`).join('') : '<p style="color:var(--muted2)">Sem itens pendentes.</p>'}
          </div>
          <div class="card">
            <div class="card-head"><div class="card-title"><span class="ico">${svg('users',18)}</span>Equipe</div></div>
            ${p.team.map(m=>`<div style="display:flex;align-items:center;gap:12px;padding:8px 0">
              <span class="av" style="width:40px;height:40px;border-radius:11px;display:grid;place-items:center;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--blue),var(--cyan))">${m.initials}</span>
              <div><strong style="font-size:14px">${esc(m.name)}</strong><div style="color:var(--muted2);font-size:12px">${esc(m.role)}</div></div>
            </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:18px">
        <div class="card-head"><div class="card-title"><span class="ico">${svg('files',18)}</span>Arquivos relacionados</div>
          <a href="#/files" class="badge badge-muted">Ver todos</a></div>
        <div class="file-grid">${relFiles.map(fileCard).join('')}</div>
      </div>`;
  };

  V.timeline = () => {
    const p = S.project();
    const sched = S.get().schedule.slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
    const typeCls = { meeting:'ico-violet', delivery:'ico-green', milestone:'ico-blue', deadline:'ico-red' };
    const typeLabel = { meeting:'Reunião', delivery:'Entrega', milestone:'Marco', deadline:'Prazo' };
    return `
      <div class="view-head"><h2>Cronograma</h2><p>Datas importantes, entregas e marcos do seu projeto.</p></div>
      <div class="grid grid-2">
        <div class="card">
          <div class="card-head"><div class="card-title"><span class="ico">${svg('timeline',18)}</span>Progresso das etapas</div></div>
          ${miniTimeline(p)}
        </div>
        <div class="card">
          <div class="card-head"><div class="card-title"><span class="ico">${svg('calendar',18)}</span>Agenda</div></div>
          ${sched.map(s=>{
            const past = new Date(s.date) < new Date();
            return `<div style="display:flex;gap:14px;padding:13px 0;border-bottom:1px solid var(--line)">
              <div style="text-align:center;min-width:52px">
                <div style="font:800 20px Montserrat">${new Date(s.date).getDate()}</div>
                <div style="font-size:10px;color:var(--muted2);text-transform:uppercase">${MONTHS[new Date(s.date).getMonth()]}</div>
              </div>
              <span class="st-ico ${typeCls[s.type]}" style="width:38px;height:38px">${svg(s.type==='meeting'?'users':s.type==='delivery'?'check':s.type==='deadline'?'clock':'bolt',17)}</span>
              <div style="flex:1">
                <div style="display:flex;align-items:center;gap:8px"><strong style="font-size:14px">${esc(s.title)}</strong>
                  <span class="badge badge-muted" style="font-size:9px">${typeLabel[s.type]}</span></div>
                <p style="color:var(--muted2);font-size:12.5px;margin-top:3px">${esc(s.desc)}</p>
              </div>
              ${past?'<span class="badge badge-green" style="align-self:center"><span class="dot"></span>OK</span>':'<span class="badge badge-blue" style="align-self:center"><span class="dot"></span>Próximo</span>'}
            </div>`;
          }).join('')}
        </div>
      </div>`;
  };

  const fileTypeMeta = { image:{icon:'image',cls:'ico-cyan'}, pdf:{icon:'file',cls:'ico-red'}, video:{icon:'video',cls:'ico-violet'}, doc:{icon:'file',cls:'ico-blue'} };
  function fileCard(f) {
    const m = fileTypeMeta[f.type] || fileTypeMeta.doc;
    return `<div class="card glow-card file-card" data-file="${f.id}" data-url="${esc(f.url||'')}">
      <span class="fc-ico ${m.cls}">${svg(m.icon,22)}</span>
      <h4>${esc(f.name)}</h4>
      <div class="fc-meta"><span>${esc(f.size)}</span>·<span>${fmtDateShort(f.date)}</span></div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <span class="badge badge-muted" style="font-size:9px">${esc(f.category)}</span>
        <button class="btn-icon" style="width:30px;height:30px;margin-left:auto" title="Baixar" data-dl="${esc(f.url||'')}">${svg('download',15)}</button>
      </div>
    </div>`;
  }

  let fileFilter = 'Todos';
  V.files = () => {
    const files = S.get().files;
    const cats = ['Todos', ...Array.from(new Set(files.map(f=>f.category)))];
    const shown = fileFilter === 'Todos' ? files : files.filter(f=>f.category===fileFilter);
    return `
      <div class="view-head"><h2>Arquivos</h2><p>Todos os documentos, imagens e entregáveis do seu projeto.</p></div>
      <div class="filter-bar">
        ${cats.map(cat=>`<button class="chip-filter ${cat===fileFilter?'active':''}" data-filter="${esc(cat)}">${esc(cat)}</button>`).join('')}
        <span style="margin-left:auto;color:var(--muted2);font-size:13px">${shown.length} arquivo(s)</span>
      </div>
      ${shown.length ? `<div class="file-grid">${shown.map(fileCard).join('')}</div>`
        : `<div class="empty">${svg('files',46)}<h3>Nenhum arquivo nesta categoria</h3></div>`}`;
  };

  V.requests = () => {
    const rs = S.get().requests;
    const prioCls = { 'Alta':'badge-red','Média':'badge-amber','Baixa':'badge-muted' };
    const statCls = { 'Em análise':'badge-blue','Concluída':'badge-green','Em andamento':'badge-amber' };
    return `
      <div class="view-head" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">
        <div><h2>Solicitações</h2><p>Abra pedidos de alteração e acompanhe as respostas do time.</p></div>
        <button class="btn btn-primary" id="newRequestBtn">${svg('plus',17)} Nova solicitação</button>
      </div>
      <div id="requestForm"></div>
      <div style="display:flex;flex-direction:column;gap:14px">
        ${rs.length ? rs.map(r=>`
          <div class="card glow-card">
            <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap">
              <div style="flex:1;min-width:220px">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <strong style="font-size:16px">${esc(r.title)}</strong>
                  <span class="badge badge-muted" style="font-size:9px">${esc(r.category)}</span>
                </div>
                <p style="color:var(--muted);font-size:13.5px;margin-top:8px;line-height:1.6">${esc(r.desc)}</p>
                <small style="color:var(--muted2)">Aberta em ${fmtDate(r.at)}</small>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
                <span class="badge ${statCls[r.status]||'badge-blue'}"><span class="dot"></span>${esc(r.status)}</span>
                <span class="badge ${prioCls[r.priority]||'badge-muted'}">Prioridade ${esc(r.priority)}</span>
              </div>
            </div>
          </div>`).join('') : `<div class="empty">${svg('requests',46)}<h3>Nenhuma solicitação ainda</h3><p>Abra a primeira usando o botão acima.</p></div>`}
      </div>`;
  };

  V.messages = () => {
    S.markMessagesRead();
    const msgs = S.get().messages;
    return `
      <div class="view-head"><h2>Mensagens</h2><p>Converse diretamente com o time do seu projeto.</p></div>
      <div class="card">
        <div class="card-head">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="av" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--blue),var(--cyan))">CG</span>
            <div><strong style="font-size:15px">Carlos Guatelipe</strong>
              <div style="color:var(--muted2);font-size:12px;display:flex;align-items:center;gap:6px"><span style="width:6px;height:6px;border-radius:50%;background:var(--green);box-shadow:0 0 8px var(--green)"></span>Online agora</div></div>
          </div>
        </div>
        <div class="chat">
          <div class="chat-stream" id="chatStream">
            ${msgs.map(m=>`<div class="chat-msg ${m.from==='me'?'me':'them'}">
              <div class="bubble">${esc(m.text)}</div>
              <div class="meta">${fmtTime(m.at)}</div></div>`).join('')}
          </div>
          <form class="chat-input" id="chatForm">
            <input type="text" id="chatInput" placeholder="Escreva uma mensagem..." autocomplete="off">
            <button type="submit" class="btn-icon" style="background:linear-gradient(135deg,var(--blue),var(--cyan));color:#fff;border:none;width:46px;height:46px">${svg('send',18)}</button>
          </form>
        </div>
      </div>`;
  };

  V.payments = () => {
    const pay = S.get().payments;
    const paid = pay.history.filter(h=>h.status==='paid').reduce((a,b)=>a+b.amount,0);
    const pending = pay.total - paid;
    return `
      <div class="view-head"><h2>Pagamentos</h2><p>Acompanhe faturas, parcelas e histórico de pagamentos.</p></div>
      <div class="grid grid-3" style="margin-bottom:18px">
        <div class="card stat"><div class="st-top"><span class="st-ico ico-blue">${svg('money',21)}</span></div>
          <div><div class="st-val">${fmtMoney(pay.total)}</div><div class="st-label">Valor total</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-green">${svg('check',21)}</span></div>
          <div><div class="st-val">${fmtMoney(paid)}</div><div class="st-label">Total pago</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-amber">${svg('clock',21)}</span></div>
          <div><div class="st-val">${fmtMoney(pending)}</div><div class="st-label">Em aberto</div></div></div>
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title"><span class="ico">${svg('payments',18)}</span>Histórico e vencimentos</div>
          <span class="badge badge-muted">Método: ${esc(pay.method)}</span></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>Descrição</th><th>Valor</th><th>Vencimento</th><th>Status</th><th></th></tr></thead>
            <tbody>${pay.history.map(h=>`
              <tr>
                <td><strong>${esc(h.label)}</strong><div style="color:var(--muted2);font-size:11px">${esc(h.method)}</div></td>
                <td>${fmtMoney(h.amount)}</td>
                <td>${fmtDate(h.date)}</td>
                <td>${h.status==='paid'?'<span class="badge badge-green"><span class="dot"></span>Pago</span>':'<span class="badge badge-amber"><span class="dot"></span>Pendente</span>'}</td>
                <td>${h.status==='paid'?`<button class="btn btn-ghost btn-sm" data-receipt="${h.id}">${svg('download',15)} Recibo</button>`:`<button class="btn btn-primary btn-sm" data-pay="${h.id}">Pagar via PIX</button>`}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  };

  V.domain = () => {
    const d = S.get().domain;
    const rows = [
      { label: 'Domínio', val: d.name, badge: 'badge-green', state: 'Ativo' },
      { label: 'Status DNS', val: d.dns, badge: 'badge-green', state: d.dns },
      { label: 'Certificado SSL', val: `Válido até ${fmtDate(d.sslValidUntil)}`, badge: 'badge-green', state: d.ssl },
      { label: 'Cloudflare', val: 'Proxy ativo', badge: 'badge-green', state: d.cloudflare },
      { label: 'Registrador', val: d.registrar, badge: 'badge-muted', state: '—' },
      { label: 'Validade do domínio', val: fmtDate(d.validUntil), badge: 'badge-blue', state: 'Renovação anual' },
    ];
    return `
      <div class="view-head"><h2>Domínio</h2><p>Status de DNS, SSL e configuração do seu domínio em tempo real.</p></div>
      <div class="card glow-card" style="margin-bottom:18px;display:flex;align-items:center;gap:20px;flex-wrap:wrap">
        <span class="st-ico ico-blue" style="width:60px;height:60px">${svg('globe',28)}</span>
        <div><div style="font:800 24px Montserrat">${esc(d.name)}</div>
          <div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap">
            <span class="badge badge-green"><span class="dot"></span>DNS ${d.dns}</span>
            <span class="badge badge-green"><span class="dot"></span>SSL ${d.ssl}</span>
            <span class="badge badge-green"><span class="dot"></span>Cloudflare</span>
          </div></div>
        <a href="https://${d.name}" target="_blank" rel="noopener" class="btn btn-ghost" style="margin-left:auto">${svg('eye',16)} Visitar site</a>
      </div>
      <div class="grid grid-2">${rows.map(r=>`
        <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:14px">
          <div><div style="color:var(--muted2);font-size:12px">${r.label}</div><strong style="font-size:15px">${esc(r.val)}</strong></div>
          <span class="badge ${r.badge}"><span class="dot"></span>${esc(r.state)}</span>
        </div>`).join('')}</div>`;
  };

  V.hosting = () => {
    const h = S.get().hosting;
    const bar = (used,total,unit) => `<div class="progress" style="margin-top:8px"><span style="width:${(used/total*100).toFixed(0)}%"></span></div>
      <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:var(--muted2)"><span>${used}${unit} usados</span><span>${total}${unit}</span></div>`;
    return `
      <div class="view-head"><h2>Hospedagem</h2><p>Servidor, armazenamento e disponibilidade do seu site.</p></div>
      <div class="grid grid-4" style="margin-bottom:18px">
        <div class="card stat"><div class="st-top"><span class="st-ico ico-green">${svg('server',21)}</span><span class="badge badge-green"><span class="dot"></span>${h.status}</span></div>
          <div><div class="st-val" style="font-size:22px">${esc(h.server)}</div><div class="st-label">Servidor</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-blue">${svg('trend',21)}</span></div>
          <div><div class="st-val">${h.uptime}%</div><div class="st-label">Disponibilidade (30d)</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-violet">${svg('shield',21)}</span></div>
          <div><div class="st-val" style="font-size:22px">${esc(h.backups)}</div><div class="st-label">Backups automáticos</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-cyan">${svg('bolt',21)}</span></div>
          <div><div class="st-val" style="font-size:18px">${timeAgo(h.lastDeploy)}</div><div class="st-label">Último deploy</div></div></div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('server',18)}</span>Armazenamento</div></div>
          <div style="font:800 26px Montserrat">${h.storageUsed} GB <span style="color:var(--muted2);font-size:14px;font-weight:400">de ${h.storageTotal} GB</span></div>${bar(h.storageUsed,h.storageTotal,' GB')}</div>
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('trend',18)}</span>Banda mensal</div></div>
          <div style="font:800 26px Montserrat">${h.bandwidthUsed} GB <span style="color:var(--muted2);font-size:14px;font-weight:400">de ${h.bandwidthTotal} GB</span></div>${bar(h.bandwidthUsed,h.bandwidthTotal,' GB')}</div>
      </div>`;
  };

  V.seo = () => {
    const s = S.get().seo;
    const scores = [
      { label: 'Performance', val: s.performance }, { label: 'Acessibilidade', val: s.accessibility },
      { label: 'Boas práticas', val: s.bestPractices }, { label: 'SEO', val: s.seo },
    ];
    const color = (v) => v >= 90 ? 'var(--green)' : v >= 50 ? 'var(--amber)' : 'var(--red)';
    return `
      <div class="view-head"><h2>SEO & Performance</h2><p>Como o Google enxerga o seu site — atualizado a cada auditoria.</p></div>
      <div class="grid grid-4" style="margin-bottom:18px">
        ${scores.map(sc=>`
          <div class="card glow-card" style="display:flex;flex-direction:column;align-items:center;gap:12px">
            <div class="progress-ring" style="--p:${sc.val};width:104px;height:104px;background:conic-gradient(${color(sc.val)} calc(${sc.val}*1%), rgba(255,255,255,.06) 0)">
              <span class="pr-val" style="font-size:22px">${sc.val}</span></div>
            <strong style="font-size:14px">${sc.label}</strong>
          </div>`).join('')}
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('bolt',18)}</span>Core Web Vitals</div></div>
          <div class="grid grid-3">
            <div style="text-align:center;padding:10px"><div style="font:800 24px Montserrat;color:var(--green)">${s.lcp}</div><small style="color:var(--muted2)">LCP</small></div>
            <div style="text-align:center;padding:10px"><div style="font:800 24px Montserrat;color:var(--green)">${s.cls}</div><small style="color:var(--muted2)">CLS</small></div>
            <div style="text-align:center;padding:10px"><div style="font:800 24px Montserrat;color:var(--green)">${s.fid}</div><small style="color:var(--muted2)">FID</small></div>
          </div></div>
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('seo',18)}</span>Indexação Google</div></div>
          ${[['Página indexada', s.indexed?'Sim':'Não', s.indexed],['Robots.txt', s.robots, s.robots==='OK'],['Sitemap.xml', s.sitemap, s.sitemap==='OK']].map(r=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)">
              <span style="font-size:14px">${r[0]}</span>
              <span class="badge ${r[2]?'badge-green':'badge-red'}"><span class="dot"></span>${r[1]}</span></div>`).join('')}
        </div>
      </div>`;
  };

  V.analytics = () => {
    const a = S.get().analytics;
    const max = Math.max(...a.weekly);
    const days = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    const donut = a.devices.reduce((acc,d,i)=>{ const start=acc.offset; const end=start+d.value; acc.grad.push(`${d.color} ${start}% ${end}%`); acc.offset=end; return acc; },{offset:0,grad:[]}).grad.join(', ');
    return `
      <div class="view-head"><h2>Analytics</h2><p>Visitantes, conversões e origem do tráfego do seu site.</p></div>
      <div class="grid grid-4" style="margin-bottom:18px">
        <div class="card stat"><div class="st-top"><span class="st-ico ico-blue">${svg('users',21)}</span><span class="st-trend up">${svg('trend',13)} ${a.visitorsTrend}%</span></div>
          <div><div class="st-val">${a.visitorsToday}</div><div class="st-label">Visitantes hoje</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-green">${svg('trend',21)}</span></div>
          <div><div class="st-val">${a.conversions}%</div><div class="st-label">Taxa de conversão</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-violet">${svg('clock',21)}</span></div>
          <div><div class="st-val" style="font-size:24px">${a.avgTime}</div><div class="st-label">Tempo médio</div></div></div>
        <div class="card stat"><div class="st-top"><span class="st-ico ico-cyan">${svg('eye',21)}</span></div>
          <div><div class="st-val">${a.weekly.reduce((x,y)=>x+y,0)}</div><div class="st-label">Visitas na semana</div></div></div>
      </div>
      <div class="grid grid-3">
        <div class="card col-span-2"><div class="card-head"><div class="card-title"><span class="ico">${svg('analytics',18)}</span>Visitantes (últimos 7 dias)</div></div>
          <div class="bars">${a.weekly.map(v=>`<div class="bar" style="height:${(v/max*100).toFixed(0)}%" title="${v} visitantes"></div>`).join('')}</div>
          <div class="bars-x">${days.map(d=>`<span>${d}</span>`).join('')}</div>
        </div>
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('users',18)}</span>Dispositivos</div></div>
          <div style="display:flex;align-items:center;gap:20px">
            <div style="width:120px;height:120px;border-radius:50%;flex:none;background:conic-gradient(${donut});position:relative">
              <div style="position:absolute;inset:22px;border-radius:50%;background:var(--panel)"></div></div>
            <div class="legend">${a.devices.map(d=>`<div class="lg"><i style="background:${d.color}"></i>${d.label}<b>${d.value}%</b></div>`).join('')}</div>
          </div>
        </div>
      </div>
      <div class="grid grid-3" style="margin-top:18px">
        ${[['Origem do tráfego',a.sources],['Países',a.countries],['Páginas mais acessadas',a.topPages]].map(([title,list])=>`
          <div class="card"><div class="card-head"><div class="card-title">${title}</div></div>
            ${list.map(r=>`<div style="padding:9px 0"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${esc(r.label)}</span><b>${r.value}%</b></div>
              <div class="progress" style="height:6px"><span style="width:${r.value}%"></span></div></div>`).join('')}
          </div>`).join('')}
      </div>`;
  };

  V.tato = () => `
    <div class="view-head"><h2>TATO.ia</h2><p>Seu assistente inteligente — conhece tudo sobre o seu projeto.</p></div>
    <div class="card glow-card" style="text-align:center;padding:50px 30px">
      <div style="width:88px;height:88px;margin:0 auto 22px;border-radius:26px;display:grid;place-items:center;background:linear-gradient(135deg,#091930,#040914);border:1px solid rgba(104,215,255,.4);box-shadow:0 0 40px rgba(20,121,255,.4)">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" stroke-width="2" width="44" height="44" stroke-linecap="round" stroke-linejoin="round">${I.tato}</svg>
      </div>
      <h3 style="font:800 24px Montserrat">Fale com o TATO.ia</h3>
      <p style="color:var(--muted);max-width:520px;margin:12px auto 26px;line-height:1.7">
        Pergunte sobre status, prazos, arquivos, pagamentos, domínio, hospedagem ou SEO. O TATO responde na hora, usando os dados reais do seu projeto.</p>
      <button class="btn btn-primary" id="openTatoBtn">${svg('messages',17)} Abrir assistente</button>
      <div class="grid grid-3" style="margin-top:34px;text-align:left">
        ${['Como está meu projeto?','Quanto falta para a entrega?','Meu domínio já está configurado?','Existe alguma pendência?','Quantos visitantes tive hoje?','Posso baixar o contrato?'].map(q=>`
          <button class="card tato-suggest" data-ask="${esc(q)}" style="text-align:left;cursor:pointer;font-size:13.5px;color:var(--muted)">${svg('bolt',15)} ${esc(q)}</button>`).join('')}
      </div>
    </div>`;

  V.profile = () => {
    const c = S.client();
    return `
      <div class="view-head"><h2>Perfil</h2><p>Gerencie seus dados e preferências de conta.</p></div>
      <div class="grid grid-3">
        <div class="card" style="text-align:center">
          <span class="av" style="width:96px;height:96px;border-radius:28px;margin:0 auto 16px;display:grid;place-items:center;font:800 34px Montserrat;color:#fff;background:linear-gradient(135deg,var(--blue),var(--cyan))">${c.avatarInitials}</span>
          <h3 style="font:800 19px Montserrat">${esc(c.fullName)}</h3>
          <p style="color:var(--muted2);font-size:13px">${esc(c.company)}</p>
          <span class="badge badge-blue" style="margin-top:12px"><span class="dot"></span>Plano ${esc(c.plan)}</span>
          <p style="color:var(--muted2);font-size:12px;margin-top:14px">Cliente desde ${fmtDate(c.memberSince)}</p>
        </div>
        <div class="card col-span-2">
          <div class="card-head"><div class="card-title">Dados pessoais</div></div>
          <form id="profileForm">
            <div class="grid grid-2">
              <div class="field"><label>Nome completo</label><input id="pf_name" value="${esc(c.fullName)}"></div>
              <div class="field"><label>Empresa</label><input id="pf_company" value="${esc(c.company)}"></div>
              <div class="field"><label>E-mail</label><input id="pf_email" type="email" value="${esc(c.email)}"></div>
              <div class="field"><label>Telefone</label><input id="pf_phone" value="${esc(c.phone)}"></div>
            </div>
            <div class="field"><label>Nova senha</label><input type="password" placeholder="Deixe em branco para manter"></div>
            <button type="submit" class="btn btn-primary">${svg('check',16)} Salvar alterações</button>
          </form>
        </div>
      </div>`;
  };

  V.settings = () => {
    const c = S.client();
    const toggle = (id, on, label, desc) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 0;border-bottom:1px solid var(--line)">
        <div><strong style="font-size:14px">${label}</strong><div style="color:var(--muted2);font-size:12.5px;margin-top:3px">${desc}</div></div>
        <button class="pf-toggle ${on?'on':''}" data-toggle="${id}" role="switch" aria-checked="${on}"
          style="width:48px;height:27px;border-radius:999px;position:relative;flex:none;transition:.25s;background:${on?'var(--blue)':'rgba(255,255,255,.12)'}">
          <span style="position:absolute;top:3px;left:${on?'24px':'3px'};width:21px;height:21px;border-radius:50%;background:#fff;transition:.25s"></span></button>
      </div>`;
    return `
      <div class="view-head"><h2>Configurações</h2><p>Notificações, aparência e preferências do portal.</p></div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('messages',18)}</span>Notificações</div></div>
          ${toggle('notifEmail', c.notifyEmail, 'Notificações por e-mail', 'Receba atualizações do projeto no seu e-mail')}
          ${toggle('notifPush', c.notifyPush, 'Notificações no portal', 'Alertas em tempo real dentro do portal')}
        </div>
        <div class="card"><div class="card-head"><div class="card-title"><span class="ico">${svg('settings',18)}</span>Preferências</div></div>
          <div class="field"><label>Idioma</label><select id="set_lang"><option ${c.language==='pt-BR'?'selected':''}>pt-BR</option><option>en-US</option><option>es-ES</option></select></div>
          <div class="field"><label>Tema</label><select id="set_theme"><option ${c.theme==='dark'?'selected':''} value="dark">Escuro (padrão)</option><option value="light">Claro</option></select></div>
          <button class="btn btn-ghost" id="resetDemo" style="margin-top:6px">Restaurar dados de demonstração</button>
        </div>
      </div>`;
  };

  /* ---------------------------------------------------------------- router */
  const META = {
    dashboard: ['Dashboard','Visão geral'], projects: ['Projetos','Seus projetos'],
    project: ['Projeto','Detalhes do projeto'], timeline: ['Cronograma','Datas e etapas'],
    files: ['Arquivos','Gerenciador de arquivos'], requests: ['Solicitações','Pedidos de alteração'],
    messages: ['Mensagens','Chat com o time'], payments: ['Pagamentos','Faturas e histórico'],
    domain: ['Domínio','DNS, SSL & Cloudflare'], hosting: ['Hospedagem','Servidor & recursos'],
    seo: ['SEO','Performance & Google'], analytics: ['Analytics','Tráfego & conversões'],
    tato: ['TATO.ia','Assistente inteligente'], profile: ['Perfil','Sua conta'], settings: ['Configurações','Preferências'],
  };

  function currentRoute() { return (location.hash.replace('#/','').split('/')[0]) || 'dashboard'; }

  function route() {
    const parts = location.hash.replace('#/','').split('/');
    const name = parts[0] || 'dashboard';

    if (name === 'logout') { if (S.logout) S.logout(); PortalAuth.logout(); location.replace('login.html'); return; }

    if (!S.get()) return; // aguardando dados (modo API)

    const view = document.getElementById('view');
    let html = '';
    if (name === 'project' && parts[1]) html = V.project(parts[1]);
    else if (V[name]) html = V[name]();
    else html = V.dashboard();

    view.innerHTML = html;
    view.scrollTop = 0;
    document.querySelector('.main').scrollTop = 0;
    window.scrollTo(0,0);

    const meta = META[name] || META.dashboard;
    document.getElementById('tbTitle').textContent = meta[0];
    document.getElementById('tbCrumb').textContent = 'Portal do Cliente · ' + meta[1];

    renderSidebar();
    if (window.innerWidth <= 900) closeMobileSidebar();
    bindViewEvents(name, parts[1]);
  }

  /* ----------------------------------------------------- view interactions */
  function bindViewEvents(name, param) {
    // navegação por cards
    document.querySelectorAll('[data-nav]').forEach(el => el.addEventListener('click', () => { location.hash = '#/' + el.getAttribute('data-nav'); }));

    if (name === 'files') {
      document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { fileFilter = b.getAttribute('data-filter'); route(); }));
    }
    document.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); const u = b.getAttribute('data-dl'); if (u) window.open(u, '_blank', 'noopener'); else toast('download','Arquivo ainda não disponível'); }));
    document.querySelectorAll('[data-file]').forEach(el => el.addEventListener('click', () => { const u = el.getAttribute('data-url'); if (u) window.open(u, '_blank', 'noopener'); else toast('files','Arquivo ainda não disponível'); }));

    if (name === 'messages') bindChat();
    if (name === 'requests') bindRequests();
    if (name === 'payments') {
      document.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', () => openPixModal(b.getAttribute('data-pay'))));
      document.querySelectorAll('[data-receipt]').forEach(b => b.addEventListener('click', () => toast('download','Recibo baixado (demonstração)')));
    }
    if (name === 'profile') {
      const f = document.getElementById('profileForm');
      if (f) f.addEventListener('submit', (e) => { e.preventDefault();
        const pw = f.querySelector('input[type=password]');
        Promise.resolve(S.saveProfile({ fullName: pf_name.value, company: pf_company.value, email: pf_email.value, phone: pf_phone.value, password: pw ? pw.value : '' }))
          .then(() => { toast('check','Perfil atualizado com sucesso'); renderSidebar(); })
          .catch(err => toast('requests', err.message || 'Não foi possível salvar')); });
    }
    if (name === 'settings') {
      document.querySelectorAll('.pf-toggle').forEach(t => t.addEventListener('click', () => {
        const key = t.getAttribute('data-toggle');
        const c = S.client();
        const patch = key==='notifEmail' ? { notifyEmail: !c.notifyEmail } : { notifyPush: !c.notifyPush };
        Promise.resolve(S.saveSettings(patch)).then(() => route());
      }));
      const reset = document.getElementById('resetDemo');
      if (reset) reset.addEventListener('click', () => { S.reset(); toast('check','Dados de demonstração restaurados'); route(); });
      const theme = document.getElementById('set_theme');
      if (theme) theme.addEventListener('change', () => toast('settings', theme.value==='light'?'Tema claro chega em breve ✨':'Tema escuro aplicado'));
    }
    if (name === 'tato') {
      const ob = document.getElementById('openTatoBtn');
      if (ob) ob.addEventListener('click', () => window.TatoClient && window.TatoClient.open());
      document.querySelectorAll('.tato-suggest').forEach(b => b.addEventListener('click', () => window.TatoClient && window.TatoClient.ask(b.getAttribute('data-ask'))));
    }
  }

  function bindChat() {
    const stream = document.getElementById('chatStream');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    if (stream) stream.scrollTop = stream.scrollHeight;
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim(); if (!text) return;
      S.sendMessage(text); input.value = '';
      appendChat(stream, { from:'me', text, at:new Date().toISOString() });
      // resposta automática só no modo demo offline (no modo real o time/admin responde)
      const offline = !(window.PORTAL_CONFIG && window.PORTAL_CONFIG.apiBase);
      if (offline) setTimeout(() => {
        const reply = { from:'them', text:'Recebido! Vou verificar e já te retorno. 👍', at:new Date().toISOString() };
        S.update(db => db.messages.push(Object.assign({id:'m'+Date.now(),read:true}, reply)));
        appendChat(stream, reply);
      }, 1400);
    });
  }
  function appendChat(stream, m) {
    const div = document.createElement('div');
    div.className = 'chat-msg ' + (m.from==='me'?'me':'them');
    div.innerHTML = `<div class="bubble">${esc(m.text)}</div><div class="meta">${fmtTime(m.at)}</div>`;
    stream.appendChild(div); stream.scrollTop = stream.scrollHeight;
  }

  function bindRequests() {
    const btn = document.getElementById('newRequestBtn');
    const holder = document.getElementById('requestForm');
    if (!btn) return;
    btn.addEventListener('click', () => {
      if (holder.innerHTML) { holder.innerHTML = ''; return; }
      holder.innerHTML = `
        <div class="card" style="margin-bottom:18px;animation:viewIn .3s var(--ease)">
          <div class="card-head"><div class="card-title">${svg('plus',18)} Nova solicitação</div></div>
          <div class="grid grid-2">
            <div class="field"><label>Título *</label><input id="rq_title" placeholder="Ex.: Ajustar cores do rodapé"></div>
            <div class="field"><label>Categoria</label><select id="rq_cat"><option>Alteração</option><option>Ajuste</option><option>Dúvida</option><option>Novo recurso</option><option>Urgência</option></select></div>
            <div class="field"><label>Prioridade</label><select id="rq_prio"><option>Baixa</option><option selected>Média</option><option>Alta</option></select></div>
          </div>
          <div class="field"><label>Descrição *</label><textarea id="rq_desc" placeholder="Descreva o que você precisa..."></textarea></div>
          <button class="btn btn-primary" id="rq_send">${svg('send',16)} Enviar solicitação</button>
        </div>`;
      document.getElementById('rq_send').addEventListener('click', () => {
        const title = rq_title.value.trim(), desc = rq_desc.value.trim();
        if (!title || !desc) { toast('requests','Preencha título e descrição'); return; }
        S.addRequest({ title, desc, category: rq_cat.value, priority: rq_prio.value });
        toast('check','Solicitação enviada! O time foi notificado.'); route();
      });
    });
  }

  /* ------------------------------------------------------------ shell UI */
  const sidebar = document.getElementById('sidebar');
  const main = document.getElementById('main');
  const scrim = document.getElementById('scrim');
  let collapsed = localStorage.getItem('portal_sidebar_collapsed') === '1';

  function applyCollapse() {
    if (window.innerWidth <= 900) return;
    sidebar.classList.toggle('collapsed', collapsed);
    main.classList.toggle('expanded', collapsed);
  }
  function closeMobileSidebar() { sidebar.classList.remove('mobile-open'); scrim.classList.remove('show'); }

  document.getElementById('sidebarToggle').addEventListener('click', () => {
    if (window.innerWidth <= 900) {
      const open = sidebar.classList.toggle('mobile-open');
      scrim.classList.toggle('show', open);
    } else {
      collapsed = !collapsed;
      localStorage.setItem('portal_sidebar_collapsed', collapsed ? '1' : '0');
      applyCollapse();
    }
  });
  scrim.addEventListener('click', closeMobileSidebar);
  window.addEventListener('resize', () => { applyCollapse(); if (window.innerWidth > 900) closeMobileSidebar(); });

  // sidebar delegated clicks (side-user -> profile)
  sidebar.addEventListener('click', (e) => {
    const u = e.target.closest('.side-user');
    if (u) location.hash = '#/profile';
  });

  /* ----------------------------------------------- notifications & bell */
  const bellBtn = document.getElementById('bellBtn');
  const notifPanel = document.getElementById('notifPanel');
  function renderBell() { if (!S.get()) return; document.getElementById('bellCount').textContent = S.unreadNotifications(); document.getElementById('bellCount').style.display = S.unreadNotifications()? 'grid':'none'; }
  function toggleNotifPanel() {
    if (notifPanel.innerHTML) { notifPanel.innerHTML = ''; return; }
    const ns = S.get().notifications;
    notifPanel.innerHTML = `
      <div style="position:fixed;top:70px;right:20px;z-index:200;width:340px;max-width:calc(100vw - 32px);animation:viewIn .25s var(--ease)"
        class="card" id="notifCard">
        <div class="card-head"><div class="card-title">${svg('messages',17)} Notificações</div>
          <button class="badge badge-muted" id="markAllRead">Marcar lidas</button></div>
        <div style="max-height:60vh;overflow-y:auto;margin:0 -8px">
          ${ns.map(n=>`<div style="display:flex;gap:11px;padding:11px 8px;border-radius:10px;${n.read?'':'background:rgba(20,121,255,.06)'}">
            <span style="width:8px;height:8px;border-radius:50%;margin-top:6px;flex:none;background:${n.read?'transparent':'var(--blue)'};box-shadow:${n.read?'none':'0 0 8px var(--blue)'}"></span>
            <div><div style="font-size:13px;line-height:1.5">${n.text}</div><small style="color:var(--muted2)">${timeAgo(n.at)}</small></div>
          </div>`).join('')}
        </div>
      </div>`;
    document.getElementById('markAllRead').addEventListener('click', () => { S.markNotificationsRead(); notifPanel.innerHTML=''; renderBell(); renderSidebar(); });
  }
  bellBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleNotifPanel(); });
  document.addEventListener('click', (e) => { if (notifPanel.innerHTML && !notifPanel.contains(e.target) && !bellBtn.contains(e.target)) notifPanel.innerHTML=''; });

  /* -------------------------------------------------------------- toasts */
  const toastWrap = document.getElementById('toastWrap');
  const toastMeta = { check:['ico-green','check'], download:['ico-cyan','download'], message:['ico-amber','messages'], update:['ico-blue','trend'], money:['ico-green','money'], files:['ico-cyan','files'], requests:['ico-violet','requests'], settings:['ico-blue','settings'] };
  function toast(type, text) {
    const m = toastMeta[type] || toastMeta.check;
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span class="t-ico ${m[0]}">${svg(m[1],16)}</span><span>${text}</span>`;
    toastWrap.appendChild(t);
    setTimeout(() => { t.style.opacity='0'; t.style.transform='translateY(10px)'; setTimeout(()=>t.remove(),300); }, 3400);
  }
  window.PortalToast = toast;

  /* ------------------------------------------------------- PIX (modal) */
  function openPixModal(payId) {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(2,5,11,.72);backdrop-filter:blur(6px);display:grid;place-items:center;padding:20px';
    ov.innerHTML = `<div class="card" style="max-width:420px;width:100%;text-align:center;position:relative">
      <button class="btn-icon" id="pixClose" style="position:absolute;top:14px;right:14px" aria-label="Fechar">✕</button>
      <h3 style="font:800 20px Montserrat">Pagamento via PIX</h3>
      <div id="pixBody" style="padding:14px 0"><div class="empty">${svg('money',40)}<h3>Gerando cobrança...</h3></div></div>
    </div>`;
    document.body.appendChild(ov);
    let poll = null;
    const close = () => { if (poll) clearInterval(poll); ov.remove(); };
    ov.querySelector('#pixClose').addEventListener('click', close);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

    const body = ov.querySelector('#pixBody');
    Promise.resolve(S.payPix(payId)).then(pix => {
      body.innerHTML = `
        ${pix.qrCodeBase64 ? `<img src="data:image/png;base64,${pix.qrCodeBase64}" alt="QR Code PIX" style="width:210px;height:210px;background:#fff;padding:10px;border-radius:14px;margin:4px auto;display:block">` : ''}
        <p style="color:var(--muted);font-size:13px;margin:12px 0 6px">Escaneie o QR no app do seu banco ou copie o código:</p>
        <div style="display:flex;gap:8px"><input id="pixCode" readonly value="${esc(pix.qrCode || '')}" style="flex:1;font-family:monospace;font-size:11px;padding:11px;border-radius:10px;background:var(--panel2);border:1px solid var(--line);color:var(--text)"><button class="btn btn-ghost btn-sm" id="pixCopy">Copiar</button></div>
        <button class="btn btn-primary" id="pixCheck" style="margin-top:16px;width:100%">Já paguei — verificar</button>
        <p id="pixMsg" style="color:var(--muted2);font-size:12px;margin-top:10px">A confirmação também aparece sozinha após o pagamento.</p>`;
      const msg = body.querySelector('#pixMsg');
      body.querySelector('#pixCopy').addEventListener('click', () => { const i = body.querySelector('#pixCode'); i.select(); try { document.execCommand('copy'); } catch (e) {} toast('check', 'Código PIX copiado'); });
      const check = () => Promise.resolve(S.checkPixStatus(payId)).then(r => {
        if (r.status === 'paid') { if (poll) clearInterval(poll); msg.style.color = 'var(--green)'; msg.textContent = 'Pagamento confirmado! ✅'; toast('money', 'Pagamento confirmado!'); setTimeout(() => { close(); route(); }, 1600); }
        else { msg.textContent = 'Ainda não identificamos o pagamento — tente novamente em instantes.'; }
      }).catch(() => {});
      body.querySelector('#pixCheck').addEventListener('click', check);
      poll = setInterval(check, 6000);
    }).catch(err => {
      body.innerHTML = `<div class="empty">${svg('money',40)}<h3>Não foi possível gerar o PIX</h3><p>${esc(err.message)}</p></div>`;
    });
  }

  /* -------------------------------------------------- realtime bindings */
  S.on('toast', (t) => toast(t.icon, t.text));
  S.on('change', () => { renderBell(); renderSidebar();
    // re-render live views passivamente
    const r = currentRoute();
    if (['dashboard','analytics','hosting'].includes(r)) {
      // atualiza sem perder foco de inputs
      if (!document.querySelector('input:focus, textarea:focus')) route();
    }
  });
  S.on('message', () => {
    if (currentRoute() === 'messages') {
      const stream = document.getElementById('chatStream');
      const last = S.get().messages[S.get().messages.length-1];
      if (stream && last.from === 'them') { appendChat(stream, last); S.markMessagesRead(); }
    }
  });

  /* ------------------------------------------------------------- startup */
  if (window.particlesJS) {
    particlesJS('particles-js', {
      particles: { number: { value: 34, density: { enable: true, value_area: 1000 } },
        color: { value: '#57aaff' }, shape: { type: 'circle' }, opacity: { value: .35, random: true },
        size: { value: 2, random: true }, line_linked: { enable: true, distance: 160, color: '#1e5cff', opacity: .08, width: 1 },
        move: { enable: true, speed: .8, random: true, out_mode: 'out' } },
      interactivity: { detect_on: 'canvas', events: { onhover: { enable: false } } }, retina_detect: true
    });
  }

  window.addEventListener('hashchange', route);
  applyCollapse();

  // Boot: aguarda os dados (Promise resolvida no modo offline; fetch no modo API)
  (S.ready || Promise.resolve()).then(() => {
    if (!location.hash) location.hash = '#/dashboard';
    renderBell();
    route();
    S.startSimulator();
  });
})();
