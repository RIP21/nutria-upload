# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

Nutria is an NX-managed monorepo using PNPM workspaces. The repository contains:
- **apps/**: Application projects (Fastify backend, Vite/React frontend)
- **packages/**: Shared packages (ESLint configs, TypeScript configs, email templates)

## Core Technologies

- **Package Manager**: PNPM 9.4.0 (managed via corepack)
- **Monorepo Tool**: NX 19.x
- **Runtime**: Node.js (version specified in `.nvmrc`)
- **Language**: TypeScript with path aliases via `imports` field (`#*` → `./src/*`)
- **Testing**: Vitest with separate configs for unit and e2e tests
- **Environment Variables**: dotenvx for encryption/decryption

## Common Commands

### Building and Development
```bash
pnpm build                  # Build all packages/apps
pnpm dev                    # Start development (context-dependent per package)
nx run <project>:dev        # Run specific project in dev mode
nx run <project>:build      # Build specific project
```

### Testing
```bash
pnpm test                   # Run all unit tests
pnpm test:e2e              # Run all e2e tests
nx run <project>:test       # Run unit tests for specific project
nx run <project>:test:e2e   # Run e2e tests for specific project

# For watch mode (in project directory):
pnpm test:watch            # Unit tests with watch
pnpm test:watch-ui         # Unit tests with Vitest UI
pnpm test:e2e:watch        # E2e tests with watch
pnpm test:e2e:watch-ui     # E2e tests with Vitest UI
```

### Code Quality
```bash
pnpm lint                  # Lint all projects
pnpm lint:fix             # Lint and auto-fix issues
pnpm typecheck            # Type-check all projects
pnpm format               # Format code with Prettier
```

### Dependency Management
```bash
pnpm syncpack:format           # Format package.json files
pnpm syncpack:lint             # Check for dependency mismatches
pnpm syncpack:fix-mismatches   # Fix dependency version mismatches
pnpm syncpack:list-mismatches  # List dependency mismatches
```

### Running Tasks with NX
```bash
nx <target> <project>                    # Run a single target
nx run-many -t <target>                  # Run target across all projects
nx run-many -t <target> -p <proj1> <proj2>  # Run target for specific projects
```

## Architecture

### NX Task Dependencies
NX orchestrates build order automatically via `targetDefaults` in `nx.json`:
- Most tasks (`build`, `test`, `lint`, etc.) depend on `^build` (upstream builds) and `prebuild`
- Tasks leverage NX caching based on defined inputs/outputs

### Fastify Backend (apps/fastify)

**Tech Stack:**
- Fastify web framework with Zod type provider
- Drizzle ORM with PostgreSQL
- Auth.js (formerly NextAuth) for authentication
- Nodemailer for emails using @nutria/email templates
- Testcontainers for e2e testing

**Key Directories:**
- `src/config/` - Configuration files
- `src/persistence/` - Database connection and schema
- `src/plugins/` - Fastify plugins
- `src/routes/` - API route handlers
- `src/services/` - Business logic
- `scripts/` - Utility scripts (migrations, etc.)

**Database Workflow:**
```bash
# From apps/fastify directory:
pnpm dev:infra          # Start Docker services (PostgreSQL, etc.)
pnpm dev:db:migrate     # Run Drizzle migrations
pnpm db:migrate         # Run migrations directly
```

**Testing Conventions:**
- Unit tests: `*.test.ts` (no specific vitest config, uses defaults)
- E2e/Integration tests: `*.test.e2e.ts` or `*.test.integration.ts` (uses `vitest.config.e2e.ts`)
- Use `@paralleldrive/cuid2` for test IDs (not faker UUIDs) for reliability
- E2e tests use Testcontainers to spin up PostgreSQL

### React Frontend (apps/nutria-web)

**Tech Stack:**
- Vite build tool with React 19
- TanStack Router (file-based routing)
- Tailwind CSS 4 for styling
- Radix UI component library (shadcn/ui style)
- React Hook Form with Zod validation
- Vitest for testing

**Key Directories:**
- `src/routes/` - File-based routes (auto-generated route tree)
- `src/components/ui/` - Reusable UI components (shadcn/ui based)
- `src/lib/` - Utility functions
- `src/hooks/` - Custom React hooks

**Path Aliases:**
- `#*` → `./src/*` (via package.json imports field)

**Development Workflow:**
```bash
# From apps/nutria-web directory:
pnpm dev                # Start Vite dev server on port 3000
pnpm build             # Build for production (runs vite build + tsc)
pnpm serve             # Preview production build
pnpm test              # Run unit tests with Vitest
```

**Routing:**
- File-based routing via TanStack Router
- Route files in `src/routes/` automatically generate route tree
- `__root.tsx` contains the root layout with TanStack devtools
- Use `Link` component from `@tanstack/react-router` for navigation

### Email Package (packages/email)

React Email templates built with React and Tailwind:
```bash
# From packages/email directory:
pnpm dev                # Start email preview server on port 3001
pnpm build             # Build email templates with tsup
```

### ESLint Configuration

Three shared configs in packages/:
- `eslint-config-base` - Base rules for all projects
- `eslint-config-node` - Node.js/backend specific rules
- `eslint-config-react` - React/frontend specific rules

ESLint 9+ flat config is used. Ensure VSCode uses per-package working directories:
```json
{
  "eslint.workingDirectories": [{ "mode": "auto" }]
}
```

### TypeScript Configuration

Shared TypeScript configs in `packages/tsconfig` with presets for different project types.

## Environment Management

**dotenvx** is used for environment variable encryption:
```bash
pnpm dotenvx:encrypt        # Encrypt .env files (runs on all projects)
pnpm dotenvx:decrypt        # Decrypt .env files (runs on all projects)

# Project-specific (from project directory):
pnpm dotenvx:get           # View decrypted env vars
pnpm dotenvx:encrypt       # Encrypt project .env.local
pnpm dotenvx:decrypt       # Decrypt project .env.local
```

**Pre-commit Hook**: Automatically encrypts `.env.production`, `.env.development`, and `.env.local` files and stages them.

## Version Management & Releases

Uses Changesets for version management:
```bash
pnpm changeset             # Create a changeset
pnpm version-bump          # Bump versions based on changesets
pnpm release              # Tag and push releases
```

## Important Notes

- **NX_LOAD_DOT_ENV_FILES=false**: Build and test commands explicitly disable NX's env loading to use dotenvx instead
- **Import Aliases**: All projects use `#*` for `./src/*` imports (configured via `imports` field in package.json)
- **PNPM Peer Dependencies**: Custom rules in root package.json allow flexible TypeScript/ESLint versions
- **Nodemon**: Used for development in Fastify app (watches TypeScript files with @swc-node/register)
- **SWC**: Fast TypeScript compilation via @swc-node for development and production
