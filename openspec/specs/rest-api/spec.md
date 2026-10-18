# REST API

## Purpose
Exposes semantic, versioned `/v1/` RESTful endpoints for lottery drawings, region metadata, split statistical analytics, number/prize lookup, and feature-gated crawler synchronization with rate limiting.

## Requirements

### Requirement: API versioning
All API endpoints SHALL be prefixed with `/v1/`. The server SHALL also serve `/docs` (Swagger UI) and `/docs/json` (OpenAPI spec) without the version prefix.

#### Scenario: Versioned endpoint access
- **WHEN** a client sends `GET /v1/drawings`
- **THEN** the system returns the drawings list

#### Scenario: Unversioned path returns 404
- **WHEN** a client sends `GET /drawings` (without `/v1/` prefix)
- **THEN** the system returns HTTP 404

### Requirement: List regions
The system SHALL expose `GET /v1/regions` returning a static list of lottery regions with their IDs and labels.

#### Scenario: Fetch all regions
- **WHEN** a client sends `GET /v1/regions`
- **THEN** the system returns `[{ "id": "MB", "name": "Miền Bắc" }, { "id": "MN", "name": "Miền Nam" }, { "id": "MT", "name": "Miền Trung" }]`

### Requirement: List provinces by region
The system SHALL expose `GET /v1/regions/{regionId}/provinces` returning all provinces that have drawing data for the given region.

#### Scenario: Fetch provinces for a valid region
- **WHEN** a client sends `GET /v1/regions/MN/provinces`
- **THEN** the system returns an array of province names that have at least one drawing in region MN

#### Scenario: Fetch provinces for unknown region
- **WHEN** a client sends `GET /v1/regions/XX/provinces`
- **THEN** the system returns an empty array `[]`

### Requirement: List drawings with pagination
The system SHALL expose `GET /v1/drawings` returning paginated lottery drawings with their prize results. The endpoint SHALL accept query parameters: `region`, `province`, `startDate`, `endDate`, `page` (default 1), `limit` (default 10).

#### Scenario: Fetch drawings with default pagination
- **WHEN** a client sends `GET /v1/drawings`
- **THEN** the system returns `{ "data": [...], "pagination": { "total": N, "page": 1, "limit": 10, "pages": M } }` with up to 10 drawings, each including their prize results

#### Scenario: Fetch drawings filtered by region and date range
- **WHEN** a client sends `GET /v1/drawings?region=MB&startDate=2024-01-01&endDate=2024-01-31`
- **THEN** the system returns only drawings from region MB within the specified date range

#### Scenario: Drawings include prizes inline
- **WHEN** a client sends `GET /v1/drawings`
- **THEN** each drawing in the response includes a `prizes` array with `{ "prizeName": "DB", "value": "12345" }` objects, fetched without N+1 queries

### Requirement: Get single drawing
The system SHALL expose `GET /v1/drawings/{id}` returning a single drawing with its prize results.

#### Scenario: Fetch existing drawing
- **WHEN** a client sends `GET /v1/drawings/42`
- **THEN** the system returns the drawing with id 42 including all its prize results

#### Scenario: Fetch non-existent drawing
- **WHEN** a client sends `GET /v1/drawings/999999`
- **THEN** the system returns HTTP 404 with `{ "error": "Drawing not found" }`

### Requirement: List prize names
The system SHALL expose `GET /v1/prizes` returning distinct prize tier names. The endpoint SHALL accept an optional `region` query parameter to filter by region.

#### Scenario: Fetch all prize names
- **WHEN** a client sends `GET /v1/prizes`
- **THEN** the system returns an array of prize name strings (e.g., `["DB", "1", "2", "3", "4", "5", "6", "7"]`)

#### Scenario: Fetch prize names for a specific region
- **WHEN** a client sends `GET /v1/prizes?region=MN`
- **THEN** the system returns prize names that exist in drawings from region MN (e.g., `["DB", "1", "2", "3", "4", "5", "6", "7", "8"]`)

### Requirement: Frequency analytics
The system SHALL expose `GET /v1/analytics/frequency` returning number frequency statistics for all 2-digit numbers (00-99). The endpoint SHALL accept query parameters: `region`, `province`, `startDate`, `endDate`, `prizeNames` (comma-separated).

#### Scenario: Fetch frequency stats
- **WHEN** a client sends `GET /v1/analytics/frequency?region=MB`
- **THEN** the system returns `{ "totalDrawings": N, "totalTails": M, "numbers": [{ "number": "00", "count": C, "percent": P, "isKep": false, "sum": 0 }, ...] }` with stats for all 100 two-digit numbers

#### Scenario: Filter by prize names
- **WHEN** a client sends `GET /v1/analytics/frequency?prizeNames=DB,1`
- **THEN** the system returns frequency stats computed only from Đặc Biệt and Giải Nhất prize tiers

### Requirement: Gap analytics
The system SHALL expose `GET /v1/analytics/gaps` returning lô gan (gap) statistics showing how many drawings have passed since each number last appeared. The endpoint SHALL accept the same filter parameters as frequency.

