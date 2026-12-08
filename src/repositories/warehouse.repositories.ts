import { pool } from "../config/database";

import type {
  WarehouseRecord,
  CreateWarehouseInput,
  UpdateWarehouseInput,
  WarehouseListQuery,
} from "../types/warehouse.types";

import type { PaginatedRecords } from "../types/common.types";
import type { PoolClient } from "pg";

/**
 * Retrieve active warehouses with pagination.
 */
export async function findAllActiveWarehouses(
  query: WarehouseListQuery,
): Promise<PaginatedRecords<WarehouseRecord>> {
  return findWarehousesByStatus(query, true);
}

/**
 * Retrieve inactive warehouses with pagination.
 */
export async function findAllInactiveWarehouses(
  query: WarehouseListQuery,
): Promise<PaginatedRecords<WarehouseRecord>> {
  return findWarehousesByStatus(query, false);
}

async function findWarehousesByStatus(
  query: WarehouseListQuery,
  isActive: boolean,
): Promise<PaginatedRecords<WarehouseRecord>> {
  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM warehouses
     WHERE is_active = $1`,
    [isActive],
  );

  const result = await pool.query<WarehouseRecord>(
    `SELECT
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at
     FROM warehouses
     WHERE is_active = $1
     ORDER BY name ASC, id ASC
     LIMIT $2 OFFSET $3`,
    [isActive, query.limit, query.offset],
  );

  return {
    items: result.rows,
    total: Number(countResult.rows[0]?.total ?? 0),
  };
}

/**
 * Retrieve a warehouse by ID.
 * Includes inactive warehouses.
 */
export async function findWarehouseById(
  id: string,
): Promise<WarehouseRecord | null> {
  const result = await pool.query<WarehouseRecord>(
    `SELECT
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at
     FROM warehouses
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Retrieve a warehouse by code.
 * Includes inactive warehouses because code is unique globally.
 */
export async function findWarehouseByCode(
  code: string,
): Promise<WarehouseRecord | null> {
  const result = await pool.query<WarehouseRecord>(
    `SELECT
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at
     FROM warehouses
     WHERE code = $1`,
    [code],
  );

  return result.rows[0] ?? null;
}

/**
 * Create a new warehouse.
 */
export async function createWarehouse(
  input: CreateWarehouseInput,
): Promise<WarehouseRecord> {
  const result = await pool.query<WarehouseRecord>(
    `INSERT INTO warehouses (
       code,
       name,
       address
     )
     VALUES ($1, $2, $3)
     RETURNING
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at`,
    [input.code, input.name, input.address ?? null],
  );

  return result.rows[0];
}

/**
 * Update an existing warehouse.
 * Returns null if the warehouse does not exist.
 */
export async function updateWarehouse(
  id: string,
  input: UpdateWarehouseInput,
): Promise<WarehouseRecord | null> {
  const values: Array<string | null> = [];
  const assignments: string[] = [];

  if (input.code !== undefined) {
    values.push(input.code);
    assignments.push(`code = $${values.length}`);
  }

  if (input.name !== undefined) {
    values.push(input.name);
    assignments.push(`name = $${values.length}`);
  }

  if (input.address !== undefined) {
    values.push(input.address);
    assignments.push(`address = $${values.length}`);
  }

  if (assignments.length === 0) {
    throw new Error("No warehouse fields provided for update.");
  }

  values.push(id);

  const result = await pool.query<WarehouseRecord>(
    `UPDATE warehouses
     SET ${assignments.join(", ")}
     WHERE id = $${values.length}
     RETURNING
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at`,
    values,
  );

  return result.rows[0] ?? null;
}

/**
 * Lock an active warehouse using a shared row lock.
 *
 * This prevents concurrent deactivation while an inventory or
 * order operation is in progress.
 */
export async function lockActiveWarehouse(
  client: PoolClient,
  warehouseId: string,
): Promise<boolean> {
  const result = await client.query<{ id: string }>(
    `SELECT id
     FROM warehouses
     WHERE id = $1
       AND is_active = TRUE
     FOR SHARE`,
    [warehouseId],
  );

  return result.rows.length > 0;
}

/** Lock a warehouse while allowing either lifecycle state. */
export async function lockWarehouseRegardlessOfStatus(
  client: PoolClient,
  warehouseId: string,
): Promise<{ is_active: boolean } | null> {
  const result = await client.query<{ is_active: boolean }>(
    `SELECT is_active
     FROM warehouses
     WHERE id = $1
     FOR SHARE`,
    [warehouseId],
  );

  return result.rows[0] ?? null;
}

export async function lockWarehouseForDeactivation(
  client: PoolClient,
  id: string,
): Promise<WarehouseRecord | null> {
  const result = await client.query<WarehouseRecord>(
    `SELECT
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at
     FROM warehouses
     WHERE id = $1
     FOR UPDATE`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function hasDraftOrdersForWarehouse(
  client: PoolClient,
  warehouseId: string,
): Promise<boolean> {
  const result = await client.query<{ has_draft_orders: boolean }>(
    `SELECT EXISTS (
       SELECT 1
       FROM orders
       WHERE warehouse_id = $1
         AND status = 'DRAFT'
     ) AS has_draft_orders`,
    [warehouseId],
  );

  return result.rows[0]?.has_draft_orders ?? false;
}

/**
 * Deactivate a warehouse without physically deleting it.
 */
export async function deactivateWarehouse(
  client: PoolClient,
  id: string,
): Promise<WarehouseRecord | null> {
  const result = await client.query<WarehouseRecord>(
    `UPDATE warehouses
     SET is_active = FALSE
     WHERE id = $1
     RETURNING
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at`,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Reactivate a previously deactivated warehouse.
 */
export async function reactivateWarehouse(
  id: string,
): Promise<WarehouseRecord | null> {
  const result = await pool.query<WarehouseRecord>(
    `UPDATE warehouses
     SET is_active = TRUE
     WHERE id = $1
     RETURNING
       id,
       code,
       name,
       address,
       is_active,
       created_at,
       updated_at`,
    [id],
  );

  return result.rows[0] ?? null;
}
