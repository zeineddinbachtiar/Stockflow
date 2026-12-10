import dotenv from "dotenv";
import pg from "pg";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { Client } = pg;
const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
dotenv.config({ path: path.join(projectRoot, ".env") });

const requiredVariables = [
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
  "DB_MIGRATION_USER",
  "DB_MIGRATION_PASSWORD",
  "POSTGRES_ADMIN_USER",
  "POSTGRES_ADMIN_PASSWORD",
];
const missingVariables = requiredVariables.filter(
  (name) => !process.env[name]?.trim(),
);
if (missingVariables.length > 0) {
  throw new Error(
    `Missing database configuration: ${missingVariables.join(", ")}`,
  );
}

const roleNames = {
  admin: process.env.POSTGRES_ADMIN_USER,
  runtime: process.env.DB_USER,
  migration: process.env.DB_MIGRATION_USER,
};
const roleNamePattern = /^[a-z_][a-z0-9_$]{0,62}$/;
for (const [label, name] of Object.entries(roleNames)) {
  if (!roleNamePattern.test(name)) {
    throw new Error(`Invalid ${label} role name.`);
  }
}
if (
  new Set(Object.values(roleNames)).size !== Object.values(roleNames).length
) {
  throw new Error(
    "Administrator, runtime, and migration roles must be distinct.",
  );
}

const databaseName = process.env.DB_NAME;
if (!roleNamePattern.test(databaseName)) {
  throw new Error("Invalid application database name.");
}
const approvedDatabaseNames = new Set([databaseName, "stockflow_test_db"]);

const quoteIdentifier = (value) => `"${value.replaceAll('"', '""')}"`;
const quoteLiteral = (value) => `'${value.replaceAll("'", "''")}'`;
const connectionOptions = (database, user = roleNames.admin) => ({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || "5432"),
  database,
  user,
  password:
    user === roleNames.admin
      ? process.env.POSTGRES_ADMIN_PASSWORD
      : process.env.DB_MIGRATION_PASSWORD,
  connectionTimeoutMillis: 5_000,
  application_name: "stockflow-db-role-upgrade",
});

async function queryAdmin(client, sql) {
  await client.query(sql);
}

async function preflight(client) {
  const primary = await client.query(
    `SELECT datname, datallowconn, pg_get_userbyid(datdba) AS owner
     FROM pg_database
     WHERE datname = ANY($1::text[])
     ORDER BY datname`,
    [[databaseName, "stockflow_test_db"]],
  );
  const primaryDatabase = primary.rows.find(
    (row) => row.datname === databaseName,
  );
  if (!primaryDatabase || primaryDatabase.datallowconn !== true) {
    throw new Error(
      `Primary database "${databaseName}" does not exist or does not allow connections.`,
    );
  }
  for (const database of primary.rows) {
    if (database.datallowconn !== true) {
      throw new Error(
        `Database "${database.datname}" does not allow connections. No changes were made.`,
      );
    }
    if (![roleNames.runtime, roleNames.migration].includes(database.owner)) {
      throw new Error(
        `Database "${database.datname}" has unexpected owner "${database.owner}". No changes were made.`,
      );
    }
    await inspectDatabaseObjects(database.datname);
  }

  const ownedDatabases = await client.query(
    `SELECT database.datname
     FROM pg_database AS database
     JOIN pg_roles AS role ON role.oid = database.datdba
     WHERE role.rolname = $1
     ORDER BY database.datname`,
    [roleNames.runtime],
  );
  const unexpectedDatabases = ownedDatabases.rows
    .map((row) => row.datname)
    .filter((name) => !approvedDatabaseNames.has(name));
  if (unexpectedDatabases.length > 0) {
    throw new Error(
      `Runtime role owns unexpected database(s): ${unexpectedDatabases.join(", ")}. No changes were made.`,
    );
  }

  const ownedTablespaces = await client.query(
    `SELECT tablespace.spcname
     FROM pg_tablespace AS tablespace
     JOIN pg_roles AS role ON role.oid = tablespace.spcowner
     WHERE role.rolname = $1
     ORDER BY tablespace.spcname`,
    [roleNames.runtime],
  );
  if (ownedTablespaces.rowCount > 0) {
    throw new Error(
      `Runtime role owns unexpected tablespace(s): ${ownedTablespaces.rows
        .map((row) => row.spcname)
        .join(", ")}. No changes were made.`,
    );
  }

  const memberships = await client.query(
    `SELECT parent.rolname AS role_name, member.rolname AS member_name
     FROM pg_auth_members AS membership
     JOIN pg_roles AS parent ON parent.oid = membership.roleid
     JOIN pg_roles AS member ON member.oid = membership.member
     WHERE parent.rolname = ANY($1::text[])
        OR member.rolname = ANY($1::text[])
     ORDER BY parent.rolname, member.rolname`,
    [[roleNames.runtime, roleNames.migration]],
  );
  if (memberships.rowCount > 0) {
    throw new Error(
      `Dedicated role membership(s) detected: ${memberships.rows
        .map((row) => `${row.member_name} is a member of ${row.role_name}`)
        .join(", ")}. No changes were made.`,
    );
  }
}

