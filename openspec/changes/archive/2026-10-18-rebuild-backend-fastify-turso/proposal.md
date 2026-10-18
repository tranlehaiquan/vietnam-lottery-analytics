## Why

The current backend is built on Express 4 with raw `node:sqlite` queries and no API contract. As we plan to expose the lottery analytics API to other internal services, we need a machine-readable OpenAPI specification, runtime request/response validation, and a modern data access layer that can scale beyond a local SQLite file. The current architecture also has performance concerns: the analytics endpoint pulls all rows into JS memory for aggregation, and the results endpoint has an N+1 query problem.

## What Changes

- **BREAKING**: Replace Express 4 with Fastify 5 as the HTTP framework
- **BREAKING**: Replace all `/api/*` endpoints with versioned `/v1/*` REST endpoints following semantic resource design
- **BREAKING**: Replace raw `node:sqlite` (Node built-in) with Turso (`@libsql/client`) + Drizzle ORM for typed, portable data access
- Add auto-generated OpenAPI 3.x specification via `@fastify/swagger` + Swagger UI at `/docs`
- Add Zod-based request/response validation on every route via `fastify-type-provider-zod`
- Split the monolithic `/api/analytics` endpoint into three focused endpoints: `frequency`, `gaps`, `digits`
- Add `GET /v1/drawings/{id}` for single drawing lookup (currently missing)
- Move analytics aggregation from JS memory into SQL where possible
- Restructure backend source code into `src/` with organized `routes/`, `db/`, and `schemas/` directories
- Remove frontend app for now (will be rebuilt separately)

## Capabilities

### New Capabilities
- `api-contract`: OpenAPI 3.x auto-generated spec, Swagger UI, Zod request/response schemas on all routes
- `data-access`: Turso (libSQL) client + Drizzle ORM schema, typed queries, migration-ready data layer
- `rest-api`: Versioned `/v1/` RESTful endpoint design with semantic resource hierarchy (regions, drawings, prizes, analytics, search, admin)

### Modified Capabilities
_(No existing specs to modify — this is a greenfield OpenSpec setup)_

## Impact

- **Code**: `apps/backend/` — full rewrite of `server.ts`, `db.ts`, `analytics.ts`; new `src/` directory structure
- **APIs**: All endpoint paths change from `/api/*` to `/v1/*`; response shapes change
- **Dependencies**: Remove `express`, `cors`, `express-rate-limit`, `@types/express`, `@types/cors`. Add `fastify`, `@fastify/swagger`, `@fastify/swagger-ui`, `@fastify/cors`, `@fastify/rate-limit`, `fastify-type-provider-zod`, `zod`, `@libsql/client`, `drizzle-orm`, `drizzle-kit`
- **Frontend**: Removed from this change — will be rebuilt in a subsequent change against the new API contract
- **Database**: No schema changes to the data model. Existing `lottery.db` file works as-is with `@libsql/client` in local file mode
- **Docker**: `docker-compose.yml` needs update to remove frontend service and add Turso env vars
