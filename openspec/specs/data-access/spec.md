# Data Access

## Purpose
Provides data layer abstractions using Turso (@libsql/client) and Drizzle ORM for typed queries, SQLite persistence, and multi-environment portability.

## Requirements

### Requirement: libSQL client connection
The system SHALL connect to the database using `@libsql/client`. The connection URL SHALL be configured via the `DATABASE_URL` environment variable. When not set, it SHALL default to `file:./lottery.db`.

#### Scenario: Local file database
- **WHEN** `DATABASE_URL` is not set or is set to `file:./lottery.db`
- **THEN** the system connects to the local SQLite file at the specified path and all queries execute against that file

#### Scenario: Turso cloud database (future)
- **WHEN** `DATABASE_URL` is set to `libsql://...` and `TURSO_AUTH_TOKEN` is set
- **THEN** the system connects to the remote Turso database

### Requirement: Drizzle ORM schema definition
The system SHALL define all database tables using Drizzle ORM's `sqliteTable` function. The schema SHALL match the existing database structure: `drawings` table (id, region, province, date) and `prize_results` table (id, drawing_id, prize_name, value).

#### Scenario: Schema matches existing database
- **WHEN** the Drizzle schema is loaded against an existing `lottery.db` file
- **THEN** all existing data is accessible through Drizzle queries without any migration

### Requirement: Typed query helpers
The system SHALL provide typed query helper functions using Drizzle's query builder for all database operations: listing drawings, fetching single drawings, inserting drawings, inserting prize results, and running analytics aggregations.

#### Scenario: List drawings with filters
- **WHEN** a query helper is called with region, province, startDate, endDate, page, and limit parameters
- **THEN** it returns a typed array of drawing objects with pagination metadata, executing a single SQL query (no N+1)

#### Scenario: Insert drawing with duplicate handling
- **WHEN** a drawing is inserted with a (region, province, date) combination that already exists
- **THEN** the existing drawing's ID is returned without creating a duplicate

### Requirement: Drizzle relations
The system SHALL define Drizzle relations between `drawings` and `prize_results` tables to enable relational queries that fetch drawings with their prizes in a single operation.

#### Scenario: Fetch drawing with prizes
- **WHEN** a single drawing is queried by ID
- **THEN** the result includes the drawing metadata and all associated prize results, fetched without N+1 queries
