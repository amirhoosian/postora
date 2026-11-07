# Postora — Task Tracking

## Phase 0: Backend Foundation Remediation (COMPLETE)

- [x] Task 1: Frontend Scope Correction (exclude `apps/admin` from active pnpm workspace, remove `dev:admin`, remove Next.js preset and legacy ESLint config, clean frontend env refs — `apps/admin` files preserved intact)
- [x] Task 2: Dependency Cleanup in `apps/api` (removed `@nestjs/terminus`, `pino-http`, `@nestjs/schematics`, `supertest`, `@types/supertest`)
- [x] Task 3: Database & Contracts Alignment (removed redundant indexes on `User.telegramId` and `Payment.referenceId`; added `PaymentStatus`/`PaymentProvider` to `@postora/contracts`)
- [x] Task 4: BullMQ and Redis Connection Stabilization (`maxRetriesPerRequest: null`, isolated `REDIS_QUEUE_URL`, shared connection, graceful lifecycle)
- [x] Task 5: Domain & Application Layer Architecture (framework-independent domain contracts, application ports and services)
- [x] Task 6: Telegram Integration Architecture (framework-independent incoming update contract, grammY adapter, protected-content shield, tested inbound rate-limiter)
- [x] Task 7: Security Hardening (timing-safe webhook verification, Prisma exception sanitization, production environment validation, logging redaction)
- [x] Task 8: Comprehensive Regression & Unit Testing Suite (33 tests)
- [x] Task 9: Documentation Updates (`ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md`, `README.md`, `TASKS.md`)
- [x] Task 10: Verification Suite (typecheck, lint, format:check, test, prisma validate/generate, nest build, docker compose config)

## Remaining / Deferred Work

- [x] Regenerate `pnpm-lock.yaml` and verify `pnpm install --frozen-lockfile`
      (resolved by pointing `XDG_RUNTIME_DIR` at a writable directory; the default
      `/run/user/1000` store-operation lock location is read-only in this sandbox).
- [ ] Phase 1: Forward Message Cleaning & Reconstruction Engine (the Cleaner).
- [ ] Reactivate `apps/admin` and restore the Next.js TS preset when the frontend phase begins.
- [ ] Outbound Telegram rate limiting (30 msg/s global, 1 msg/s per chat) once publishing is implemented.
- [ ] Telegram webhook IP allow-listing (deferred pending deployment/reverse-proxy requirements).
