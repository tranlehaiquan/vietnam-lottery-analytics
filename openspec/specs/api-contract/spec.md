# API Contract

## Purpose
Provides OpenAPI 3.x machine-readable specification, Swagger UI interactive documentation, and runtime request/response validation with structured error handling.

## Requirements

### Requirement: OpenAPI specification auto-generation
The system SHALL auto-generate an OpenAPI 3.x JSON specification from Fastify route schemas at runtime. The spec SHALL be served at `GET /docs/json`.

#### Scenario: Fetch OpenAPI spec
- **WHEN** a client sends `GET /docs/json`
- **THEN** the system returns a valid OpenAPI 3.x JSON document containing all registered routes, their request parameters, and response schemas

### Requirement: Swagger UI
The system SHALL serve an interactive Swagger UI at `GET /docs` that renders the auto-generated OpenAPI specification.

#### Scenario: Access Swagger UI
- **WHEN** a user navigates to `/docs` in a browser
- **THEN** the system renders a Swagger UI page listing all API endpoints with interactive "Try it out" functionality

### Requirement: Zod request validation
The system SHALL validate all incoming request parameters (query strings, path params, request bodies) against Zod schemas. Invalid requests SHALL be rejected with HTTP 400 and a structured error response.

#### Scenario: Valid query parameters
- **WHEN** a client sends `GET /v1/drawings?region=MB&page=1&limit=10`
- **THEN** the system processes the request normally and returns the expected response

#### Scenario: Invalid query parameter type
- **WHEN** a client sends `GET /v1/drawings?page=abc`
- **THEN** the system returns HTTP 400 with a JSON body containing `{ "error": "Validation Error", "details": [...] }` describing the invalid field

#### Scenario: Unknown query parameter
- **WHEN** a client sends `GET /v1/drawings?unknown=value`
- **THEN** the system ignores the unknown parameter and processes the request normally (strip unknown keys)

### Requirement: Zod response serialization
The system SHALL serialize all outgoing responses through Zod schemas, ensuring the response shape matches the documented contract. Fields not in the schema SHALL be stripped from the response.

#### Scenario: Response matches schema
- **WHEN** a route handler returns data that conforms to the response schema
- **THEN** the system serializes the response according to the schema and returns it with `Content-Type: application/json`

### Requirement: Structured error responses
The system SHALL return all error responses in a consistent JSON format: `{ "error": string, "details"?: string }`.

#### Scenario: Internal server error
- **WHEN** a route handler throws an unhandled exception
- **THEN** the system returns HTTP 500 with `{ "error": "Internal Server Error" }` and logs the stack trace

#### Scenario: Not found
- **WHEN** a client requests a non-existent route
- **THEN** the system returns HTTP 404 with `{ "error": "Not Found" }`
