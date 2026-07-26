# 🔒 Segurança — Portal do Cliente (Guatelipe Web Development)

Relatório da postura de segurança do portal e do painel admin, o que foi
endurecido, e o que **você** precisa manter para proteger seus dados e os dos
clientes.

---

## ✅ Proteções já implementadas

### Autenticação e sessão
- **Senhas com hash bcrypt** (nunca guardadas em texto puro).
- **JWT em cookie HttpOnly** — o token não é acessível por JavaScript (protege
  contra roubo de sessão via XSS). `Secure` (só HTTPS) e `SameSite=Lax` em produção.
- **Login com Google** verificado no servidor (o ID token é validado direto no Google).
- **Papéis (roles)**: rotas de admin exigem `role=admin` (`requireAdmin`). Cliente
  recebe **403** ao tentar acessar o admin.
- **Cadastro público desativado** — só o admin cria contas (fecha criação de conta
  não-autenticada). Reabre com `ALLOW_PUBLIC_REGISTER=true`.

### Contra ataques web
- **CSRF**: double-submit token (`X-CSRF-Token`) obrigatório em toda mutação.
- **XSS**: dados de usuário são **escapados** ao renderizar (frontend) e ao montar
  textos de notificação (backend). Cookie de sessão é HttpOnly.
- **Content-Security-Policy (CSP)**: só permite scripts/estilos/imagens/conexões das
  origens que o portal realmente usa (Google, Cloudinary, fontes, mesma origem);
  bloqueia exfiltração para domínios estranhos, `object-src 'none'`, e clickjacking
  (`frame-ancestors 'self'`).
- **Helmet**: cabeçalhos de segurança (HSTS/HTTPS forçado por 180 dias, `X-Content-Type-Options`,
  `Referrer-Policy`, etc.).
- **SQL Injection**: Prisma parametriza todas as queries (imune por padrão).
- **Rate limiting**: 120 req/min global e **10 tentativas de login / 15 min**
  (anti força-bruta).
- **Validação de entrada** com Zod nas rotas de autenticação.

### Integrações
- **Cloudinary**: upload assinado no servidor — o **API Secret nunca sai do backend**;
  o arquivo vai direto do navegador para o Cloudinary.
- **Mercado Pago (PIX)**: o **Access Token fica só no servidor**. O webhook é público,
  mas a confirmação é feita **consultando a API do Mercado Pago** — ninguém consegue
  forjar um "pagamento aprovado".
- **CORS**: em produção, só as origens da allowlist recebem headers CORS.

---

## 🛡️ O que VOCÊ precisa manter (ações operacionais)

1. **Segredos fortes e rotacionados** (no painel do Render → Environment):
   - `JWT_SECRET` e `COOKIE_SECRET` — gerados automaticamente pelo Render (ótimo).
   - **Nunca** commite segredos no Git. O `.env` está no `.gitignore`. ✅
   - Se um segredo vazar (ex.: apareceu num print/chat), **rotacione** (gere um novo no
     provedor e atualize no Render). Rotacionar `JWT_SECRET` desloga todo mundo (esperado).

2. **Senha do admin**: você entra por **Google**, então o login por senha do admin fica
   praticamente inativo. Ainda assim, defina um `ADMIN_PASSWORD` forte no Render (não use
   o padrão de desenvolvimento).

3. **2FA na sua conta Google** (a conta admin `guatelipe.dev@gmail.com`): ative a
   verificação em duas etapas. É a chave do reino — se ela cair, o admin cai.

4. **Mercado Pago em produção**: quando trocar para o token de produção, guarde-o só no
   Render. Confirme que o webhook está na URL certa.

5. **Contas de cliente**: crie clientes só com e-mails que você confia. Cada cliente vê
   **apenas os próprios dados** (isolamento por usuário).

6. **Backups**: o plano free do Postgres do Render pode expirar (~90 dias). Faça backup
   periódico (Render → banco → export) ou migre para um plano pago para dados de clientes.

7. **Dependências**: rode `npm audit` no `backend/` de tempos em tempos e atualize o que
   for relevante.

---

## ⚠️ Limitações conhecidas / melhorias futuras
- **CSP com `'unsafe-inline'`**: o portal usa scripts inline, então a proteção de script
  do CSP é parcial (o escape de dados é a defesa principal contra XSS). Uma evolução seria
  migrar para CSP com *nonce*.
- **Recuperação de senha real** e **2FA para clientes**: dependem de e-mail (Resend), que
  por sua vez depende de um domínio verificado.
- **Logs/auditoria**: hoje não há trilha de auditoria de ações do admin. Para produção séria,
  vale registrar quem fez o quê.
- **Portfólio (Netlify)**: é um site estático (baixa superfície de ataque). O formulário usa
  EmailJS com chave pública (normal); considere um captcha se houver spam.

---

## 📮 Reportar uma vulnerabilidade
Achou um problema de segurança? Contate **guatelipe.dev@gmail.com** — não abra issue pública.
