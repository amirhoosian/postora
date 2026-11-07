# Postora Database Schema & Architecture

This document describes the foundational database model for Postora, built on PostgreSQL and Prisma ORM.

## 1. Overview & Design Principles

The Postora data architecture follows strict relational boundaries designed for high throughput Telegram bot interactions and administrative consistency:

- **Primary Identifiers**: UUID v4 across all tables for deterministic distributed generation and decoupling from external sequence prediction.
- **Telegram Identifier Preservation**: Telegram IDs (`telegramId`) are stored as indexed `VARCHAR(64)` strings to prevent integer overflow (handling standard 64-bit Telegram user/chat IDs) while maintaining index performance.
- **Timezone Awareness**: All timestamps utilize `TIMESTAMPTZ` (`DateTime @db.Timestamptz`) to preserve absolute UTC moments across international and Persian solar calendar conversions.
- **Auditability & Traceability**: Critical administrative and monetary actions carry immutable audit trails (`audit_logs`) and transactional payment state tracking (`payments`).

---

## 2. Entity Descriptions & Relationships

```mermaid
erDiagram
    User ||--o{ Subscription : "has"
    User ||--o{ UsageRecord : "generates"
    User ||--o{ Payment : "initiates"
    User ||--o{ UserTemplate : "owns"
    User ||--o{ ProcessedMessage : "processes"
    User ||--o{ AuditLog : "triggers"
    Plan ||--o{ Subscription : "defines"
    Subscription ||--o{ Payment : "associated with"
    Template ||--o{ UserTemplate : "derived from"
```

### 2.1 User (`users`)

- **Purpose**: The central user entity linked to Telegram accounts.
- **Fields**:
  - `id`: UUID primary key.
  - `telegramId`: Unique Telegram account identifier.
  - `username`, `firstName`, `lastName`: Profile snapshot.
  - `languageCode`: User interface preference (`fa` default, `en` supported).
  - `role`: Role-based access control (`USER`, `ADMIN`, `SUPER_ADMIN`).
  - `status`: Account lifecycle state (`ACTIVE`, `SUSPENDED`, `BLOCKED`).
- **Data Ownership**: Root entity. Deleting a user cascades to subscriptions, usage records, user templates, and processed messages. Payments and audit logs remain preserved (or set null) for financial compliance.

### 2.2 Plan (`plans`)

- **Purpose**: Subscription tier definitions and resource allowances.
- **Fields**:
  - `id`: UUID primary key.
  - `code`: Unique business code (`FREE`, `PREMIUM_MONTHLY`, `PREMIUM_YEARLY`).
  - `tier`: Classification (`FREE`, `PREMIUM`, `ENTERPRISE`).
  - `priceAmount`: Decimal amount in specified currency.
  - `currency`: ISO or local currency code (`IRR`, `USD`, `TON`).
  - `durationDays`: Validity duration in days (0 for permanent).
  - `features`: JSON configuration for capability limits (e.g., maximum daily clean requests, custom graphics, watermark suppression).
  - `isActive`: Flag to activate/retire plans without dropping existing subscriptions.

### 2.3 Subscription (`subscriptions`)

- **Purpose**: Active or past entitlements connecting users to plans.
- **Fields**:
  - `id`: UUID primary key.
  - `userId`: Foreign key to `users`.
  - `planId`: Foreign key to `plans` (onDelete: Restrict to prevent orphaned historical plans).
  - `status`: Lifecycle (`ACTIVE`, `EXPIRED`, `CANCELED`, `PAST_DUE`).
  - `startsAt`, `endsAt`: Active validity period. Null `endsAt` represents lifetime/free access.
  - `autoRenew`: Renewal intent flag.

### 2.4 UsageRecord (`usage_records`)

- **Purpose**: Append-only log of billable or metered actions performed by users.
- **Fields**:
  - `id`: UUID primary key.
  - `userId`: Foreign key to `users`.
  - `actionType`: Identifier for the operation (`CLEAN_FORWARD`, `GENERATE_GRAPHIC`, `BUILD_TABLE`).
  - `unitsUsed`: Quantity consumed.
  - `metadata`: JSON payload with processing execution details.
  - `recordedAt`: Timestamp of the transaction.
- **Indexing**: Composite index on `[userId, recordedAt]` for fast quota evaluation within billing windows.

### 2.5 Payment (`payments`)

- **Purpose**: Financial transaction records from payment gateways.
- **Fields**:
  - `id`: UUID primary key.
  - `userId`: Foreign key to `users`.
  - `subscriptionId`: Optional link to the resulting subscription.
  - `amount`, `currency`: Monetary values.
  - `status`: Transaction status (`PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`).
  - `provider`: Gateway provider (`ZARINPAL`, `NOWPAYMENTS`, `TELEGRAM_STARS`, `MANUAL`).
  - `referenceId`: Unique transaction ID or authority token from the provider.
  - `metadata`: JSON payment gateway callback payloads.

### 2.6 Template (`templates`) & UserTemplate (`user_templates`)

- **Purpose**: Reusable post blueprints.
- **Separation**:
  - `Template`: System-level, curated global templates available to all users.
  - `UserTemplate`: User-owned, custom layout configurations optionally branched from system templates.
- **Structure**: `contentStructure` stores JSON representations of text layouts, formatting styles, header/body/footer segments, and inline button grids.

### 2.7 ProcessedMessage (`processed_messages`)

- **Purpose**: Execution history of cleaned or reconstructed messages.
- **Retention & Privacy**: Enables users to retrieve previously formatted posts while allowing automated TTL pruning based on data retention policies.

### 2.8 AuditLog (`audit_logs`)

- **Purpose**: Security and compliance log for administrative operations and privilege modifications.
- **Fields**:
  - `id`: UUID primary key.
  - `actorId`: User ID of actor or null for system events.
  - `actorType`: Identity class (`USER`, `ADMIN`, `SYSTEM`).
  - `action`: Specific operation performed.
  - `targetEntity`, `targetId`: Resource targeted.
  - `changes`: JSON diff of altered state.
  - `ipAddress`, `userAgent`: Network context.

---

## 3. Indexing Strategy & Concurrency Considerations

1. **User Lookup by Telegram ID**:
   - `telegramId` carries a unique B-tree index. Since Telegram webhook payloads identify senders exclusively by numeric `from.id`, this guarantees O(1) user identification on incoming updates.
2. **Quota Checks**:
   - `[userId, recordedAt]` composite index allows fast range queries to compute usage within current billing intervals without full table scans.
3. **Subscription Validity**:
   - `[userId, status]` index allows immediate checking of active subscriber status before authorizing premium features.
4. **Idempotency in Payments**:
   - `referenceId` carries a unique constraint to prevent double-crediting on duplicate webhook retries from payment providers.
