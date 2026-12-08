# StockFlow

**Inventory & Order Management Application**

StockFlow is a full-stack inventory and order management application. It provides a REST API and a React-based frontend for managing products, categories, warehouses, customers, inventory balances, stock movements, and sales orders.

The backend uses transactional stock operations, PostgreSQL persistence, JWT authentication, and role-based access control. The frontend provides operational interfaces for inventory management, master data, and order workflows.

## Features

- JWT authentication and role-based access control (RBAC).
- User registration and login.
- Category, product, warehouse, and customer management.
- Inventory management across multiple warehouses.
- Stock receipts, issues, and adjustments.
- Append-only stock movement history.
- Order creation, updating, confirmation, and cancellation.
- Atomic stock deduction and restoration during order workflows.
- Pagination and query validation.
- Centralized error handling.
- Request ID and structured JSON logging.
- CORS allowlist, security headers, and authentication rate limiting.
- OpenAPI 3.1 documentation with interactive Scalar UI.
- React frontend with operational pages and dialogs.
- Docker and Docker Compose support.
- Backend integration tests with PostgreSQL.
- Frontend tests using Vitest, Testing Library, and MSW.
- A Playwright full-stack E2E smoke workflow.

## Tech Stack

| Component         | Technology                      |
| ----------------- | ------------------------------- |
| Runtime           | Node.js 22+                     |
| Backend language  | TypeScript                      |
| Backend framework | Express 5                       |
| Database          | PostgreSQL 18                   |
| Database driver   | node-postgres (`pg`)            |
| Validation        | Zod                             |
| Authentication    | JWT                             |
| Password hashing  | bcryptjs                        |
| API documentation | OpenAPI 3.1 / Scalar            |
| Frontend          | React 19 / TypeScript           |
| Frontend tooling  | Vite                            |
| Data fetching     | TanStack Query                  |
| Styling           | Tailwind CSS                    |
| Backend testing   | Node.js Test Runner / Supertest |
| Frontend testing  | Vitest / Testing Library / MSW  |
| Browser testing   | Playwright                      |
| Code quality      | ESLint / Prettier               |
| Containerization  | Docker / Docker Compose         |
| CI                | GitHub Actions                  |

## Architecture Overview

StockFlow uses a layered backend architecture:

- **Routes** — define API endpoints and middleware.
- **Controllers** — handle HTTP requests and responses.
- **Services** — implement application and business logic.
- **Repositories** — handle database queries.
- **Validators** — validate request parameters and payloads.
- **Middlewares** — handle authentication, authorization, rate limiting, request logging, and errors.
- **Configuration** — manage environment variables and PostgreSQL connections.

The frontend is organized around operational pages, feature-specific API modules, shared UI components, authentication context, and React Query for server-state management.

## User Roles

StockFlow supports three application roles:

| Role              | Description                                                      |
| ----------------- | ---------------------------------------------------------------- |
| `ADMIN`           | Administrative access to master data and operational management. |
| `WAREHOUSE_STAFF` | Warehouse operations, stock management, and order fulfillment.   |
| `SALES_STAFF`     | Customer management and sales order operations.                  |

Public registration currently creates a `SALES_STAFF` account. Clients cannot assign their own role.

Authorization uses the latest role stored in the database rather than relying exclusively on the role contained in an existing JWT.

Current access-model limitations:

- Customer records are not partitioned by individual sales-user ownership. Authorized sales users can access shared customer records.
- A complete administrator-facing user-management API for role changes and account deactivation is not yet available.
- An invitation-only registration workflow is not currently implemented.

These limitations should be considered when deploying StockFlow for an organization with separate sales teams or controlled user onboarding.

## Business Rules

### Inventory

- Inventory is tracked per product and warehouse.
- Stock cannot become negative.
- Stock operations are performed transactionally.
- Concurrent stock issues are protected against overselling.
- Successful stock operations generate stock movement records.
- Inventory changes and their corresponding stock movement records are committed atomically.

### Orders

Orders support three states:

- `DRAFT`
- `CONFIRMED`
- `CANCELLED`

Business rules:

- Creating a draft order does not reserve or deduct inventory.
- Order confirmation deducts inventory atomically.
- Cancelling a confirmed order restores the deducted inventory.
- Cancelled orders cannot be updated or cancelled again.
- Sales staff can only access their own orders.
- The server determines item pricing; clients cannot submit their own trusted unit prices.
- The server stores the item price in the order when the draft is created or updated. Confirmation uses the stored order-item price rather than automatically recalculating it from the current product price.

