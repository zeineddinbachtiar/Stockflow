
#!/bin/sh
set -eu

# Validate application database configuration.
: "${POSTGRES_APP_USER:?POSTGRES_APP_USER is required}"
: "${POSTGRES_APP_PASSWORD:?POSTGRES_APP_PASSWORD is required}"
: "${POSTGRES_APP_DB:?POSTGRES_APP_DB is required}"
: "${POSTGRES_MIGRATION_USER:?POSTGRES_MIGRATION_USER is required}"
: "${POSTGRES_MIGRATION_PASSWORD:?POSTGRES_MIGRATION_PASSWORD is required}"

validate_identifier() {
  identifier=$1
  label=$2

  case "$identifier" in
    ''|[0-9]*|*[!a-z0-9_\$]*)
      echo "Invalid PostgreSQL identifier for $label: $identifier"
      exit 1
      ;;
  esac

  if [ "${#identifier}" -gt 63 ]; then
    echo "PostgreSQL identifier for $label exceeds 63 characters."
    exit 1
  fi
}

validate_identifier "$POSTGRES_USER" "administrator role"
validate_identifier "$POSTGRES_APP_USER" "runtime role"
validate_identifier "$POSTGRES_MIGRATION_USER" "migration role"
validate_identifier "$POSTGRES_APP_DB" "application database"

if [ "$POSTGRES_APP_USER" = "$POSTGRES_USER" ] || [ "$POSTGRES_MIGRATION_USER" = "$POSTGRES_USER" ] || [ "$POSTGRES_APP_USER" = "$POSTGRES_MIGRATION_USER" ]; then
  echo "Administrator, runtime, and migration roles must be distinct."
  exit 1
fi

ordered_migration_files() {
  printf '%s\n' /migrations/*.sql | LC_ALL=C sort -t/ -k3,3n
}

validate_migrations() {
  expected_version=1
  migration_count=0
  migration_files=$(ordered_migration_files)

  while IFS= read -r migration_file; do
    [ -f "$migration_file" ] || continue

    filename=${migration_file##*/}
    case "$filename" in
      *_*.sql) version=${filename%%_*} ;;
      *)
        echo "Invalid migration filename: $filename"
        exit 1
        ;;
    esac

    case "$version" in
      ''|*[!0-9]*)
        echo "Invalid migration version in filename: $filename"
        exit 1
        ;;
    esac

    description=${filename#*_}
    description=${description%.sql}
    case "$description" in
      ''|_*|*_|*__*|*[!a-z0-9_]*)
        echo "Invalid migration description in filename: $filename"
        exit 1
        ;;
    esac

    expected_filename_version=$(printf '%03d' "$expected_version")
    if [ "$version" != "$expected_filename_version" ]; then
      echo "Expected migration version $expected_filename_version, found $version."
      exit 1
    fi

    expected_version=$((expected_version + 1))
    migration_count=$((migration_count + 1))
  done <<EOF
$migration_files
EOF

  if [ "$migration_count" -eq 0 ]; then
    echo "No SQL migrations were found in /migrations."
    exit 1
  fi
}

# Validate all migrations before making changes to the fresh database.
validate_migrations

echo "[POSTGRES INIT] Creating StockFlow database roles and database..."

# Create a restricted application role and its database.
psql \
  --username="$POSTGRES_USER" \
  --dbname="$POSTGRES_DB" \
  --set=ON_ERROR_STOP=1 \
  --set=runtime_user="$POSTGRES_APP_USER" \
  --set=runtime_password="$POSTGRES_APP_PASSWORD" \
  --set=migration_user="$POSTGRES_MIGRATION_USER" \
  --set=migration_password="$POSTGRES_MIGRATION_PASSWORD" \
  --set=app_database="$POSTGRES_APP_DB" <<'SQL'
SELECT format(
  'CREATE ROLE %I WITH LOGIN NOINHERIT PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS',
  :'runtime_user',
  :'runtime_password'
) \gexec

SELECT format(
  'CREATE ROLE %I WITH LOGIN NOINHERIT PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS',
  :'migration_user',
  :'migration_password'
) \gexec

SELECT format(
  'CREATE DATABASE %I OWNER %I',
  :'app_database',
  :'migration_user'
) \gexec
SQL

psql \
  --username="$POSTGRES_USER" \
  --dbname="$POSTGRES_APP_DB" \
  --set=ON_ERROR_STOP=1 \
  --set=runtime_user="$POSTGRES_APP_USER" \
  --set=migration_user="$POSTGRES_MIGRATION_USER" \
  --set=app_database="$POSTGRES_APP_DB" <<'SQL'
ALTER SCHEMA public OWNER TO :"migration_user";
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_user";
REVOKE CREATE ON SCHEMA public FROM :"runtime_user";
GRANT CONNECT ON DATABASE :"app_database" TO :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user"
  REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user"
  REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO :"runtime_user";
SQL

echo "[POSTGRES INIT] Applying StockFlow migrations..."

migration_files=$(ordered_migration_files)
while IFS= read -r migration_file; do
  [ -f "$migration_file" ] || continue

  filename=${migration_file##*/}
  echo "[POSTGRES INIT] Applying $filename..."

  psql \
    --username="$POSTGRES_MIGRATION_USER" \
    --dbname="$POSTGRES_APP_DB" \
    --set=ON_ERROR_STOP=1 \
    --set=runtime_user="$POSTGRES_APP_USER" \
    --set=migration_user="$POSTGRES_MIGRATION_USER" \
    --set=app_database="$POSTGRES_APP_DB" \
    --single-transaction \
    --file="$migration_file" \
    --file=- <<'SQL'
ALTER SCHEMA public OWNER TO :"migration_user";
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_user";
REVOKE CREATE ON SCHEMA public FROM :"runtime_user";
GRANT CONNECT ON DATABASE :"app_database" TO :"runtime_user";
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM :"runtime_user", PUBLIC;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM :"runtime_user", PUBLIC;
REVOKE TRUNCATE, TRIGGER ON ALL TABLES IN SCHEMA public FROM :"runtime_user";
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"runtime_user";
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user"
  REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user"
  REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"runtime_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO :"runtime_user";
REVOKE ALL PRIVILEGES ON TABLE schema_migrations FROM :"runtime_user", PUBLIC;
SQL
done <<EOF
$migration_files
EOF

echo "[POSTGRES INIT] StockFlow database initialization completed."
