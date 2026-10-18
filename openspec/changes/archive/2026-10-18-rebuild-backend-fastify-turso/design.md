## Context

The Vietnam Lottery Analytics backend is a Node.js/TypeScript monorepo application currently using Express 4 for HTTP, raw `node:sqlite` (Node built-in) for data access, and no API contract. The backend serves ~6 endpoints for lottery drawing data, analytics computations, and a web crawler trigger.

Current pain points:
- No OpenAPI spec — other services cannot discover or validate against the API
- Express 4 is in maintenance mode; no schema-first route design
- Raw SQL strings with no type safety or query composition
- The `/api/analytics` endpoint pulls all rows into JS memory and aggregates in a loop — O(n) memory
- The `/api/results` endpoint has an N+1 problem (1 extra query per drawing for prizes)
- No request validation — malformed queries silently return wrong data or crash

The frontend (Vite React) will be removed from this change and rebuilt later against the new OpenAPI contract.

## Goals / Non-Goals

**Goals:**
- Provide a machine-readable OpenAPI 3.x specification auto-generated from route schemas
- Serve Swagger UI at `/docs` for interactive API exploration
- Validate all request inputs and response shapes at runtime via Zod schemas
- Replace raw SQL with Drizzle ORM for type-safe, composable queries
- Use Turso's `@libsql/client` in local file mode (`file:./lottery.db`) — same SQLite file, portable driver
- Design RESTful `/v1/` endpoints with semantic resource hierarchy
- Split the monolithic analytics endpoint into focused, independently cacheable endpoints
- Eliminate the N+1 query in results listing
- Restructure backend source into `src/` with clear module boundaries

**Non-Goals:**
- Turso cloud deployment (local file mode only for now — cloud is a future flag flip)
- Database schema migration or data model changes (existing tables are preserved)
- Frontend rebuild (separate change)
- Authentication or authorization (not needed yet)
- WebSocket or real-time features

## Decisions

### 1. Fastify 5 over Express 4

**Choice:** Fastify 5 with `fastify-type-provider-zod`

**Why not stay on Express:**
- Express 4 has no built-in schema validation or serialization
- Adding OpenAPI to Express requires `swagger-jsdoc` (JSDoc comments → fragile, drifts from code)
- Express middleware model is less efficient than Fastify's encapsulation + hooks

**Why Fastify:**
- First-class JSON Schema / Zod integration — define schema once, get validation + OpenAPI + TypeScript types
- `@fastify/swagger` + `@fastify/swagger-ui` auto-generate OpenAPI spec from route schemas
- 2-3x throughput improvement via schema-based serialization (avoids `JSON.stringify` on every response)
- Plugin encapsulation model fits well for grouping routes by resource

**Alternatives considered:**
- Hono + Bun: Lower migration effort but Bun's SQLite story doesn't align with Turso's libSQL client. Also less mature ecosystem for plugins like rate limiting.
- NestJS: Too heavy for this project size. Adds DI framework overhead we don't need.

### 2. Turso (libSQL) + Drizzle ORM over raw node:sqlite

**Choice:** `@libsql/client` for the database driver, `drizzle-orm` for the query builder

**Why Turso over node:sqlite:**
- `node:sqlite` is experimental (stability index 1.1 as of Node 22) and synchronous-only
- `@libsql/client` supports the same local file mode (`file:./lottery.db`) but also enables future migration to Turso cloud with zero code changes — just swap the connection URL
- Async API throughout — no blocking the event loop on large queries

**Why Drizzle over raw SQL:**
- Type-safe query composition eliminates SQL string concatenation bugs
- Schema definition in TypeScript doubles as documentation
- `drizzle-kit` provides migration tooling if schema evolves later
- Lightweight — no runtime overhead, compiles to plain SQL

**Alternatives considered:**
- Prisma: Heavier runtime, generates client code, doesn't support libSQL natively
- Kysely: Good query builder but no schema definition; would still need separate migration tool
- better-sqlite3: Synchronous, no path to cloud/remote DB

### 3. Split analytics over monolithic

**Choice:** Three focused endpoints instead of one blob

