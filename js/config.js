/**
 * Configuração do Portal — detecta o ambiente automaticamente.
 *
 *  - file://              -> demo offline (mock em localStorage)
 *  - localhost/127.0.0.1  -> demo offline por padrão (troque LOCAL_API p/ ligar backend local)
 *  - qualquer outro host  -> backend na MESMA ORIGEM (produção: um serviço serve front + API)
 *
 * Para rodar o backend LOCAL: sirva o front por http (ex.: python -m http.server 8000)
 * e defina LOCAL_API abaixo como 'http://localhost:4000'.
 */
(function () {
  var LOCAL_API = ''; // '' = offline no local | 'http://localhost:4000' = backend local
  var host = location.hostname;
  var apiBase = '';

  if (location.protocol === 'file:') {
    apiBase = '';                       // demo offline
  } else if (host === 'localhost' || host === '127.0.0.1') {
    apiBase = LOCAL_API;                // local: escolha do dev
  } else {
    apiBase = location.origin;          // publicado: mesma origem (front + API juntos)
  }

  // Login com Google: cole aqui o "Client ID" gerado no Google Cloud Console
  // (algo como "1234-abc.apps.googleusercontent.com"). Vazio = botão do Google
  // fica oculto. O botão só funciona no modo backend (apiBase preenchido).
  var googleClientId = '380834754614-pqk2kannn04e9fdncbaslkj6rfoomvsk.apps.googleusercontent.com';

  window.PORTAL_CONFIG = { apiBase: apiBase, googleClientId: googleClientId };
})();