### Stock Movement History

Stock movements are append-only audit records. Successful receipts, issues, adjustments, and order-related stock operations are recorded in the movement history.

Historical stock movement records are not intended to be edited or deleted through ordinary application operations.

### Pagination

List endpoints support offset pagination.

| Parameter | Default | Constraint  |
| --------- | ------: | ----------- |
| `limit`   |      50 | 1–100       |
| `offset`  |       0 | 0–1,000,000 |

Resource IDs use PostgreSQL BIGINT values and are serialized as strings in API responses.

## Quick Start — Docker

Docker Compose is the recommended way to run the backend API and PostgreSQL locally.

The React frontend is run separately using Vite during local development.

### Requirements

- Docker Desktop
- Docker Compose v2

### 1. Clone the repository

```bash
git clone https://github.com/zeineddinbachtiar/Stockflow.git
cd Stockflow
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

**PowerShell:**

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables:

- `POSTGRES_ADMIN_PASSWORD`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `JWT_SECRET`
- `CORS_ALLOWED_ORIGINS`
- `SEED_ADMIN_PASSWORD`
- `SEED_WAREHOUSE_PASSWORD`
- `SEED_SALES_PASSWORD`

Use strong, unique passwords. The PostgreSQL administrator password must be different from the application database password.

Generate a JWT secret locally:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Do not commit `.env` or share its contents.

### 3. Validate Docker Compose

```bash
docker compose config --quiet
```

### 4. Build and start the application

```bash
docker compose up --build -d
```

For a new PostgreSQL volume, the initialization script applies every migration in version order. Existing volumes are not changed by Docker initialization.

After adding a migration or upgrading an existing database, run the migration command explicitly:

```bash
docker compose --profile tools run --rm migrate
```

The API does not apply migrations automatically at startup.

### 5. Check container health

```bash
docker compose ps
```

The API and PostgreSQL containers should report healthy status.

### 6. Seed demo data

Configure the three `SEED_*_PASSWORD` variables in `.env`, then run:

```bash
docker compose --profile tools run --rm seed
```

Seeding creates demo users and sample master data, inventory balances, and opening stock movements. Existing inventory quantities are not overwritten in the normal development seed operation.

Demo account emails:

| Role            | Email                       |
| --------------- | --------------------------- |
| ADMIN           | `admin@stockflow.local`     |
| WAREHOUSE_STAFF | `warehouse@stockflow.local` |
| SALES_STAFF     | `sales@stockflow.local`     |

Passwords are provided through environment variables and are not stored in this documentation.

## Local Development Setup

### Requirements

- Node.js 22.13.0 or later
- PostgreSQL 18
- npm

### 1. Install backend dependencies

From the repository root:

```bash
npm ci
```

### 2. Configure backend environment variables

Create `.env` from `.env.example` and configure the local PostgreSQL connection, JWT secret, CORS origins, and seed passwords.

For local development, configure:

```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=stockflow_db
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

Configure the remaining database credentials and required secrets using `.env.example` as the reference.

### 3. Prepare or upgrade the development database

Create the application role and development database using a PostgreSQL administrator account. The application database user should not be a superuser.

Apply all pending migrations explicitly:

```bash
npm run db:migrate
```

The runner applies all migrations on an empty database, applies only version 002 when version 001 is recorded, and makes no schema changes when version 002 is already recorded.

It does not erase existing data. A populated database without migration history is refused for manual inspection rather than guessed. The API never runs migrations automatically at startup.

### 4. Seed demo data

```bash
npm run seed
```

### 5. Start the backend API

From the repository root:

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:3000
```

### 6. Install frontend dependencies

Open another terminal:

```powershell
cd frontend
npm ci
```

### 7. Configure the frontend API URL

Copy the frontend environment example:

```powershell
Copy-Item .env.example .env.local
```

The default configuration is:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Adjust the URL if the backend uses a different host or port.

The backend CORS configuration must allow the frontend origin, normally:

```env
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

### 8. Start the frontend

From the `frontend` directory:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

The backend API and frontend must both be running when using the application.

## API Documentation

StockFlow provides interactive API documentation powered by Scalar.

