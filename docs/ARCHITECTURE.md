# Postora — Technical Architecture Specification

## 1. Active Workspace Scope (Phase 0)

Postora is currently a **backend-only** pnpm workspace:

```
postora/
├── apps/
│   ├── api/          # NestJS backend & grammY Telegram integration (ACTIVE)
│   └── admin/        # Next.js admin console (PRESERVED, EXCLUDED from workspace)
├── packages/
│   ├── contracts/    # Shared Zod schemas and inferred types (ACTIVE)
│   └── config/       # Shared TypeScript presets (ACTIVE)
├── infra/            # Local Docker Compose (PostgreSQL & Redis)
└── docs/             # Specifications and roadmap
```

`apps/admin` remains on disk as an unmodified prototype. It is excluded from the
pnpm workspace and from the backend verification tooling (Prettier) until the
frontend phase begins. Re-add it to `pnpm-workspace.yaml` at that point.

---

## 2. Backend Layering (Clean Architecture)

The backend in `apps/api` enforces a unidirectional dependency rule:

```
presentation ──▶ application ──▶ domain
     │                │
     └──▶ infrastructure ──▶ application ports ──▶ domain
```

- **`src/domain`** — pure, framework-free contracts. Contains the incoming
  update model. Must not import NestJS, Prisma, or grammY.
- **`src/application`** — use-case services and ports (interfaces). Depends only
  on domain contracts and other ports, never on infrastructure implementations.
- **`src/infrastructure`** — adapters and services that implement application
  ports (Prisma, Redis, BullMQ, grammY, Sharp, Pino).
- **`src/presentation`** — HTTP transport boundary (controllers, pipes, filters).

### Key modules

| Layer          | Module                                             | Responsibility                                     |
| -------------- | -------------------------------------------------- | -------------------------------------------------- |
| domain         | `domain/telegram/incoming-update.ts`               | Framework-independent incoming update contract     |
| application    | `application/ports/telegram-*.port.ts`             | `TelegramUpdateHandler`, `TelegramInboundPort`     |
| application    | `application/telegram/update-dispatcher.ts`        | Routes updates to handlers                         |
| application    | `application/telegram/rate-limiter.ts`             | Inbound rate-limit policy                          |
| infrastructure | `infrastructure/telegram/grammy-update.adapter.ts` | grammY `Context`/`Update` → `IncomingUpdate`       |
| infrastructure | `infrastructure/telegram/telegram-bot.service.ts`  | grammY transport, implements `TelegramInboundPort` |
| infrastructure | `infrastructure/queue/queue.service.ts`            | BullMQ queue factory (dedicated Redis connection)  |
| infrastructure | `infrastructure/redis/redis.service.ts`            | Cache Redis client (separate from BullMQ)          |
| presentation   | `presentation/controllers/*`                       | HTTP controllers                                   |
| presentation   | `presentation/pipes/zod-validation.pipe.ts`        | Runtime Zod validation                             |
| presentation   | `presentation/filters/*`                           | Exception sanitization + Prisma error mapping      |

---

## 3. Telegram Integration Boundary

```
[ Telegram Cloud ]
        |
        | Update (webhook or polling)
        v
TelegramWebhookController  ── HTTP secret verification (timing-safe) + Zod validation
        |
        v
TelegramBotService (grammY)  ── implements TelegramInboundPort
        |
        v
GrammyUpdateAdapter  ── grammY Update → IncomingUpdate (framework-independent)
        |
        +──> protected-content shield (rejects has_protected_content)
        +──> inbound rate limiter (per-chat sliding window)
        v
UpdateDispatcher (application) ── routes to TelegramUpdateHandler(s)
```

- **Dual mode**: `TELEGRAM_BOT_MODE=polling|webhook`.
- **Framework independence**: application/domain code never imports grammY; only
  the adapter and `TelegramBotService` do.
- **Protected content**: enforced at the adapter boundary via
  `has_protected_content`; protected updates are logged and dropped before any
  handler runs.
- **Rate limiting**: a real, tested inbound rate limiter protects the update
  path. Outbound rate limits (30 msg/s global, 1 msg/s per chat) remain deferred
  until publishing is implemented in Phase 1.

---

## 4. Redis & BullMQ

- `RedisService` owns the **cache** connection (`REDIS_URL`, `maxRetriesPerRequest: 2`).
- `QueueService` owns a **separate, shared** BullMQ connection (`REDIS_QUEUE_URL`,
  falling back to `REDIS_URL`) configured with `maxRetriesPerRequest: null`, as
  BullMQ requires.
- One shared ioredis connection is reused across all queues (no duplicate
  connections); both services close their connections on shutdown.

---

## 5. Security Controls

- **Timing-safe secret comparison** (`security/timing-safe.ts`) with safe length
  handling for the webhook secret.
- **Sanitized Prisma errors** (`presentation/filters/prisma-error.mapper.ts`) for
  known codes (P2000, P2002, P2003, P2025) without leaking driver internals.
- **Production environment validation** (`config/env.schema.ts`) rejects
  development fallback credentials when `NODE_ENV=production`.
- **Logging redaction** (`infrastructure/logging/logger.service.ts`) strips
  authorization headers, tokens, and secrets.
- **Runtime validation** of external payloads via `ZodValidationPipe`.

### Deferred security controls

- Telegram webhook IP allow-listing: deferred pending deployment/reverse-proxy
  requirements (not implemented to avoid breaking proxied setups).
- Outbound message rate limiting: deferred until publishing exists (Phase 1).
