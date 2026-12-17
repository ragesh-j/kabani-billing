# Kabani Billing

A mini billing system: customers, invoices with line items, a dashboard, and
real-time notifications. Built as independent services behind an API gateway.

**Live app:** https://candidate1.kabanitech.com
**API:** https://candidate1-api.kabanitech.com
**Demo login:** `admin@kabani.test` / `Admin@12345` (shared securely with the panel)

## Architecture

```
Browser ──► Nginx (80/443) ──► Frontend (Next.js :3000)
                          └──► Gateway :4000 ──► Auth service :4001 ──► MongoDB (kabani_auth)
                                   │         └──► Billing service :4002 ──► MongoDB (kabani_billing)
                                   │                      │
                                   │                      └─ enqueue job ─► Redis (BullMQ)
                                   │                                          │
                                   └─ Socket.IO ◄── Redis pub/sub ◄── Worker ─┴─► MongoDB (kabani_notifications)
```

| Part | Folder | Role |
|---|---|---|
| Frontend | `frontend/web` | Next.js (App Router), Tailwind |
| Gateway | `backend/gateway` | Single entry point. Verifies JWTs, proxies to services, hosts Socket.IO, rate limiting |
| Auth service | `backend/auth-service` | Register, login, bcrypt hashing, JWT issuing |
| Billing service | `backend/billing-service` | Customers, invoices, dashboard, notifications API |
| Worker | `backend/worker` | Consumes BullMQ jobs, saves notifications, emits Socket.IO events |
| Infra | `infra/nginx`, `docker-compose*.yml`, `.github/workflows` | Reverse proxy, containers, CI/CD |

Key decisions:

- **All frontend requests go through the gateway.** Auth and billing are not published outside the Docker network.
- **Trust boundary:** the gateway verifies the JWT, then forwards `x-user-id` plus a shared `x-internal-key`. Billing rejects any request without the key.
- **Money is stored as integer paise.** Totals are calculated on the server, so there are no floating-point errors. The UI converts rupees to paise with string parsing and formats for display only.
- **Every query is scoped by `userId`**, so users only ever see their own data.
- **Atomic rules:** "only unpaid invoices can be edited or paid" is enforced inside the database update filter. Invoice numbers use an atomic counter.

## Local setup

Requirements: Node 22+, Docker, Git.

```bash
git clone <repo-url> && cd kabani-billing
cp .env.example .env            # then set JWT_SECRET and INTERNAL_API_KEY (16+ chars each)
echo NEXT_PUBLIC_API_URL=http://localhost:4000 > frontend/web/.env.local
npm install
docker compose -f docker-compose.dev.yml up -d     # MongoDB + Redis (Redis on host port 6380)
npm run seed --workspace=backend/auth-service      # creates the demo user
```

Start each service in its own terminal:

```bash
npm run dev --workspace=backend/auth-service
npm run dev --workspace=backend/billing-service
npm run dev --workspace=backend/gateway
npm run dev --workspace=backend/worker
npm run dev --workspace=frontend/web
```

Open http://localhost:3000. `.env` changes need a service restart.

### Run everything in Docker

```bash
docker compose up -d --build
docker compose exec auth-service node dist/seed.js
```

Open http://localhost:3000. Only the gateway (4000) and frontend (3000) are published, on loopback.

## Test login

| Email | Password |
|---|---|
| `admin@kabani.test` | `Admin@12345` |

Each user has separate customers and invoices. A second account can be created with `POST /auth/register`.

## API usage

All requests go to the gateway (`http://localhost:4000`). Responses use one shape:
`{ "success": true, "data": ... }` or `{ "success": false, "error": { "message", "details" } }`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | no | Create an account |
| POST | `/auth/login` | no | Returns `{ token, user }` |
| GET | `/auth/me` | token | Current user |
| GET | `/api/dashboard` | token | Counts and totals (paise) |
| GET / POST | `/api/customers` | token | List / create |
| GET / PUT | `/api/customers/:id` | token | View / edit |
| GET / POST | `/api/invoices` | token | List (`?status=paid\|unpaid`) / create |
| GET / PUT | `/api/invoices/:id` | token | View / edit (unpaid only) |
| PATCH | `/api/invoices/:id/pay` | token | Mark paid |
| GET | `/api/notifications` | token | Latest 30 plus unread count |
| PATCH | `/api/notifications/:id/read`, `/read-all` | token | Mark read |