async function inspectDatabaseObjects(database) {
  const client = new Client(connectionOptions(database));
  try {
    await client.connect();
    await inspectRuntimeOwnershipDependencies(client, database);
    const schema = await client.query(
      `SELECT nspname, pg_get_userbyid(nspowner) AS owner
       FROM pg_namespace
       WHERE nspname = 'public'`,
    );
    if (
      schema.rowCount !== 1 ||
      ![roleNames.runtime, roleNames.migration, "pg_database_owner"].includes(
        schema.rows[0].owner,
      )
    ) {
      throw new Error(
        `Database "${database}" has unexpected public schema ownership. No changes were made.`,
      );
    }

    const objects = await client.query(
      `SELECT object_name, object_type, owner
       FROM (
         SELECT c.relname AS object_name,
                CASE c.relkind
                  WHEN 'S' THEN 'sequence'
                  WHEN 'v' THEN 'view'
                  WHEN 'm' THEN 'materialized view'
                  ELSE 'table'
                END AS object_type,
                pg_get_userbyid(c.relowner) AS owner
         FROM pg_class AS c
         JOIN pg_namespace AS n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relkind IN ('r', 'p', 'S', 'v', 'm', 'f')
         UNION ALL
         SELECT p.proname, 'function', pg_get_userbyid(p.proowner)
         FROM pg_proc AS p
         JOIN pg_namespace AS n ON n.oid = p.pronamespace
         WHERE n.nspname = 'public'
       ) AS application_objects
       WHERE owner NOT IN ($1, $2)
       ORDER BY object_type, object_name`,
      [roleNames.runtime, roleNames.migration],
    );
    if (objects.rowCount > 0) {
      throw new Error(
        `Database "${database}" has application objects with unexpected owners: ${objects.rows
          .map((row) => `${row.object_type} ${row.object_name} (${row.owner})`)
          .join(", ")}. No changes were made.`,
      );
    }
  } finally {
    await client.end();
  }
}

const allowedPublicObjectTypes = new Set([
  "constraint",
  "domain",
  "foreign table",
  "function",
  "index",
  "materialized view",
  "sequence",
  "table",
  "trigger",
  "type",
  "view",
]);

async function inspectRuntimeOwnershipDependencies(client, database) {
  const identity = await client.query(
    `SELECT current_database() AS database_name,
            (SELECT oid
             FROM pg_database
             WHERE datname = current_database()) AS database_oid,
            role.oid AS runtime_role_oid
     FROM pg_roles AS role
     WHERE role.rolname = $1`,
    [roleNames.runtime],
  );

  if (identity.rowCount === 0) {
    return;
  }

  const ownership = await client.query(
    `SELECT dependency.deptype,
            dependency.dbid,
            dependency.classid::regclass::text AS class_name,
            dependency.objid,
            dependency.objsubid,
            identified.object_type,
            identified.object_schema,
            identified.object_name,
            identified.object_identity
     FROM pg_shdepend AS dependency
     CROSS JOIN LATERAL pg_identify_object(
       dependency.classid,
       dependency.objid,
       dependency.objsubid
     ) AS identified(
       object_type,
       object_schema,
       object_name,
       object_identity
     )
     WHERE dependency.deptype = 'o'
       AND dependency.refclassid = 'pg_authid'::regclass
       AND dependency.refobjid = $1
       AND (dependency.dbid = $2 OR dependency.dbid = 0)
     ORDER BY dependency.dbid, identified.object_type, identified.object_identity`,
    [identity.rows[0].runtime_role_oid, identity.rows[0].database_oid],
  );

  const unexpected = ownership.rows.filter((object) => {
    if (object.dbid === 0) {
      return !(
        object.object_type === "database" &&
        approvedDatabaseNames.has(object.object_name)
      );
    }

    if (object.object_type === "schema") {
      return object.object_name !== "public";
    }

    return (
      object.object_schema !== "public" ||
      !allowedPublicObjectTypes.has(object.object_type)
    );
  });

  if (unexpected.length > 0) {
    throw new Error(
      `Runtime-owned objects outside the approved migration scope in database "${database}": ${unexpected
        .map(
          (object) =>
            `${object.dbid === 0 ? "shared" : "database"} ${object.object_type} ${object.object_identity} [${object.class_name}:${object.objid}:${object.objsubid}]`,
        )
        .join(", ")}. No changes were made.`,
    );
  }
}

