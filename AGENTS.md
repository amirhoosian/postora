# Postora — Agent Operating Guidelines & Boundaries

This document defines the mandatory engineering boundaries and development protocols for AI assistants, automated tools, and engineers operating within the Postora codebase.

---

## 1. Core Operating Principles

1. **Safety First**:
   - Never deploy to production environments.
   - Never attempt to connect to production databases or external production services.
   - Never expose, print, log, or hardcode API tokens, bot secrets, JWT keys, or private certificates.
   - Never send Telegram messages or trigger live bot notifications during development or testing.

2. **Clean Monorepo Boundaries**:
   - Apps: `apps/api` (NestJS backend & grammY), `apps/admin` (Next.js admin).
   - Packages: `packages/contracts` (Zod schemas and shared types), `packages/config` (tooling configs).
   - Shared contracts must be authored in `packages/contracts` using Zod and imported across frontend and backend.
   - Domain logic must remain isolated from presentation (HTTP controllers, Telegram handlers) and infrastructure (Prisma, Redis, external APIs).

3. **Telegram Platform Compliance**:
   - Respect Telegram Protected Content: Never attempt to forward, scrape, or clean messages that carry `has_protected_content = true`.
   - Strictly adhere to Telegram Bot API rate limits (maximum 30 messages per second globally, 1 message per second per individual chat).
   - Never bypass Telegram Bot API boundaries using unauthorized scraping or client-side reverse engineering.

4. **Engineering Quality Standards**:
   - **TypeScript Strictness**: `strict: true` is strictly enforced. Never use `any`; use precise types or `unknown` with runtime type narrowing.
   - **File Size Constraint**: Keep source files under 200 lines where reasonably possible. Decompose large files into focused sub-modules.
   - **Documentation Integrity**: Keep comments minimal and focused on non-obvious architecture decisions. Avoid trivial comments that re-state the code.
   - **Error Handling**: Never swallow errors silently. Catch, log with structured context via `AppLogger`, and throw appropriate domain/HTTP exceptions.
   - **Bilingual Support**: Persian RTL (`dir="rtl"`) and English LTR (`dir="ltr"`) must be supported in user-facing components and typography systems.

---

## 2. Command & Execution Boundaries

- **Database Migrations**:
  - Use `pnpm --filter @postora/api prisma:generate` for type generation.
  - Do not run `prisma migrate deploy` or destructive schema migrations without explicit engineer review.
- **Dependency Management**:
  - Use `pnpm` workspace protocol (`workspace:*`).
  - Do not install redundant or overlapping packages.
- **Testing**:
  - Run tests with `pnpm test` (powered by Vitest).
  - Write unit and integration tests for every new business rule and data transformation.
