/**
 * ==========================================================================
 * PAINEL DO ADMINISTRADOR — Guatelipe Web Development
 * Gerencia clientes e todos os dados do portal deles. Cada alteração é
 * enviada ao backend (/api/admin/*) e reflete em tempo real no portal do
 * cliente (o backend emite portal:change).
 * ==========================================================================
 */
(function () {
  'use strict';
  if (!window.PortalAuth.requireAuth()) return;
  if (window.PortalAuth.role() !== 'admin') { location.replace('index.html'); return; }

  var cfg = window.PORTAL_CONFIG || {};
  var API = (cfg.apiBase || (location.protocol !== 'file:' ? location.origin : '')).replace(/\/$/, '');
  var csrf = null;

  /* -------------------------------------------------------------- icons */
  var I = {
    clients: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2M16 3.1a4 4 0 0 1 0 7.8M22 21v-1a5 5 0 0 0-4-4.9"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    check: '<polyline points="20 6 9 17 4 12"/>', send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'
  };
  function svg(n, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="' + (w || 20) + '" height="' + (w || 20) + '" stroke-linecap="round" stroke-linejoin="round">' + (I[n] || '') + '</svg>'; }
  document.getElementById('icoClients').innerHTML = svg('clients', 19);
  document.getElementById('icoLogout').innerHTML = svg('logout', 19);

  /* ------------------------------------------------------------ helpers */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return 'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); }
  var view = document.getElementById('view');
  var val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };

  /* --------------------------------------------------------------- api */
  function api(path, method, body) {
    var headers = { 'Content-Type': 'application/json' };
    if (method && method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;
    return fetch(API + path, { method: method || 'GET', credentials: 'include', headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.status === 401) { PortalAuth.logout(); location.replace('login.html'); throw new Error('401'); }
        if (r.status === 403) { location.replace('index.html'); throw new Error('403'); }
        return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Erro'); return d; });
      });
  }

  /* -------------------------------------------------------------- toast */
  var toastWrap = document.getElementById('toastWrap');
  function toast(text, kind) {
    var t = document.createElement('div'); t.className = 'toast';
    var cls = kind === 'err' ? 'ico-red' : 'ico-green';
    t.innerHTML = '<span class="t-ico ' + cls + '">' + svg('check', 16) + '</span><span>' + esc(text) + '</span>';
    toastWrap.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); }, 3200);
  }

  /* ------------------------------------------------------------ router */
  function route() {
    var parts = location.hash.replace('#/', '').split('/');
    var name = parts[0] || 'clients';
    if (name === 'logout') { api('/api/auth/logout', 'POST').catch(function(){}); PortalAuth.logout(); location.replace('login.html'); return; }
    if (name === 'client' && parts[1]) return renderClient(parts[1]);
    renderClients();
  }

  /* ------------------------------------------------------- CLIENTES list */
  function renderClients() {
    document.getElementById('tbTitle').innerHTML = 'Clientes <span class="admin-badge">ADMIN</span>';
    document.getElementById('tbCrumb').textContent = 'Painel de administração';
    view.innerHTML = '<div class="empty">Carregando…</div>';
    api('/api/admin/clients').then(function (clients) {
      view.innerHTML =
        '<div class="view-head" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">' +
          '<div><h2>Clientes</h2><p>' + clients.length + ' cliente(s) cadastrado(s).</p></div>' +
          '<button class="btn btn-primary" id="newClientBtn">' + svg('plus', 17) + ' Novo cliente</button>' +
        '</div>' +
        '<div id="newClientForm"></div>' +
        (clients.length ? '<div class="grid grid-2">' + clients.map(clientCard).join('') + '</div>'
          : '<div class="empty">' + svg('clients', 46) + '<h3>Nenhum cliente ainda</h3><p>Crie o primeiro com o botão acima.</p></div>');
      document.getElementById('newClientBtn').addEventListener('click', toggleNewClient);
      Array.prototype.forEach.call(document.querySelectorAll('[data-client]'), function (el) {
        el.addEventListener('click', function () { location.hash = '#/client/' + el.getAttribute('data-client'); });
      });
    }).catch(function (e) { view.innerHTML = '<div class="empty"><h3>Erro ao carregar</h3><p>' + esc(e.message) + '</p></div>'; });
  }

  function clientCard(c) {
    return '<div class="card glow-card client-row" data-client="' + c.id + '">' +
      '<span class="av">' + esc(c.avatarInitials || '?') + '</span>' +
      '<div style="flex:1;min-width:0">' +
        '<strong style="font-size:15px">' + esc(c.fullName) + '</strong>' +
        '<div style="color:var(--muted2);font-size:12.5px">' + esc(c.email) + (c.company ? ' · ' + esc(c.company) : '') + '</div>' +
        '<div style="margin-top:8px;font-size:12px;color:var(--muted)">' + esc(c.projectName) + ' — ' + c.progress + '%</div>' +
      '</div>' +
      '<span class="badge badge-muted">' + c.projectCount + ' proj.</span>' +
    '</div>';
  }

  function toggleNewClient() {
    var h = document.getElementById('newClientForm');
    if (h.innerHTML) { h.innerHTML = ''; return; }
    h.innerHTML =
      '<div class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div class="card-title">' + svg('plus', 18) + ' Novo cliente</div></div>' +
        '<div class="row-inline" style="margin-bottom:14px">' +
          '<div class="field"><label>Nome completo *</label><input id="nc_name"></div>' +
          '<div class="field"><label>E-mail *</label><input id="nc_email" type="email"></div>' +
        '</div>' +
        '<div class="row-inline" style="margin-bottom:16px">' +
          '<div class="field"><label>Empresa</label><input id="nc_company"></div>' +
          '<div class="field"><label>Telefone</label><input id="nc_phone"></div>' +
          '<div class="field"><label>Plano</label><select id="nc_plan"><option>Standard</option><option>Premium</option></select></div>' +
        '</div>' +
        '<button class="btn btn-primary" id="nc_save">Criar cliente</button>' +
        '<p style="color:var(--muted2);font-size:12px;margin-top:10px">O cliente entra pela mesma tela de login (com Google usando este e-mail, ou senha que você definir depois).</p>' +
      '</div>';
    document.getElementById('nc_save').addEventListener('click', function () {
      if (!val('nc_name') || !val('nc_email')) return toast('Preencha nome e e-mail', 'err');
      api('/api/admin/clients', 'POST', { fullName: val('nc_name'), email: val('nc_email'), company: val('nc_company'), phone: val('nc_phone'), plan: val('nc_plan') })
        .then(function (r) { toast('Cliente criado!'); location.hash = '#/client/' + r.id; })
        .catch(function (e) { toast(e.message, 'err'); });
    });
  }

  /* -------------------------------------------------------- CLIENTE detail */
  var activeTab = 'projetos';
  var current = null;

  function renderClient(id) {
    view.innerHTML = '<div class="empty">Carregando…</div>';
    api('/api/admin/clients/' + id).then(function (c) {
      current = c;
      document.getElementById('tbTitle').innerHTML = esc(c.client.fullName) + ' <span class="admin-badge">CLIENTE</span>';
      document.getElementById('tbCrumb').textContent = c.client.email;
      var tabs = ['projetos', 'cronograma', 'arquivos', 'mensagens', 'solicitações', 'pagamentos', 'infra', 'perfil'];
      view.innerHTML =
        '<a href="#/clients" class="btn btn-ghost btn-sm" style="margin-bottom:16px">' + svg('back', 15) + ' Voltar</a>' +
        '<div class="admin-tabs">' + tabs.map(function (t) { return '<div class="admin-tab ' + (t === activeTab ? 'active' : '') + '" data-tab="' + t + '">' + t.charAt(0).toUpperCase() + t.slice(1) + '</div>'; }).join('') + '</div>' +
        '<div id="tabBody"></div>';
      Array.prototype.forEach.call(document.querySelectorAll('.admin-tab'), function (el) {
        el.addEventListener('click', function () { activeTab = el.getAttribute('data-tab'); renderTab(); });
      });
      renderTab();
    }).catch(function (e) { view.innerHTML = '<div class="empty"><h3>Erro</h3><p>' + esc(e.message) + '</p></div>'; });
  }

  function reload() { return renderClient(current.id); }
  function id() { return current.id; }

  function renderTab() {
    Array.prototype.forEach.call(document.querySelectorAll('.admin-tab'), function (el) { el.classList.toggle('active', el.getAttribute('data-tab') === activeTab); });
    var b = document.getElementById('tabBody');
    var fn = { projetos: tabProjetos, cronograma: tabCronograma, arquivos: tabArquivos, mensagens: tabMensagens, 'solicitações': tabSolic, pagamentos: tabPag, infra: tabInfra, perfil: tabPerfil }[activeTab];
    b.innerHTML = fn ? fn() : '';
    if (fn && fn.bind) fn.bind();
  }

  /* ---- Projetos ---- */
  function tabProjetos() {
    var ps = current.projects;
    return '<button class="btn btn-primary btn-sm" id="ap_new" style="margin-bottom:16px">' + svg('plus', 15) + ' Novo projeto</button>' +
      '<div id="ap_form"></div>' +
      (ps.length ? ps.map(function (p) {
        return '<div class="card" style="margin-bottom:16px" data-proj="' + p.id + '">' +
          '<div class="row-inline" style="margin-bottom:12px">' +
            '<div class="field"><label>Nome</label><input class="ap_name" value="' + esc(p.name) + '"></div>' +
            '<div class="field"><label>Categoria</label><input class="ap_cat" value="' + esc(p.category) + '"></div>' +
            '<div class="field" style="max-width:170px"><label>Status</label><select class="ap_status">' +
              opt('in_progress', 'Em andamento', p.status) + opt('done', 'Concluído', p.status) + opt('paused', 'Pausado', p.status) + '</select></div>' +
          '</div>' +
          '<div class="field"><label>Descrição</label><textarea class="ap_desc" rows="2">' + esc(p.description) + '</textarea></div>' +
          '<div class="row-inline" style="margin-bottom:12px">' +
            '<div class="field"><label>Início</label><input class="ap_start" type="date" value="' + esc(p.start) + '"></div>' +
            '<div class="field"><label>Entrega</label><input class="ap_due" type="date" value="' + esc(p.due) + '"></div>' +
            '<div class="field"><label>Progresso: <b class="ap_pv">' + p.progress + '%</b></label><input class="ap_prog slider" type="range" min="0" max="100" value="' + p.progress + '"></div>' +
          '</div>' +
          '<div class="field"><label>Observações</label><textarea class="ap_notes" rows="2">' + esc(p.notes) + '</textarea></div>' +
          '<div style="display:flex;gap:10px"><button class="btn btn-primary btn-sm ap_save">' + svg('check', 15) + ' Salvar</button>' +
          '<button class="btn btn-ghost btn-sm ap_del" style="color:var(--red)">' + svg('trash', 15) + ' Excluir</button></div>' +
        '</div>';
      }).join('') : '<div class="empty"><h3>Sem projetos</h3><p>Crie o primeiro acima.</p></div>');
  }
  tabProjetos.bind = function () {
    document.getElementById('ap_new').addEventListener('click', function () {
      var h = document.getElementById('ap_form');
      if (h.innerHTML) { h.innerHTML = ''; return; }
      h.innerHTML = '<div class="card" style="margin-bottom:16px"><div class="row-inline" style="margin-bottom:12px">' +
        '<div class="field"><label>Nome do projeto *</label><input id="np_name"></div>' +
        '<div class="field"><label>Categoria</label><input id="np_cat" placeholder="Site Institucional"></div>' +
        '</div><div class="row-inline" style="margin-bottom:12px"><div class="field"><label>Início</label><input id="np_start" type="date"></div>' +
        '<div class="field"><label>Entrega prevista</label><input id="np_due" type="date"></div></div>' +
        '<div class="field"><label>Descrição</label><textarea id="np_desc" rows="2"></textarea></div>' +
        '<button class="btn btn-primary btn-sm" id="np_save">Criar projeto</button></div>';
      document.getElementById('np_save').addEventListener('click', function () {
        if (!val('np_name')) return toast('Informe o nome', 'err');
        api('/api/admin/clients/' + id() + '/projects', 'POST', { name: val('np_name'), category: val('np_cat'), description: val('np_desc'), start: val('np_start'), due: val('np_due') })
          .then(function () { toast('Projeto criado — já aparece no portal do cliente!'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-proj]'), function (card) {
      var pid = card.getAttribute('data-proj');
      var range = card.querySelector('.ap_prog'); var pv = card.querySelector('.ap_pv');
      range.addEventListener('input', function () { pv.textContent = range.value + '%'; });
      card.querySelector('.ap_save').addEventListener('click', function () {
        api('/api/admin/projects/' + pid, 'PATCH', {
          name: card.querySelector('.ap_name').value, category: card.querySelector('.ap_cat').value,
          status: card.querySelector('.ap_status').value, description: card.querySelector('.ap_desc').value,
          start: card.querySelector('.ap_start').value, due: card.querySelector('.ap_due').value,
          progress: range.value, notes: card.querySelector('.ap_notes').value
        }).then(function () { toast('Projeto atualizado no portal do cliente ✅'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
      });
      card.querySelector('.ap_del').addEventListener('click', function () {
        if (!confirm('Excluir este projeto?')) return;
        api('/api/admin/projects/' + pid, 'DELETE').then(function () { toast('Projeto excluído'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
      });
    });
  };

  /* ---- Cronograma (timeline) ---- */
  function tabCronograma() {
    if (!current.projects.length) return '<div class="empty"><h3>Sem projeto</h3><p>Crie um projeto primeiro.</p></div>';
    return current.projects.map(function (p) {
      return '<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">' + esc(p.name) + '</div>' +
        '<span class="badge badge-blue">' + p.progress + '%</span></div>' +
        '<p style="color:var(--muted2);font-size:12px;margin-bottom:14px">Mude o estado das etapas — o progresso recalcula sozinho e atualiza o portal do cliente na hora.</p>' +
        p.timeline.map(function (t) {
          return '<div class="row-inline" style="margin-bottom:10px;align-items:center" data-pid="' + p.id + '" data-key="' + esc(t.key) + '">' +
            '<div style="flex:1"><strong style="font-size:14px">' + esc(t.label) + '</strong></div>' +
            '<div class="field" style="max-width:150px;margin:0"><select class="tl_state">' +
              opt('todo', 'A fazer', t.state) + opt('active', 'Em andamento', t.state) + opt('done', 'Concluída', t.state) + '</select></div>' +
            '<div class="field" style="max-width:160px;margin:0"><input class="tl_date" type="date" value="' + esc(dateVal(t.date)) + '"></div>' +
          '</div>';
        }).join('') + '</div>';
    }).join('');
  }
  tabCronograma.bind = function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (row) {
      var pid = row.getAttribute('data-pid'), key = row.getAttribute('data-key');
      function save() {
        api('/api/admin/projects/' + pid + '/timeline/' + key, 'PATCH', { state: row.querySelector('.tl_state').value, date: row.querySelector('.tl_date').value })
          .then(function () { toast('Cronograma atualizado no portal do cliente ✅'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
      }
      row.querySelector('.tl_state').addEventListener('change', save);
      row.querySelector('.tl_date').addEventListener('change', save);
    });
  };

  /* ---- Arquivos (upload real via Cloudinary) ---- */
  function tabArquivos() {
    var fs = current.files;
    return '<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">' + svg('plus', 18) + ' Enviar arquivo ao cliente</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px">' +
        '<div class="field" style="max-width:200px"><label>Categoria</label><select id="af_cat">' + ['Logo', 'Manual', 'Contrato', 'Nota Fiscal', 'Mockups', 'Imagens', 'Vídeos', 'Documentos'].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>Arquivo</label><input id="af_file" type="file"></div>' +
      '</div>' +
      '<button class="btn btn-primary btn-sm" id="af_upload">' + svg('send', 15) + ' Enviar</button>' +
      '<p id="af_status" style="color:var(--muted2);font-size:12.5px;margin-top:10px"></p></div>' +
      (fs.length ? '<div class="table-wrap"><table class="data"><thead><tr><th>Arquivo</th><th>Categoria</th><th>Tamanho</th><th></th></tr></thead><tbody>' +
        fs.map(function (f) {
          var dl = f.url ? '<a class="btn btn-ghost btn-sm" href="' + esc(f.url) + '" target="_blank" rel="noopener">Abrir</a> ' : '';
          return '<tr><td>' + esc(f.name) + '</td><td>' + esc(f.category) + '</td><td>' + esc(f.size) + '</td><td style="white-space:nowrap">' + dl + '<button class="btn btn-ghost btn-sm af_del" data-fid="' + f.id + '" style="color:var(--red)">' + svg('trash', 14) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><h3>Sem arquivos</h3></div>');
  }
  tabArquivos.bind = function () {
    var status = document.getElementById('af_status');
    document.getElementById('af_upload').addEventListener('click', function () {
      var input = document.getElementById('af_file');
      var file = input.files && input.files[0];
      if (!file) return toast('Escolha um arquivo', 'err');
      status.style.color = 'var(--cyan)'; status.textContent = 'Enviando ' + file.name + '...';
      // 1) assinatura no backend
      api('/api/admin/clients/' + id() + '/upload-signature', 'POST')
        .then(function (sig) {
          // 2) upload direto ao Cloudinary
          var fd = new FormData();
          fd.append('file', file);
          fd.append('api_key', sig.apiKey);
          fd.append('timestamp', sig.timestamp);
          fd.append('folder', sig.folder);
          fd.append('signature', sig.signature);
          return fetch('https://api.cloudinary.com/v1_1/' + sig.cloudName + '/auto/upload', { method: 'POST', body: fd })
            .then(function (r) { return r.json(); });
        })
        .then(function (up) {
          if (!up || !up.secure_url) throw new Error(up && up.error ? up.error.message : 'Falha no upload');
          var type = up.format === 'pdf' ? 'pdf' : (up.resource_type === 'image' ? 'image' : up.resource_type === 'video' ? 'video' : 'doc');
          // 3) salva metadados + URL no portal do cliente
          return api('/api/admin/clients/' + id() + '/files', 'POST', {
            name: file.name, category: val('af_cat'), type: type, size: fmtBytes(up.bytes || file.size), url: up.secure_url
          });
        })
        .then(function () { toast('Arquivo enviado ao cliente ✅'); reload(); })
        .catch(function (e) { status.style.color = 'var(--red)'; status.textContent = 'Erro: ' + e.message; toast(e.message, 'err'); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.af_del'), function (b) {
      b.addEventListener('click', function () { api('/api/admin/files/' + b.getAttribute('data-fid'), 'DELETE').then(function () { toast('Removido'); reload(); }).catch(function (e) { toast(e.message, 'err'); }); });
    });
  };
  function fmtBytes(b) { b = Number(b) || 0; return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB'; }

  /* ---- Mensagens ---- */
  function tabMensagens() {
    return '<div class="card"><div class="card-head"><div class="card-title">Conversa com ' + esc(current.client.name) + '</div></div>' +
      '<div class="chat" style="height:auto"><div class="chat-stream" id="am_stream" style="max-height:380px">' +
        current.messages.map(function (m) { return '<div class="chat-msg ' + (m.from === 'them' ? 'me' : 'them') + '"><div class="bubble">' + esc(m.text) + '</div></div>'; }).join('') +
      '</div><form class="chat-input" id="am_form"><input id="am_input" placeholder="Escreva para o cliente..." autocomplete="off">' +
        '<button class="btn-icon" style="background:linear-gradient(135deg,var(--blue),var(--cyan));color:#fff;border:none;width:46px;height:46px">' + svg('send', 18) + '</button></form></div>' +
      '<p style="color:var(--muted2);font-size:12px;margin-top:8px">Suas mensagens aparecem como "time" no portal do cliente, em tempo real.</p>';
  }
  tabMensagens.bind = function () {
    var stream = document.getElementById('am_stream'); if (stream) stream.scrollTop = stream.scrollHeight;
    document.getElementById('am_form').addEventListener('submit', function (e) {
      e.preventDefault(); var t = val('am_input'); if (!t) return;
      api('/api/admin/clients/' + id() + '/messages', 'POST', { text: t }).then(function () { document.getElementById('am_input').value = ''; toast('Enviada'); reload(); }).catch(function (er) { toast(er.message, 'err'); });
    });
  };

  /* ---- Solicitações ---- */
  function tabSolic() {
    var rs = current.requests;
    if (!rs.length) return '<div class="empty"><h3>Nenhuma solicitação</h3><p>Quando o cliente abrir um pedido, aparece aqui.</p></div>';
    return rs.map(function (r) {
      return '<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:220px"><strong style="font-size:15px">' + esc(r.title) + '</strong>' +
        '<p style="color:var(--muted);font-size:13px;margin-top:6px">' + esc(r.desc) + '</p>' +
        '<small style="color:var(--muted2)">' + esc(r.category) + ' · Prioridade ' + esc(r.priority) + ' · ' + esc(r.at) + '</small></div>' +
        '<div class="field" style="max-width:180px;margin:0" data-req="' + r.id + '"><label>Status</label><select class="rq_status">' +
          opt('Em análise', 'Em análise', r.status) + opt('Em andamento', 'Em andamento', r.status) + opt('Concluída', 'Concluída', r.status) + '</select></div>' +
      '</div></div>';
    }).join('');
  }
  tabSolic.bind = function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-req] .rq_status'), function (sel) {
      sel.addEventListener('change', function () {
        var rid = sel.closest('[data-req]').getAttribute('data-req');
        api('/api/admin/requests/' + rid, 'PATCH', { status: sel.value }).then(function () { toast('Status atualizado'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
      });
    });
  };

  /* ---- Pagamentos ---- */
  function tabPag() {
    var p = current.payments;
    return '<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">Resumo financeiro</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px">' +
        '<div class="field"><label>Valor total (R$)</label><input id="pg_total" type="number" value="' + p.total + '"></div>' +
        '<div class="field"><label>Entrada (R$)</label><input id="pg_entry" type="number" value="' + p.entry + '"></div>' +
        '<div class="field" style="max-width:130px"><label>Parcelas</label><input id="pg_inst" type="number" value="' + p.installments + '"></div>' +
      '</div><button class="btn btn-primary btn-sm" id="pg_save">Salvar resumo</button></div>' +
      '<div class="card"><div class="card-head"><div class="card-title">Parcelas / cobranças</div></div>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>Descrição</th><th>Valor</th><th>Venc.</th><th>Status</th><th></th></tr></thead><tbody>' +
        p.history.map(function (h) { return '<tr><td>' + esc(h.label) + '</td><td>' + money(h.amount) + '</td><td>' + esc(h.date) + '</td><td>' + (h.status === 'paid' ? '<span class="badge badge-green"><span class="dot"></span>Pago</span>' : '<span class="badge badge-amber"><span class="dot"></span>Pendente</span>') + '</td><td>' + (h.status === 'paid' ? '' : '<button class="btn btn-primary btn-sm pg_paid" data-pid="' + h.id + '">Marcar pago</button>') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' +
        '<div class="row-inline" style="margin-top:16px"><div class="field"><label>Nova cobrança</label><input id="pg_label" placeholder="Parcela 2/3"></div>' +
        '<div class="field" style="max-width:140px"><label>Valor (R$)</label><input id="pg_amount" type="number"></div>' +
        '<div class="field" style="max-width:160px"><label>Vencimento</label><input id="pg_date" type="date"></div>' +
        '<button class="btn btn-ghost btn-sm" id="pg_add">Adicionar</button></div></div>';
  }
  tabPag.bind = function () {
    document.getElementById('pg_save').addEventListener('click', function () {
      api('/api/admin/clients/' + id() + '/payment', 'PATCH', { total: val('pg_total'), entry: val('pg_entry'), installments: val('pg_inst') }).then(function () { toast('Resumo salvo'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
    document.getElementById('pg_add').addEventListener('click', function () {
      if (!val('pg_label') || !val('pg_amount')) return toast('Preencha descrição e valor', 'err');
      api('/api/admin/clients/' + id() + '/payments', 'POST', { label: val('pg_label'), amount: val('pg_amount'), date: val('pg_date') }).then(function () { toast('Cobrança adicionada'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.pg_paid'), function (b) {
      b.addEventListener('click', function () { api('/api/admin/payments/' + b.getAttribute('data-pid'), 'PATCH', { status: 'paid' }).then(function () { toast('Marcado como pago ✅'); reload(); }).catch(function (e) { toast(e.message, 'err'); }); });
    });
  };

  /* ---- Infra (domínio/hospedagem/seo) ---- */
  function tabInfra() {
    var d = current.domain || {}, h = current.hosting || {}, s = current.seo || {};
    return '<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">Domínio</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px"><div class="field"><label>Domínio</label><input id="dm_name" value="' + esc(d.name) + '"></div>' +
      '<div class="field"><label>DNS</label><input id="dm_dns" value="' + esc(d.dns) + '"></div>' +
      '<div class="field"><label>SSL</label><input id="dm_ssl" value="' + esc(d.ssl) + '"></div>' +
      '<div class="field"><label>Cloudflare</label><input id="dm_cf" value="' + esc(d.cloudflare) + '"></div></div>' +
      '<button class="btn btn-primary btn-sm" id="dm_save">Salvar domínio</button></div>' +
      '<div class="card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">Hospedagem</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px"><div class="field"><label>Servidor</label><input id="hs_server" value="' + esc(h.server) + '"></div>' +
      '<div class="field"><label>Status</label><input id="hs_status" value="' + esc(h.status) + '"></div>' +
      '<div class="field" style="max-width:120px"><label>Uptime %</label><input id="hs_uptime" type="number" value="' + (h.uptime || 0) + '"></div></div>' +
      '<button class="btn btn-primary btn-sm" id="hs_save">Salvar hospedagem</button></div>' +
      '<div class="card"><div class="card-head"><div class="card-title">SEO</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px"><div class="field" style="max-width:130px"><label>Performance</label><input id="se_perf" type="number" value="' + (s.performance || 0) + '"></div>' +
      '<div class="field" style="max-width:130px"><label>SEO</label><input id="se_seo" type="number" value="' + (s.seo || 0) + '"></div>' +
      '<div class="field" style="max-width:130px"><label>Acessib.</label><input id="se_acc" type="number" value="' + (s.accessibility || 0) + '"></div>' +
      '<div class="field" style="max-width:130px"><label>Boas práticas</label><input id="se_bp" type="number" value="' + (s.bestPractices || 0) + '"></div></div>' +
      '<button class="btn btn-primary btn-sm" id="se_save">Salvar SEO</button></div>';
  }
  tabInfra.bind = function () {
    document.getElementById('dm_save').addEventListener('click', function () {
      api('/api/admin/clients/' + id() + '/domain', 'PATCH', { name: val('dm_name'), dns: val('dm_dns'), ssl: val('dm_ssl'), cloudflare: val('dm_cf') }).then(function () { toast('Domínio salvo'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
    document.getElementById('hs_save').addEventListener('click', function () {
      api('/api/admin/clients/' + id() + '/hosting', 'PATCH', { server: val('hs_server'), status: val('hs_status'), uptime: val('hs_uptime') }).then(function () { toast('Hospedagem salva'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
    document.getElementById('se_save').addEventListener('click', function () {
      api('/api/admin/clients/' + id() + '/seo', 'PATCH', { performance: val('se_perf'), seo: val('se_seo'), accessibility: val('se_acc'), bestPractices: val('se_bp') }).then(function () { toast('SEO salvo'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
  };

  /* ---- Perfil ---- */
  function tabPerfil() {
    var c = current.client;
    return '<div class="card"><div class="card-head"><div class="card-title">Dados do cliente</div></div>' +
      '<div class="row-inline" style="margin-bottom:12px"><div class="field"><label>Nome</label><input id="pf_name" value="' + esc(c.fullName) + '"></div>' +
      '<div class="field"><label>Empresa</label><input id="pf_company" value="' + esc(c.company) + '"></div></div>' +
      '<div class="row-inline" style="margin-bottom:14px"><div class="field"><label>E-mail</label><input id="pf_email" value="' + esc(c.email) + '"></div>' +
      '<div class="field"><label>Telefone</label><input id="pf_phone" value="' + esc(c.phone) + '"></div></div>' +
      '<button class="btn btn-primary btn-sm" id="pf_save">Salvar</button></div>';
  }
  tabPerfil.bind = function () {
    document.getElementById('pf_save').addEventListener('click', function () {
      api('/api/admin/clients/' + id(), 'PATCH', { fullName: val('pf_name'), company: val('pf_company'), email: val('pf_email'), phone: val('pf_phone') }).then(function () { toast('Cliente atualizado'); reload(); }).catch(function (e) { toast(e.message, 'err'); });
    });
  };

  /* ------------------------------------------------------------ utils */
  function opt(v, label, cur) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + label + '</option>'; }
  function dateVal(d) { return d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : ''; }

  /* ------------------------------------------------------------- boot */
  fetch(API + '/api/auth/csrf', { credentials: 'include' })
    .then(function (r) { return r.json(); })
    .then(function (d) { csrf = d.csrfToken; })
    .catch(function () {})
    .then(function () {
      window.addEventListener('hashchange', route);
      if (!location.hash) location.hash = '#/clients';
      route();
    });
})();