#### Scenario: Fetch gap stats
- **WHEN** a client sends `GET /v1/analytics/gaps?region=MB`
- **THEN** the system returns `{ "totalDrawings": N, "numbers": [{ "number": "00", "gap": G, "count": C, "lastSeen": "2024-01-15" }, ...] }` sorted by gap descending (most overdue first)

#### Scenario: Number never appeared
- **WHEN** a number has never appeared in the filtered dataset
- **THEN** its `gap` value equals `totalDrawings` and `lastSeen` is `null`

### Requirement: Digit analytics
The system SHALL expose `GET /v1/analytics/digits` returning head digit (đầu), tail digit (đuôi), and sum digit (tổng) distribution statistics. The endpoint SHALL accept the same filter parameters as frequency.

#### Scenario: Fetch digit stats
- **WHEN** a client sends `GET /v1/analytics/digits?region=MB`
- **THEN** the system returns `{ "totalTails": M, "headStats": [{ "digit": "0", "count": C, "percent": P }, ...], "tailStats": [...], "sumStats": [{ "sum": 0, "count": C, "percent": P }, ...] }` with 10 entries each for head, tail, and sum

### Requirement: Number search
The system SHALL expose `GET /v1/search/numbers/{number}` where `number` is a 2-6 digit string. The endpoint SHALL return aggregated stats, prize breakdown, geography breakdown, and the last 100 matching winning entries.

#### Scenario: Search for a 2-digit number
- **WHEN** a client sends `GET /v1/search/numbers/42`
- **THEN** the system returns `{ "stats": { "totalWins": N, "lastSeen": "..." }, "prizeBreakdown": [...], "geoBreakdown": [...], "history": [...] }`

#### Scenario: Invalid number length
- **WHEN** a client sends `GET /v1/search/numbers/1` (less than 2 digits)
- **THEN** the system returns HTTP 400 with a validation error

#### Scenario: Filter number search by region
- **WHEN** a client sends `GET /v1/search/numbers/42?region=MB`
- **THEN** the results are scoped to region MB only

### Requirement: Prize winning history search
The system SHALL expose `GET /v1/search/prizes` returning winning history filtered by prize name and number. The endpoint SHALL require `prizeName` and `number` query parameters, and accept optional `region`, `province`, `startDate`, `endDate` filters.

#### Scenario: Search winning history
- **WHEN** a client sends `GET /v1/search/prizes?prizeName=DB&number=42`
- **THEN** the system returns up to 50 entries where the last 2 digits of the prize value match "42" for prize tier "DB", sorted by date descending

#### Scenario: Missing required parameters
- **WHEN** a client sends `GET /v1/search/prizes` without `prizeName` or `number`
- **THEN** the system returns HTTP 400 with a validation error

### Requirement: Admin crawl trigger
The system SHALL expose `POST /v1/admin/crawl` to trigger lottery data crawling. The endpoint SHALL be gated by the `ALLOW_CRAWL` environment variable (must be `"true"` to enable). The request body SHALL accept `region` (required), `days` (optional, default 100), and `override` (optional boolean).

#### Scenario: Crawl when enabled
- **WHEN** `ALLOW_CRAWL=true` and a client sends `POST /v1/admin/crawl` with `{ "region": "mien-bac", "days": 30 }`
- **THEN** the system triggers the crawler for the specified region and returns the crawl result

#### Scenario: Crawl when disabled
- **WHEN** `ALLOW_CRAWL` is not `"true"` and a client sends `POST /v1/admin/crawl`
- **THEN** the system returns HTTP 403 with `{ "error": "Crawling is disabled on this instance." }`

#### Scenario: Missing region parameter
- **WHEN** a client sends `POST /v1/admin/crawl` with `{}`
- **THEN** the system returns HTTP 400 with a validation error indicating `region` is required

### Requirement: Rate limiting
The system SHALL apply rate limiting to all `/v1/` routes (100 requests per minute per IP) and stricter rate limiting to the crawl endpoint (3 requests per 10 minutes per IP).

#### Scenario: Exceed global rate limit
- **WHEN** a client sends more than 100 requests within 1 minute
- **THEN** the system returns HTTP 429 with `{ "error": "Too many requests, please try again later." }`

#### Scenario: Exceed crawl rate limit
- **WHEN** a client sends more than 3 crawl requests within 10 minutes
- **THEN** the system returns HTTP 429 with `{ "error": "Too many crawl requests. Please wait before retrying." }`

### Requirement: CORS support
The system SHALL enable CORS for all origins on all routes.

#### Scenario: Preflight request
- **WHEN** a browser sends an `OPTIONS` preflight request
- **THEN** the system returns appropriate CORS headers allowing the request

### Requirement: Request logging
The system SHALL log every incoming request with timestamp, HTTP method, and URL path.

#### Scenario: Log incoming request
- **WHEN** a client sends any request to the server
- **THEN** the system logs `[ISO-timestamp] METHOD /path` to stdout