async function ensureRole(client, role, password) {
  const result = await client.query(
    "SELECT 1 FROM pg_roles WHERE rolname = $1",
    [role],
  );
  const roleSql = `${quoteIdentifier(role)} LOGIN NOINHERIT PASSWORD ${quoteLiteral(password)} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`;
  if (result.rowCount === 0) {
    await queryAdmin(client, `CREATE ROLE ${roleSql}`);
    console.log(`[DB ROLE UPGRADE] Created role ${role}.`);
  } else {
    if (role === roleNames.runtime) {
      const memberships = await client.query(
        `SELECT parent.rolname AS role_name
         FROM pg_auth_members AS membership
         JOIN pg_roles AS parent ON parent.oid = membership.roleid
         JOIN pg_roles AS member ON member.oid = membership.member
         WHERE member.rolname = $1`,
        [role],
      );
      if (memberships.rowCount > 0) {
        throw new Error(
          `Runtime role has unexpected membership(s): ${memberships.rows
            .map((row) => row.role_name)
            .join(", ")}. No changes were made.`,
        );
      }
    }
    await queryAdmin(client, `ALTER ROLE ${roleSql}`);
    console.log(`[DB ROLE UPGRADE] Updated role ${role} login attributes.`);
  }
}

async function upgradeDatabase(database, adminClient) {
  await adminClient.query(
    `ALTER DATABASE ${quoteIdentifier(database)} OWNER TO ${quoteIdentifier(roleNames.migration)};
     GRANT CONNECT ON DATABASE ${quoteIdentifier(database)} TO ${quoteIdentifier(roleNames.runtime)}`,
  );
  const client = new Client(connectionOptions(database));
  try {
    await client.connect();
    console.log(`[DB ROLE UPGRADE] Upgrading database ${database}.`);
    await client.query(
      `REASSIGN OWNED BY ${quoteIdentifier(roleNames.runtime)} TO ${quoteIdentifier(roleNames.migration)}`,
    );
    await client.query(
      `ALTER SCHEMA public OWNER TO ${quoteIdentifier(roleNames.migration)};
       REVOKE CREATE ON SCHEMA public FROM PUBLIC;
       GRANT USAGE ON SCHEMA public TO ${quoteIdentifier(roleNames.runtime)};
       REVOKE CREATE ON SCHEMA public FROM ${quoteIdentifier(roleNames.runtime)};
       REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM ${quoteIdentifier(roleNames.runtime)};
       REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC;
       REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM ${quoteIdentifier(roleNames.runtime)};
       REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
       REVOKE TRUNCATE, TRIGGER ON ALL TABLES IN SCHEMA public FROM ${quoteIdentifier(roleNames.runtime)};
       GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${quoteIdentifier(roleNames.runtime)};
       GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)}
         REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)}
         REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)} IN SCHEMA public
         REVOKE ALL PRIVILEGES ON TABLES FROM PUBLIC, ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)} IN SCHEMA public
         REVOKE ALL PRIVILEGES ON SEQUENCES FROM PUBLIC, ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)} IN SCHEMA public
         GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${quoteIdentifier(roleNames.runtime)};
       ALTER DEFAULT PRIVILEGES FOR ROLE ${quoteIdentifier(roleNames.migration)} IN SCHEMA public
         GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO ${quoteIdentifier(roleNames.runtime)};
       DO $revoke_schema_migrations$
       BEGIN
         IF to_regclass('public.schema_migrations') IS NOT NULL THEN
           EXECUTE format(
             'REVOKE ALL PRIVILEGES ON TABLE %I.schema_migrations FROM %I, PUBLIC',
             'public', ${quoteLiteral(roleNames.runtime)}
           );
         END IF;
       END
       $revoke_schema_migrations$;`,
    );
  } finally {
    await client.end();
  }
}

const adminClient = new Client(connectionOptions("postgres"));
try {
  await adminClient.connect();
  await preflight(adminClient);
  await ensureRole(
    adminClient,
    roleNames.migration,
    process.env.DB_MIGRATION_PASSWORD,
  );
  await ensureRole(adminClient, roleNames.runtime, process.env.DB_PASSWORD);
  await queryAdmin(
    adminClient,
    `REVOKE ${quoteIdentifier(roleNames.migration)} FROM ${quoteIdentifier(roleNames.runtime)}`,
  );

  const databases = await adminClient.query(
    "SELECT datname FROM pg_database WHERE datname = ANY($1::text[]) AND datallowconn",
    [[databaseName, "stockflow_test_db"]],
  );
  for (const row of databases.rows) {
    await upgradeDatabase(row.datname, adminClient);
  }
  console.log(
    "[DB ROLE UPGRADE] Completed without creating, resetting, or dropping databases.",
  );
} finally {
  await adminClient.end();
}
