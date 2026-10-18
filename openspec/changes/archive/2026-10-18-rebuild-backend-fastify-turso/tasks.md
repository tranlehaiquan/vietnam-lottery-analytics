## 1. Dependencies & Project Setup

- [x] 1.1 Remove Express dependencies (`express`, `cors`, `express-rate-limit`, `@types/express`, `@types/cors`) from `apps/backend/package.json`
- [x] 1.2 Add Fastify dependencies (`fastify`, `@fastify/swagger`, `@fastify/swagger-ui`, `@fastify/cors`, `@fastify/rate-limit`, `fastify-type-provider-zod`, `zod`) to `apps/backend/package.json`
- [x] 1.3 Add Turso + Drizzle dependencies (`@libsql/client`, `drizzle-orm`, `drizzle-kit`) to `apps/backend/package.json`
- [x] 1.4 Create `apps/backend/src/` directory structure: `db/`, `db/queries/`, `routes/`, `schemas/`
- [x] 1.5 Update `apps/backend/tsconfig.json` to set `rootDir` to `src/` and adjust paths
- [x] 1.6 Update `apps/backend/package.json` scripts: `dev` → `tsx watch src/server.ts`, `start` → `tsx src/server.ts`

## 2. Database Layer (Turso + Drizzle)

- [x] 2.1 Create `src/db/schema.ts` — define Drizzle `drawings` and `prize_results` tables using `sqliteTable`, matching existing DB structure. Define relations between tables.
- [x] 2.2 Create `src/db/client.ts` — initialize `@libsql/client` with `DATABASE_URL` env var (default `file:./lottery.db`), create Drizzle instance, run PRAGMA statements (WAL mode, busy_timeout)
- [x] 2.3 Create `drizzle.config.ts` at `apps/backend/` root for Drizzle Kit configuration
- [x] 2.4 Create `src/db/queries/drawings.ts` — typed query helpers: list drawings with pagination (including prizes via join, no N+1), get single drawing by ID, insert drawing with duplicate check, insert prize result, clear drawing results
- [x] 2.5 Create `src/db/queries/analytics.ts` — SQL-based aggregation queries for frequency stats, gap stats, and digit stats. Push `GROUP BY` / `COUNT` into SQL instead of JS memory aggregation
- [x] 2.6 Create `src/db/queries/search.ts` — number search query (stats, prize breakdown, geo breakdown, history) and prize winning history query
- [x] 2.7 Verify Drizzle queries work against existing `lottery.db` — run a smoke test script

## 3. Zod Schemas

- [x] 3.1 Create `src/schemas/index.ts` — define shared Zod schemas: `RegionSchema`, `PaginationQuerySchema`, `DateRangeQuerySchema`, `DrawingSchema`, `PrizeResultSchema`, `PaginatedResponseSchema`, `ErrorResponseSchema`
- [x] 3.2 Define analytics-specific schemas: `FrequencyQuerySchema`, `FrequencyResponseSchema`, `GapsResponseSchema`, `DigitsResponseSchema`
- [x] 3.3 Define search-specific schemas: `NumberSearchParamsSchema`, `NumberSearchResponseSchema`, `PrizeSearchQuerySchema`
- [x] 3.4 Define admin schemas: `CrawlRequestSchema`, `CrawlResponseSchema`

## 4. Fastify Server Bootstrap

- [x] 4.1 Create `src/server.ts` — initialize Fastify instance with logger, register `@fastify/cors`, register `@fastify/swagger` + `@fastify/swagger-ui` with OpenAPI 3.x config, register `fastify-type-provider-zod`
- [x] 4.2 Register `@fastify/rate-limit` with global limit (100/min) and configure stricter limit for admin routes
- [x] 4.3 Add request logging hook (`onRequest`) logging `[timestamp] METHOD /path`
- [x] 4.4 Register all route plugins under `/v1` prefix
- [x] 4.5 Add global error handler for consistent `{ error, details }` error responses

## 5. Route Implementations

- [x] 5.1 Create `src/routes/regions.ts` — `GET /regions` (static region list) and `GET /regions/:regionId/provinces` (query distinct provinces by region)
- [x] 5.2 Create `src/routes/drawings.ts` — `GET /drawings` (paginated list with prizes inline) and `GET /drawings/:id` (single drawing with 404 handling)
- [x] 5.3 Create `src/routes/prizes.ts` — `GET /prizes` with optional `region` filter
- [x] 5.4 Create `src/routes/analytics.ts` — `GET /analytics/frequency`, `GET /analytics/gaps`, `GET /analytics/digits`, all with shared filter params (region, province, startDate, endDate, prizeNames)
- [x] 5.5 Create `src/routes/search.ts` — `GET /search/numbers/:number` (2-6 digit validation) and `GET /search/prizes` (requires prizeName + number params)
- [x] 5.6 Create `src/routes/admin.ts` — `POST /admin/crawl` with `ALLOW_CRAWL` feature gate, crawl rate limiter, and request body validation

## 6. Cleanup & Config

- [x] 6.1 Delete old top-level files: `apps/backend/server.ts`, `apps/backend/db.ts`, `apps/backend/analytics.ts`
- [x] 6.2 Update `apps/backend/Dockerfile` to use `src/server.ts` entry point
- [x] 6.3 Update `docker-compose.yml` — remove frontend service, add `DATABASE_URL` env var for backend
- [x] 6.4 Update `apps/backend/crawl.ts` to import from new `src/db/` paths

## 7. Verification

- [x] 7.1 Start dev server (`pnpm dev`) and verify Swagger UI loads at `http://localhost:5001/docs`
- [x] 7.2 Verify OpenAPI JSON spec at `http://localhost:5001/docs/json` is valid
- [x] 7.3 Test all endpoints via Swagger UI "Try it out" against existing `lottery.db` data
- [x] 7.4 Verify rate limiting works (send >100 requests, expect 429)
- [x] 7.5 Verify invalid request params return 400 with structured error
- [x] 7.6 Verify CORS headers are present on responses
