# Postora

> Telegram-First Content Creation, Cleaning, and Reconstruction Platform.

Postora is a specialized platform empowering Telegram channel administrators and content creators with high-velocity post reconstruction, typography formatting, custom templates, inline button builders, and graphic post generation.

> **Current phase (Phase 0): backend-only.** The active pnpm workspace contains
> only the API and shared packages. `apps/admin` is preserved on disk as an
> unmodified prototype and is excluded from the workspace until the frontend phase.

---

## 1. Monorepo Architecture

```
postora/
├── apps/
│   ├── api/          # NestJS backend & grammY Telegram integration (active)
│   └── admin/        # Next.js admin console (preserved prototype, out of scope)
├── packages/
│   ├── contracts/    # Shared Zod schemas, DTOs, and inferred types
│   └── config/       # Shared TypeScript presets
├── infra/            # Local Docker Compose infrastructure (PostgreSQL & Redis)
├── docs/             # Technical specifications, roadmap, and database schema
└── scripts/          # Developer tooling and maintenance scripts
```

---

## 2. Technology Stack

- **Runtime**: Node.js 24 LTS, TypeScript (strict mode), pnpm workspaces.
- **Backend**: NestJS, grammY, PostgreSQL, Prisma ORM, Redis, BullMQ, Zod, Pino structured logging.
- **Image Processing**: Sharp, SVG vector rendering, Persian (Vazirmatn) & Latin typography.
- **Quality Assurance**: Vitest, ESLint (flat config), Prettier, TypeScript strict checks.

---

## 3. Quickstart & Local Development

### Prerequisites

- Node.js >= 24
- pnpm >= 10
- Docker & Docker Compose

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

### 3. Start Local Infrastructure

```bash
docker compose -f infra/docker-compose.yml up -d
```

### 4. Generate Prisma Client

```bash
pnpm prisma:generate
```

### 5. Start the Backend

```bash
# Run the API service (default: http://localhost:4000/api/v1)
pnpm dev:api
```

---

## 4. Verification & Testing

```bash
# Resolve and list the active workspace
pnpm -r list --depth -1

# Typecheck all active packages
pnpm typecheck

# Run automated tests
pnpm test

# Check code formatting
pnpm format:check

# Run linter
pnpm lint

# Build the backend for production
pnpm build

# Validate the Prisma schema and generate the client
pnpm --filter @postora/api exec prisma validate
pnpm prisma:generate

# Validate the Docker Compose configuration
docker compose -f infra/docker-compose.yml config
```

---

## 5. Engineering Documentation

- [Product Specification](docs/PRODUCT_SPEC.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Database Schema & Architecture](docs/DATABASE_SCHEMA.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Agent Operating Guidelines](AGENTS.md)
