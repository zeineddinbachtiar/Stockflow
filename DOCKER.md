# StockFlow Docker Setup

## Requirements

- Docker Desktop
- Docker Compose v2

## Environment Setup

Configure the local `.env` file before starting Docker Compose.

Required variables:

- `POSTGRES_ADMIN_PASSWORD`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_MIGRATION_USER`
- `DB_MIGRATION_PASSWORD`
- `JWT_SECRET`
- `CORS_ALLOWED_ORIGINS`

PostgreSQL uses three distinct roles:

- The administrator role (`postgres`) initializes and administers PostgreSQL; set its password with `POSTGRES_ADMIN_PASSWORD`.
- The runtime application role uses `DB_USER` and `DB_PASSWORD`. It is a restricted, non-superuser account for application operations.
- The migration role uses `DB_MIGRATION_USER` and `DB_MIGRATION_PASSWORD`. It owns the application schema and applies schema changes; the runtime role is not the migration owner.

Use distinct strong passwords. The administrator password must differ from the runtime application password.

## Build and Start

Validate the Compose configuration:

```powershell
docker compose config --quiet
```

Build and start the application:

```powershell
docker compose up --build -d
```

Check container status:

```powershell
docker compose ps
```

View application logs:

```powershell
docker compose logs -f api
```

## Database Seeding

The database schema is initialized automatically when the PostgreSQL volume is created for the first time.

Demo users and sample data are not seeded automatically.

Configure the three `SEED_*_PASSWORD` variables in `.env`, then explicitly opt in to a one-time development seed:

```bash
docker compose --profile tools run --rm \
  -e NODE_ENV=development \
  -e ALLOW_DEMO_SEED=true seed
```

This command is for local development only. The seed service defaults to `NODE_ENV=production` and `ALLOW_DEMO_SEED=false`; never enable demo seeding in production.

## Upgrade Legacy Database Roles

Use the role upgrade command only when upgrading a legacy database that uses the old single-role arrangement:

```powershell
docker compose --profile tools run --rm upgrade-db-roles
```

Fresh PostgreSQL volumes already create separate administrator, runtime, and migration roles and do not need this command. The command performs preflight checks, then updates database-object ownership and privileges for the separated roles. It does not create, reset, or drop databases. This is a one-time legacy upgrade, not a routine migration command.

## Apply or Upgrade Database Migrations

When PostgreSQL initializes a new volume, its initialization script validates and applies all migration files in version order. The initialization script does not run again for an existing volume. Apply pending migrations to an existing database explicitly:

```powershell
docker compose --profile tools run --rm migrate
```

The equivalent local command is `npm run db:migrate`. The runner discovers and applies all pending migrations; versions already recorded as applied are skipped. Migration versions must be contiguous and start at `001`. Concurrent runners are serialized with a PostgreSQL advisory lock, and each migration runs in its own transaction. Each migration must record its version and description in `schema_migrations`; the runner verifies that record before committing. Existing application data is preserved. If application tables exist without migration history, the runner refuses to guess their version. The API does not run migrations during startup.

Do not use `docker compose down -v` to apply migrations. That command deletes
the PostgreSQL volume and its data; it is only for an intentional local
database reset.

## API Endpoints

- Liveness: http://localhost:3000/api/v1/health
- Readiness: http://localhost:3000/api/v1/ready
- Interactive documentation: http://localhost:3000/api/v1/docs
- OpenAPI JSON: http://localhost:3000/api/v1/openapi.json

## Stop the Application

Stop containers without deleting database data:

```powershell
docker compose down
```

## Reset the Database (Destructive)

WARNING: This is not a migration procedure. It removes the PostgreSQL volume
and all data stored in it.

```powershell
docker compose down -v
```

The schema will be initialized again on the next startup.

## Deployment Notes

The default Compose configuration binds the API to localhost for local development and demonstration.

Production deployment requires an appropriately configured reverse proxy, HTTPS, trusted proxy settings, production CORS origins, and secure secret management.