Send `Authorization: Bearer <token>`. Example invoice body (prices in paise):

```json
{ "customerId": "<id>", "items": [{ "description": "Design", "quantity": 2, "unitPrice": 150000 }] }
```

Status codes: 200/201 success, 400 validation, 401 auth, 404 not found, 409 conflict (duplicate email, editing a paid invoice), 502 downstream service unavailable.

## Queue processing

1. Billing saves the invoice, then adds an `invoice-created` job to the BullMQ `notifications` queue in Redis. A failed enqueue is logged and never fails the invoice request.
2. The worker (a separate process) picks up the job, saves a notification in MongoDB, then emits the live event.
3. **Retries:** 5 attempts with exponential backoff (2s, 4s, 8s, 16s). Failed jobs are kept for inspection.
4. **No duplicates:** the job id is `invoice-created-<invoiceId>`, and the notification has a unique `dedupeKey` written with an upsert (`$setOnInsert`), so a retry never creates a second notification.
5. **Logging:** `job.log` per attempt, plus `completed` and `failed` lines in the worker output. View with `docker compose logs worker`.
6. Jobs wait in Redis if the worker is down and run when it returns. Redis uses AOF persistence in Docker.

## Socket.IO

- The Socket.IO server runs inside the gateway on the same port.
- The client sends its JWT in the handshake. The server verifies it and rejects bad or missing tokens. The user id comes from the token, never from the client.
- Each user joins a private room `user:<id>`, so a notification reaches only its owner (all of their open tabs).
- The worker has no sockets. It publishes through `@socket.io/redis-emitter`, and the gateway's Redis adapter delivers the event.
- Notifications are also stored in MongoDB. The bell loads them on connect and reconnect, so nothing is lost while offline.

## Deployment

- **Docker:** `backend/Dockerfile` (shared, one `SERVICE` build arg), `frontend/web/Dockerfile`, `docker-compose.yml`. MongoDB and Redis use named volumes.
- **Nginx:** `infra/nginx/kabani.conf` has two server blocks. `candidate1.kabanitech.com` goes to the frontend (:3000). `candidate1-api.kabanitech.com` goes to the gateway (:4000), including Socket.IO with WebSocket upgrade headers. HTTPS via Certbot.
- **CI/CD:** `.github/workflows/ci-cd.yml` runs lint, build (type-checks every service) and compose validation on every push and PR. A push to `main` that passes deploys over SSH (rsync, then `docker compose up -d --build`) and verifies the gateway health endpoint.
- **Secrets:** GitHub Actions secrets `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`. The server's `.env` is never overwritten by a deploy.
- **Server steps:** see "Server setup" below.

### Server setup (one time, Amazon Linux 2023)

1. Point DNS A records for both domains at the server.
2. Install Docker, Docker Compose and Nginx. Install Certbot in a Python venv (`/opt/certbot`). Allow ports 22, 80 and 443 in the AWS security group.
3. Create `~/kabani-billing/.env` with `JWT_SECRET`, `INTERNAL_API_KEY`, `CORS_ORIGIN=https://candidate1.kabanitech.com` and `NEXT_PUBLIC_API_URL=https://candidate1-api.kabanitech.com`.
4. Add the three GitHub secrets, push to `main`, then run `docker compose exec auth-service node dist/seed.js` once.
5. Copy `infra/nginx/kabani.conf` to `/etc/nginx/conf.d/`, reload Nginx, then run `certbot --nginx -d candidate1.kabanitech.com -d candidate1-api.kabanitech.com --redirect`.
6. Add a cron job for `certbot renew`.

The deploy pipeline does not update Nginx. Apply Nginx changes manually.

## Project structure

```
frontend/web/src/{app,components,context,lib}
backend/{gateway,auth-service,billing-service,worker}/src/{config,models,controllers,routes,middleware,utils}
infra/nginx
.github/workflows
```

## Known limitations and future work

- The JWT is stored in `localStorage` (simple, but exposed to XSS). An httpOnly cookie would be safer.
- MongoDB and Redis run without authentication, on a private Docker network. Production should add credentials and backups.
- Billing reads the notifications database directly. A stricter design would give notifications their own service.
- If Redis is down when an invoice is created, that notification is lost (the invoice is safe). An outbox table would fix this.
- Images are built on the server. A registry would be faster and reproducible.
- No automated tests beyond lint, type-checking and the build.
- Not implemented: tax, PDF export, payment gateways, email (not required).