| Resource                      | URL                                       |
| ----------------------------- | ----------------------------------------- |
| Interactive API documentation | http://localhost:3000/api/v1/docs         |
| OpenAPI JSON                  | http://localhost:3000/api/v1/openapi.json |
| Liveness check                | http://localhost:3000/api/v1/health       |
| Readiness check               | http://localhost:3000/api/v1/ready        |

The OpenAPI specification documents available endpoints, authentication requirements, request parameters, request bodies, response schemas, and error responses.

### Authentication

StockFlow uses JWT Bearer access tokens and database-backed refresh sessions.

#### Login

Send a request to:

```http
POST /api/v1/auth/login
Content-Type: application/json
```

The response includes:

- `accessToken`
- `refreshToken`
- `tokenType`
- `expiresIn`
- `user`

Access tokens have a 15-minute lifetime.

Authorize protected requests using:

```http
Authorization: Bearer <access-token>
```

#### Refresh session

Send the existing refresh token:

```http
POST /api/v1/auth/refresh
Content-Type: application/json
```

```json
{
  "refreshToken": "<refresh-token>"
}
```

A successful refresh rotates the refresh token and returns a new authentication result.

Refresh tokens are stored as hashes in PostgreSQL rather than as plaintext values.

The current refresh-session expiration is a 30-day idle window that is extended after a successful refresh. An absolute maximum session lifetime and refresh-token reuse-family revocation are not currently implemented.

#### Logout

Revoke the current session by submitting its refresh token:

```http
POST /api/v1/auth/logout
Content-Type: application/json
```

```json
{
  "refreshToken": "<refresh-token>"
}
```

Logout is idempotent. Unknown or already-revoked refresh tokens do not reveal whether a session previously existed.

The frontend currently stores authentication data in `sessionStorage`. Because browser JavaScript can access this storage, preventing cross-site scripting vulnerabilities remains important.

## API Modules

The API is organized into the following resource groups:

| Module          | Base path                 | Description                              |
| --------------- | ------------------------- | ---------------------------------------- |
| Health          | `/api/v1/health`          | Application liveness                     |
| Readiness       | `/api/v1/ready`           | Database readiness                       |
| Authentication  | `/api/v1/auth`            | Registration, login, refresh, and logout |
| Categories      | `/api/v1/categories`      | Category management                      |
| Products        | `/api/v1/products`        | Product management                       |
| Warehouses      | `/api/v1/warehouses`      | Warehouse management                     |
| Customers       | `/api/v1/customers`       | Customer management                      |
| Inventory       | `/api/v1/inventory`       | Inventory balances and operations        |
| Stock Movements | `/api/v1/stock-movements` | Stock movement audit history             |
| Orders          | `/api/v1/orders`          | Sales order management                   |

For complete route details, request and response schemas, and interactive API testing, see the Scalar documentation.

## Testing

StockFlow has separate backend integration tests, frontend tests, and a focused browser-based E2E workflow.

A passing targeted test does not imply that every backend, frontend, and browser workflow has been tested.

### Backend Integration Tests

The backend uses the built-in Node.js Test Runner and Supertest.

Tests run against a dedicated PostgreSQL database named:

```text
stockflow_test_db
```

The test database must exist before running the test suite, with the configured application database credentials.

The `pretest` script automatically runs the test database bootstrap before executing integration tests. It verifies the database schema, applies pending migrations, and prepares test fixtures.

Run integration tests:

```bash
npm test
```

Prepare or verify the test database separately:

```bash
npm run test:db:setup
```

### Frontend Tests

The frontend uses Vitest, Testing Library, and MSW.

From the frontend directory:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

Coverage output is generated locally by Vitest. Coverage thresholds are not currently enforced as a CI acceptance gate.

### Full-stack Browser E2E Test

StockFlow includes a Playwright smoke workflow that exercises the application through a real browser, backend API, and PostgreSQL test database.

Install the Chromium browser used by Playwright:

```bash
npx playwright install chromium
```

The E2E runner requires the following environment variables in the repository-root `.env`:

- `DB_USER`
- `DB_PASSWORD`
- `JWT_SECRET`
- `SEED_ADMIN_PASSWORD`
- `SEED_WAREHOUSE_PASSWORD`
- `SEED_SALES_PASSWORD`

`DB_HOST` and `DB_PORT` can be configured for the local PostgreSQL instance. Their defaults are `localhost` and `5432`.

The `stockflow_test_db` database must already exist and the application database user must have permission to create and remove its own temporary schema.

