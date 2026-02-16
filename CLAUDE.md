# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev              # Start dev server with watch mode (port 8000)
yarn start            # Start server once
yarn test             # Run tests with Japa
yarn test:watch       # Run tests in watch mode
```

All scripts use `tsx` for execution. Path aliases are resolved natively by `tsx`.

## Architecture

Express app using **Awilix** for dependency injection, **Pino** for logging, **Zod** for env validation, and **Terminus** for graceful shutdown.

**Request flow:** HTTP request → `scopePerRequest` middleware (creates child DI scope on `req.container`) → Pino HTTP logger → route handler (resolves services from `req.container`) → response.

**Startup flow:** `index.ts` → `startServer()` → `createServer()` (Terminus wraps HTTP server) → `createApp()` (async factory) → registers middleware + routes.

### Key patterns

- **App factory:** `createApp()` in `src/app.ts` is async and returns a configured Express app. Reused by both server and tests.
- **DI container:** `src/container.ts` defines a typed `Cradle` interface and registers services. The `scopePerRequest` middleware creates a child scope per request, attached to `req.container`.
- **Environment:** `src/env.ts` validates env vars with Zod on startup (`useEnv()` singleton). Required: `APP_DIR`. Optional with defaults: `PORT`, `NODE_ENV`, `LOG_LEVEL`, `LOG_STYLE`.
- **Logging:** `src/logger.ts` exposes `useLogger()` (app logger singleton) and `createExpressLogger()` (HTTP middleware). Supports `pretty` and `raw` modes via `LOG_STYLE`.

### Path aliases

`@/*` maps to `src/*`, configured in `tsconfig.json` paths and resolved at runtime by `tsx`. Use `@/` for cross-boundary imports (e.g., tests importing src), relative imports within `src/` are fine.

## Testing

Uses **Japa** (`@japa/runner` v5) with `@japa/assert` and `@japa/api-client` plugins.

- Test files: `tests/**/*.spec.ts`
- Bootstrap: `tests/bootstrap.ts` starts the app on a random port, configures the API client, and tears down after tests
- Tests receive `{ assert, client }` from context — use `client.get()` for HTTP requests and `response.assertStatus()` / `response.assertBody()` for assertions

## TypeScript

- `"type": "module"` in `package.json` (ESM project)
- `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `strict: true`
- Custom type declarations in `src/types/` (Express request augmentation, pino-http-print)

## Git
- Do not add Co Authored with Claude Code to commit message