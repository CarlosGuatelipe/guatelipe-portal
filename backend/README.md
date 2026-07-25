# Portal do Cliente — Backend

API real do Portal do Cliente da **Guatelipe Web Development**.

**Stack:** Node.js + Express + Prisma + Socket.IO · JWT em cookie **HttpOnly** · bcrypt · Zod · Helmet · rate-limit · CSRF (double-submit).

Banco: **SQLite** no desenvolvimento (zero setup). O schema é portável — em produção use **PostgreSQL** (veja abaixo).

---

## Como rodar (desenvolvimento)

```bash
cd backend
cp .env.example .env        # (o .env de dev já vem incluído)
npm install
npm run setup               # prisma generate + db push + seed
npm run dev                 # sobe em http://localhost:4000
```

> Se o `npm install` avisar sobre "install scripts" bloqueados (wrapper de segurança do npm),
> rode `npx prisma generate` manualmente antes do `npm run dev`.

**Cliente demo criado pelo seed:**
- E-mail: `severecorp1@gmail.com`
- Senha: `demo1234`

### Ligar o frontend no backend
1. Edite `../js/config.js` → `apiBase: 'http://localhost:4000'`
2. Sirva o frontend por HTTP a partir da pasta `cliente.guatelipe.dev`:
   ```bash
   python -m http.server 8000
   ```
3. Abra `http://localhost:8000/login.html` e entre com o cliente demo.

O origin `http://localhost:8000` já está liberado no CORS (`ALLOWED_ORIGINS` no `.env`).
Com o backend ligado, tudo passa a vir do banco e as atualizações chegam em tempo real
(o `DEMO_SIMULATOR` injeta atividade a cada ~20s pra você ver o realtime funcionando).

---

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET  | `/health` | Status do serviço |
| GET  | `/api/auth/csrf` | Emite/renova o token CSRF |
| POST | `/api/auth/login` | Login (seta cookie HttpOnly) |
| POST | `/api/auth/register` | Cadastro de novo cliente |
| POST | `/api/auth/logout` | Logout |
| GET  | `/api/auth/me` | Usuário da sessão |
| GET  | `/api/portal` | **Estado completo** do portal (agregado) |
| POST | `/api/portal/messages` | Cliente envia mensagem |
| POST | `/api/portal/messages/read` | Marca mensagens como lidas |
| POST | `/api/portal/requests` | Abre solicitação |
| POST | `/api/portal/notifications/read` | Marca notificações lidas |
| PATCH| `/api/portal/profile` | Atualiza perfil |
| PATCH| `/api/portal/settings` | Preferências/notificações |

Rotas de mutação exigem cookie de sessão **e** header `X-CSRF-Token`.

**Realtime (Socket.IO):** o cliente conecta autenticado pelo mesmo cookie e entra na sala
`user:<id>`. Eventos: `portal:change` (estado atualizado), `portal:message`, `portal:request`, `portal:toast`.

---

## Produção com PostgreSQL

1. Em `prisma/schema.prisma`, troque o datasource:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. No `.env`: `DATABASE_URL="postgresql://user:senha@host:5432/portal?schema=public"`
3. Gere e migre:
   ```bash
   npx prisma migrate deploy   # ou: npx prisma db push
   npm run seed                # opcional
   ```
4. Ajuste também: `NODE_ENV=production`, `COOKIE_SECURE=true`,
   `COOKIE_SAMESITE=none` (se front e back em domínios diferentes, exige HTTPS),
   `ALLOWED_ORIGINS` com a URL pública do portal, e **segredos** (`JWT_SECRET`, `COOKIE_SECRET`) longos e aleatórios.

O mesmo schema roda em SQLite e PostgreSQL sem alterações (sem enums nem tipos específicos de banco).

---

## Integração com o CRM (próximo passo)

Este backend é a **fonte da verdade**. Para o "reflete automaticamente no portal" da spec,
o CRM (`guatelipe-crm`) deve escrever neste mesmo banco (ex.: expondo endpoints de admin aqui,
protegidos por role `admin`, que criam mensagens/atualizam progresso/registram pagamentos e
disparam `emitToUser(...)`). O modelo `User.role` já prevê `admin`.