Run the E2E workflow from the repository root:

```bash
npm run test:e2e -- --workers=1
```

The runner:

- Rejects production execution.
- Uses the dedicated `stockflow_test_db` database.
- Generates a unique schema for each run.
- Applies migrations and prepares isolated demo data.
- Starts the API and Vite frontend on ports `3301` and `5181`.
- Runs Playwright against the real browser UI and API.
- Removes only the schema created by the current run after process cleanup is confirmed.
- Preserves the historical `public` schema and its existing test fixtures.

The E2E runner includes Windows Job Object process containment and a POSIX process-group shutdown path. Browser traces are retained when a Playwright test fails and can be inspected from the `test-results` output directory.

**Current E2E coverage:** one ADMIN workflow that creates a draft order, confirms it, verifies stock deduction, cancels the order, and verifies stock restoration and corresponding stock movement records.

The current workflow does not establish a complete Sales/Warehouse role-based E2E matrix.

The E2E workflow has passed local Windows validation and is included in the GitHub Actions CI workflow. The local scenario remains a focused ADMIN flow, not a complete role-based matrix.

### TypeScript, Lint, Formatting, and Build

From the repository root:

```bash
npm run test:typecheck
npm run typecheck
npm run lint
npm run format:check
npm run build
```

From the frontend directory:

```bash
npm run lint
npm run build
```

## Available Backend npm Scripts

| Command                  | Description                                       |
| ------------------------ | ------------------------------------------------- |
| `npm run dev`            | Start backend development server with watch mode  |
| `npm run build`          | Compile backend TypeScript                        |
| `npm start`              | Start compiled production application             |
| `npm run seed`           | Seed demo data                                    |
| `npm run db:migrate`     | Apply pending database migrations explicitly      |
| `npm test`               | Bootstrap test database and run integration tests |
| `npm run test:db:setup`  | Prepare or verify isolated test database          |
| `npm run test:e2e`       | Run the Playwright full-stack E2E workflow        |
| `npm run typecheck`      | Check application TypeScript                      |
| `npm run test:typecheck` | Check test TypeScript                             |
| `npm run lint`           | Run ESLint                                        |
| `npm run lint:fix`       | Automatically fix supported ESLint issues         |
| `npm run format`         | Format project files with Prettier                |
| `npm run format:check`   | Verify Prettier formatting                        |

## Available Frontend npm Scripts

Run these commands from the `frontend` directory.

| Command                 | Description                           |
| ----------------------- | ------------------------------------- |
| `npm run dev`           | Start Vite development server         |
| `npm run build`         | Type-check and build the frontend     |
| `npm run preview`       | Preview the production frontend build |
| `npm test`              | Run frontend tests with Vitest        |
| `npm run test:watch`    | Run Vitest in watch mode              |
| `npm run test:coverage` | Run Vitest with coverage reporting    |
| `npm run lint`          | Run frontend ESLint                   |

## Security

Security controls implemented in StockFlow include:

- JWT Bearer authentication using HS256.
- Database-backed role authorization.
- Password hashing with bcryptjs.
- CORS origin allowlist.
- Helmet security headers.
- Login rate limiting: 10 requests per IP per 15 minutes.
- Registration rate limiting: 5 requests per IP per hour.
- Refresh token hashing and rotation.
- Persistent authentication sessions with revocation.
- Explicit trusted reverse-proxy hop configuration.
- Centralized error handling.
- Request IDs and structured logging.
- Restricted PostgreSQL application user.
- Non-root Docker runtime.

Current security and operational limitations include:

- Public registration is enabled and creates `SALES_STAFF` accounts.
- Customer records do not have per-sales-user ownership restrictions.
- No complete administrator-facing user-management API is available.
- Refresh tokens are rotated, but reuse detection that revokes the active session family is not implemented.
- Refresh sessions have a sliding 30-day idle expiration, without a separate absolute maximum lifetime.
- Browser authentication data is stored in JavaScript-accessible `sessionStorage`.
- The default rate limiter uses an in-memory store. A shared store such as Redis is required for consistent rate limiting across multiple application instances.

These limitations should be reviewed before using StockFlow in an organization with strict user isolation, centralized account administration, or extended session-security requirements.

Production deployments must configure HTTPS, secure secret management, correct reverse-proxy settings, actual frontend origins, and an appropriate user onboarding policy.

## Docker Operations

View application logs:

