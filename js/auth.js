/**
 * Auth guard (mock). No backend real: JWT/cookie HttpOnly + bcrypt viriam aqui.
 * Guarda uma sessão em localStorage e protege o app shell.
 */
(function () {
  'use strict';
  const SESSION_KEY = 'guatelipe_portal_session';

  const Auth = {
    login(email, remember, role) {
      const session = { email, role: role || 'client', at: Date.now(), remember: !!remember };
      const store = remember ? localStorage : sessionStorage;
      store.setItem(SESSION_KEY, JSON.stringify(session));
      // limpa o outro storage p/ evitar duplicidade
      (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
      return session;
    },
    role() { const s = this.session(); return s ? (s.role || 'client') : null; },
    homeFor(role) { return (role || this.role()) === 'admin' ? 'admin.html' : 'index.html'; },
    session() {
      try {
        const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    logout() {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    },
    requireAuth() {
      if (!this.session()) { window.location.replace('login.html'); return false; }
      return true;
    },
    redirectIfAuthed() {
      if (this.session()) { window.location.replace(this.homeFor()); return true; }
      return false;
    }
  };

  window.PortalAuth = Auth;
})();