| Endpoint | Returns | Use case |
|---|---|---|
| `GET /v1/analytics/frequency` | numberStats (00-99), kepStats | "Which numbers appear most?" |
| `GET /v1/analytics/gaps` | ganStats (sorted by gap desc) | "Which numbers are overdue?" |
| `GET /v1/analytics/digits` | headStats, tailStats, sumStats | "Digit distribution patterns" |

**Why split:**
- Each endpoint is independently cacheable with different TTLs (gaps change daily, frequency is cumulative)
- External consumers request only the data they need — a mobile app showing "hot numbers" doesn't need digit distribution
- Smaller response payloads per call
- Easier to optimize individual queries (e.g., `gaps` can be a single SQL query with `MAX(date)`)

**Why all three share the same filter params:**
All three accept `?region=&province=&startDate=&endDate=` for consistency. Consumers can scope any analysis to a time window or region without learning different query interfaces.

### 4. API versioning via URL path prefix

**Choice:** `/v1/` prefix on all endpoints

**Why:** Most consumer-friendly. Visible in logs, easy to route in API gateways, no header negotiation. When v2 arrives, both can coexist.

### 5. Directory restructure

```
apps/backend/
├── src/
│   ├── server.ts              # Fastify bootstrap, plugin registration
│   ├── db/
│   │   ├── schema.ts          # Drizzle table definitions
│   │   ├── client.ts          # libSQL client + Drizzle instance
│   │   └── queries/
│   │       ├── drawings.ts    # Drawing CRUD queries
│   │       ├── analytics.ts   # Aggregation queries (SQL-based)
│   │       └── search.ts      # Number search queries
│   ├── routes/
│   │   ├── regions.ts         # GET /v1/regions, /v1/regions/:id/provinces
│   │   ├── drawings.ts        # GET /v1/drawings, /v1/drawings/:id
│   │   ├── prizes.ts          # GET /v1/prizes
│   │   ├── analytics.ts       # GET /v1/analytics/frequency|gaps|digits
│   │   ├── search.ts          # GET /v1/search/numbers/:number, /v1/search/prizes
│   │   └── admin.ts           # POST /v1/admin/crawl
│   └── schemas/
│       └── index.ts           # Zod schemas (shared request/response types)
├── drizzle.config.ts          # Drizzle Kit configuration
├── package.json
└── tsconfig.json
```

## Risks / Trade-offs

**[Risk] Drizzle ORM learning curve** → Mitigated by the fact that the existing queries are simple (SELECT, JOIN, WHERE, GROUP BY). Drizzle's API maps almost 1:1 to SQL.

**[Risk] Analytics SQL aggregation complexity** → The current JS-based analytics computes gaps by iterating drawings chronologically. Moving gap calculation fully into SQL requires window functions (`ROW_NUMBER`, `MIN` over ordered partitions). If too complex, we can keep the gap calculation in JS with Drizzle fetching only the needed columns. Start with SQL, fall back to hybrid.

**[Risk] libSQL local mode compatibility** → `@libsql/client` in local mode (`file:`) is well-tested and used by thousands of Turso users. The existing WAL mode and busy_timeout pragmas are supported. Low risk.

**[Risk] Breaking all frontend consumers** → Acceptable because frontend is being removed from this change and will be rebuilt against the new API. No external consumers exist yet.

**[Trade-off] No backward-compat shim** → We are not maintaining `/api/*` aliases. This is a clean break. Justified because there are no external consumers yet.

**[Trade-off] Local-only Turso** → We get Drizzle's benefits immediately but defer Turso cloud until needed. The migration path is a single env var change.

## Migration Plan

1. Install new dependencies alongside existing ones
2. Create `src/` directory structure with Drizzle schema, client, and route modules
3. Implement routes one by one, verifying with Swagger UI
4. Remove old `server.ts`, `db.ts`, `analytics.ts` top-level files
5. Update `package.json` scripts to point to `src/server.ts`
6. Update `docker-compose.yml` to remove frontend service
7. Update `Dockerfile` to reflect new entry point
8. Verify OpenAPI spec generation and Swagger UI

**Rollback:** Git revert. No data migration involved — the `lottery.db` file is unchanged.

## Open Questions

- Should we add response caching headers (`Cache-Control`, `ETag`) on analytics endpoints now, or defer to a future change?
- Do we want to add a health check endpoint (`GET /health`) for container orchestration?