```bash
docker compose logs -f api
```

View database logs:

```bash
docker compose logs -f postgres
```

Stop the application without deleting persistent database data:

```bash
docker compose down
```

**Warning:** The following command removes the PostgreSQL Docker volume and permanently deletes the database data stored in it:

```bash
docker compose down -v
```

This is not a migration or upgrade step. Never use it to apply schema changes; use `npm run db:migrate` locally or the explicit Compose migration service.

Use `docker compose down -v` only when intentionally deleting the local development database and all data stored in its volume.

Additional Docker instructions are available in [DOCKER.md](DOCKER.md).

## Continuous Integration

StockFlow uses GitHub Actions to validate changes on pushes and pull requests targeting `main`.

The current workflow includes two quality jobs.

### Backend and Docker Job

- Dependency installation.
- PostgreSQL test service initialization.
- ESLint.
- Prettier format checks.
- Application and test TypeScript checks.
- Application build.
- Production dependency security audit using `npm audit --omit=dev`.
- Backend integration tests.
- Playwright full-stack browser E2E.
- Docker Compose configuration validation.
- Docker image build.

### Frontend Quality Job

- Frontend dependency installation.
- Frontend ESLint.
- Vitest tests with coverage reporting.
- Frontend production build.

Workflow definition:

```text
.github/workflows/ci.yml
```

The latest recorded GitHub Actions validation is StockFlow CI run #48 for
commit `17619ce36885b00d895bef27a4e6c9e5fb8865a1`:
https://github.com/zeineddinbachtiar/Stockflow/actions/runs/48112213085.
Both quality jobs succeeded, including the Playwright browser E2E step in the
backend/Docker job. The E2E coverage remains one ADMIN order-lifecycle smoke
workflow, not a complete Sales/Warehouse role-based E2E matrix.

## Project Structure

```text
Stockflow/
├── .github/
│   └── workflows/
│       └── ci.yml
├── database/
│   └── migrations/
├── docker/
│   └── postgres/
│       └── init/
├── docs/
│   ├── DECISIONS.md
│   ├── KNOWN_ISSUES.md
│   ├── PROJECT_STATUS.md
│   ├── ROADMAP.md
│   └── VALIDATION_LOG.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── features/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── test/
│   ├── package.json
│   └── vite.config.ts
├── scripts/
│   ├── migrate.mjs
│   ├── migration-runner.mjs
│   ├── process-tree.mjs
│   ├── run-e2e.mjs
│   ├── setup-test-db.mjs
│   ├── windows-job-host.ps1
│   └── windows-job-native.cs
├── src/
│   ├── config/
│   ├── controllers/
│   ├── docs/
│   │   └── openapi.json
│   ├── errors/
│   ├── middlewares/
│   ├── repositories/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
├── tests/
│   ├── e2e/
│   ├── integration/
│   └── setup/
├── .dockerignore
├── .env.example
├── compose.yaml
├── Dockerfile
├── package.json
├── playwright.config.ts
├── tsconfig.e2e.json
└── README.md
```

## Project Status

StockFlow has an established backend API, React frontend, relational database schema, authentication and authorization, inventory and order workflows, automated backend/frontend tests, Docker configuration, and GitHub Actions quality checks.

The project has also passed a local full-stack ADMIN order lifecycle E2E smoke workflow using a real browser, API, and PostgreSQL database.

The current E2E scenario is intentionally focused and does not establish complete role-based browser coverage. Playwright E2E is included in the current CI workflow, and CI run #48 passed.

Outstanding work includes SF-13 category deactivation policy, SF-14's remaining
documentation/frontend cleanup acceptance criteria, user access governance,
refresh-session hardening, and final CI/release readiness. SF-09, SF-11, and
SF-12 are committed. The focused E2E workflow remains one ADMIN flow rather
than a complete role-based matrix. Security follow-up remains open.

Project progress and evidence are tracked in:

- [Project Status](docs/PROJECT_STATUS.md)
- [Phase 7 Roadmap](docs/ROADMAP.md)
- [Known Issues](docs/KNOWN_ISSUES.md)
- [Validation Log](docs/VALIDATION_LOG.md)
- [Technical Decisions](docs/DECISIONS.md)

This repository is an actively developed full-stack engineering project, not a declaration of production readiness.

## Repository

[StockFlow on GitHub](https://github.com/zeineddinbachtiar/Stockflow)
