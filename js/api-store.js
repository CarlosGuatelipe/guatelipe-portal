/**
 * ==========================================================================
 * API STORE — versão do PortalStore conectada ao backend real.
 * Só é instalado quando PORTAL_CONFIG.apiBase está definido; senão, o
 * data.js (mock offline) continua no comando. Mantém EXATAMENTE a mesma
 * interface que o mock, então app.js e tato-client.js não mudam.
 * Estado agregado é buscado 1x e mantido atualizado via Socket.IO.
 * ==========================================================================
 */
(function () {
  'use strict';
  const cfg = window.PORTAL_CONFIG || {};
  if (!cfg.apiBase) return; // modo offline: usa o mock (data.js)

  const API = cfg.apiBase.replace(/\/$/, '');
  let db = null;
  let csrf = null;

  /* ---- event bus (idêntico ao mock) ---- */
  const listeners = {};
  const on = (e, cb) => { (listeners[e] = listeners[e] || []).push(cb); return () => off(e, cb); };
  const off = (e, cb) => { if (listeners[e]) listeners[e] = listeners[e].filter((f) => f !== cb); };
  const emit = (e, p) => { (listeners[e] || []).forEach((cb) => { try { cb(p); } catch (_) {} }); (listeners['*'] || []).forEach((cb) => cb({ evt: e, payload: p })); };

  /* ---- fetch helpers ---- */
  async function api(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (opts.method && opts.method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;
    const res = await fetch(API + path, { credentials: 'include', ...opts, headers });
    if (res.status === 401) { // sessão expirou
      window.PortalAuth && window.PortalAuth.logout();
      location.replace('login.html');
      throw new Error('unauthorized');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Erro na requisição.');
    return data;
  }

  async function refresh() { db = await api('/api/portal'); emit('change', db); return db; }

  /* ---- Socket.IO (carregado dinamicamente do backend) ---- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  async function connectSocket() {
    try {
      if (!window.io) await loadScript(API + '/socket.io/socket.io.js');
      const socket = window.io(API, { withCredentials: true, transports: ['websocket', 'polling'] });
      socket.on('portal:change', (payload) => { db = payload; emit('change', db); });
      socket.on('portal:message', (msg) => { emit('message', msg); });
      socket.on('portal:request', (r) => { emit('request', r); });
      socket.on('portal:toast', (t) => { emit('toast', t); });
    } catch (e) { console.warn('Socket.IO indisponível — seguindo sem realtime.', e); }
  }

  /* ---- API pública (mesma do mock) ---- */
  const Store = {
    on, off, emit,
    get: () => db,
    client: () => db.client,
    projects: () => db.projects,
    project: (id) => db.projects.find((p) => p.id === id) || db.projects[0],
    unreadMessages: () => db.messages.filter((m) => m.from === 'them' && !m.read).length,
    unreadNotifications: () => db.notifications.filter((n) => !n.read).length,
    openRequests: () => db.requests.filter((r) => r.status !== 'Concluída').length,
    pendingPayments: () => db.payments.history.filter((p) => p.status === 'pending').length,

    async sendMessage(text) {
      const msg = { id: 'tmp' + Date.now(), from: 'me', text, at: new Date().toISOString(), read: true };
      db.messages.push(msg); emit('change', db); // otimista
      try { await api('/api/portal/messages', { method: 'POST', body: JSON.stringify({ text }) }); } catch (_) {}
      return msg;
    },
    async addRequest(req) {
      try { const { request } = await api('/api/portal/requests', { method: 'POST', body: JSON.stringify(req) }); await refresh(); return request; }
      catch (_) { return null; }
    },
    async markMessagesRead() {
      db.messages.forEach((m) => (m.read = true));
      db.notifications.filter((n) => n.type === 'message').forEach((n) => (n.read = true));
      emit('change', db);
      try { await api('/api/portal/messages/read', { method: 'POST' }); } catch (_) {}
    },
    async markNotificationsRead() {
      db.notifications.forEach((n) => (n.read = true)); emit('change', db);
      try { await api('/api/portal/notifications/read', { method: 'POST' }); } catch (_) {}
    },
    async saveProfile(data) {
      const { client } = await api('/api/portal/profile', { method: 'PATCH', body: JSON.stringify(data) });
      db.client = client; emit('change', db); return client;
    },
    async saveSettings(data) {
      const { client } = await api('/api/portal/settings', { method: 'PATCH', body: JSON.stringify(data) });
      db.client = client; emit('change', db); return client;
    },
    async payPix(id) { return await api('/api/portal/payments/' + id + '/pix', { method: 'POST' }); },
    async checkPixStatus(id) { return await api('/api/portal/payments/' + id + '/pix-status'); },
    // update(mutator) mantido por compatibilidade: aplica local e emite (sem persistir genérico)
    update(mutator, evt) { mutator(db); if (evt) emit(evt, db); emit('change', db); },
    async reset() { await refresh(); },
    async logout() { try { await api('/api/auth/logout', { method: 'POST' }); } catch (_) {} },
    startSimulator() { /* no modo real quem simula é o backend */ },
  };

  /* ---- bootstrap ---- */
  Store.ready = (async () => {
    try {
      const { csrfToken } = await api('/api/auth/csrf');
      csrf = csrfToken;
      await refresh();
      await connectSocket();
    } catch (e) {
      // Sem sessão válida -> volta pro login
      window.PortalAuth && window.PortalAuth.logout();
      location.replace('login.html');
    }
  })();

  window.PortalStore = Store;
})();
