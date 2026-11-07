# Postora — Phased Development Roadmap

This roadmap defines the sequential, independently testable phases for taking Postora from foundational architecture to public availability.

---

## Phase 0: Engineering Foundation & Architecture (Backend-Only Remediation)

Status: complete (backend-only scope). The active workspace contains no frontend
application; `apps/admin` is preserved on disk as an unmodified prototype.

- [x] Backend-only pnpm workspace (`apps/admin` excluded, `dev:admin` removed).
- [x] Shared TypeScript presets and flat ESLint configuration (legacy ESLint removed).
- [x] Shared Zod contracts package, including `PaymentStatus` and Telegram update schemas.
- [x] PostgreSQL & Prisma schema modeling core entities (redundant indexes removed).
- [x] NestJS API bootstrap with structured logging, health checks, Redis, and BullMQ.
- [x] Clean-architecture boundaries: domain / application / infrastructure / presentation.
- [x] BullMQ Redis connection fixed (`maxRetriesPerRequest: null`, isolated config, lifecycle).
- [x] Zod validation active at the HTTP boundary with sanitized errors.
- [x] Framework-independent Telegram update contracts with a grammY adapter, protected-content shield, and inbound rate limiting.
- [x] Security hardening: timing-safe webhook secret, sanitized Prisma errors, production env validation, logging redaction.
- [x] Local Docker Compose infrastructure for PostgreSQL and Redis.
- [x] Regression test suites and lint/typecheck/format/build pipelines.

---

## Phase 1: Forward Message Cleaning & Reconstruction Engine

- **Objectives**: Enable users to send forwarded messages and receive clean, reconstructed content.
- **Key Deliverables**:
  - Entity-preserving message parser (Telegram HTML / MarkdownV2).
  - Attribution & header stripping logic.
  - Media attachment pass-through pipeline (Photos, Documents, Videos).
  - Protected content validator (`has_protected_content` check).
  - User quota tracking and `UsageRecord` persistence.
- **Testing Criterion**: Deterministic suite of test messages (links, formatting, quotes) verified before and after cleaning.

---

## Phase 2: Post Builder & Inline Keyboard Engine

- **Objectives**: Provide interactive Telegram post authoring with buttons and rich text.
- **Key Deliverables**:
  - Interactive bot conversation flow for creating posts.
  - Multi-row inline keyboard button builder (URL, callback, web app buttons).
  - Post preview generator with real-time editing.
  - Monospace and unicode table formatting generator.
- **Testing Criterion**: Interactive bot fixtures verifying button layout generation and Telegram payload limits.

---

## Phase 3: Graphic Card & Banner Generation Engine

- **Objectives**: Render branded image cards and visual summaries directly from Telegram.
- **Key Deliverables**:
  - Sharp and SVG templating engine with customizable themes.
  - Embedded Persian (Vazirmatn) and Latin font rendering.
  - Asynchronous background worker using BullMQ for image rasterization.
  - Watermark inclusion for Free tier and suppression for Premium tier.
- **Testing Criterion**: Automated visual regression testing for generated SVG/PNG outputs in both RTL and LTR modes.

---

## Phase 4: Template System & User Library

- **Objectives**: Allow channel creators to save and reuse structured post formats.
- **Key Deliverables**:
  - CRUD operations for user templates in API and Admin console.
  - Variable replacement engine (`{{title}}`, `{{author}}`, `{{source}}`).
  - Pre-packaged system templates for news, digests, and promotions.
- **Testing Criterion**: Template rendering tests verifying variable substitution and syntax safety.

---

## Phase 5: Monetization, Billing & Subscription Lifecycle

- **Objectives**: Implement automated subscriptions and payment gateways.
- **Key Deliverables**:
  - Payment gateway adapters (ZarinPal, Telegram Stars, crypto).
  - Webhook processing with idempotency guards and signature verification.
  - Automated subscription renewal, expiration, and downgrade workers in BullMQ.
  - Administrative subscription override controls in Next.js Admin.
- **Testing Criterion**: Simulated end-to-end payment webhook lifecycles with idempotent state verification.

---

## Phase 6: Operational Administration Plane & Analytics

- **Objectives**: Full administrative control over users, logs, and system quotas.
- **Key Deliverables**:
  - User directory with role management and status suspension.
  - Real-time audit log stream.
  - Platform configuration manager (rate limits, feature flags).
  - Operational health dashboard.
- **Testing Criterion**: End-to-end admin integration tests using typed client.

---

## Phase 7: AI-Assisted Transformations (Future)

- **Objectives**: LLM-powered summarization, rewriting, and translation.
- **Key Deliverables**:
  - Summarization pipeline for forwarded channel digests.
  - Tone adaptation (formal, news, social).
  - Persian-English bilingual translation pipeline.
