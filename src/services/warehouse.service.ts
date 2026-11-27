import {
  createWarehouse,
  deactivateWarehouse,
  findAllActiveWarehouses,
  findAllInactiveWarehouses,
  findWarehouseByCode,
  findWarehouseById,
  reactivateWarehouse,
  hasDraftOrdersForWarehouse,
lockWarehouseForDeactivation,
  updateWarehouse,
} from "../repositories/warehouse.repositories";
import { pool } from "../config/database";

import { AppError } from "../errors/app-error";
import { hasPostgresErrorCode } from "../utils/postgres-errors";

import type {
  WarehouseRecord,
  PublicWarehouse,
  CreateWarehouseInput,
  UpdateWarehouseInput,
  WarehouseListQuery,
} from "../types/warehouse.types";

/**
 * Convert database warehouse record into public response format.
 */
function toPublicWarehouse(warehouse: WarehouseRecord): PublicWarehouse {
  return {
    id: warehouse.id,
    code: warehouse.code,
    name: warehouse.name,
    address: warehouse.address,
    isActive: warehouse.is_active,
    createdAt: warehouse.created_at,
    updatedAt: warehouse.updated_at,
  };
}

/**
 * Retrieve warehouses by lifecycle status with pagination.
 */
export async function getAllWarehouses(query: WarehouseListQuery): Promise<{
  warehouses: PublicWarehouse[];
  total: number;
  limit: number;
  offset: number;
}> {
  const result =
    query.status === "inactive"
      ? await findAllInactiveWarehouses(query)
      : await findAllActiveWarehouses(query);

  return {
    warehouses: result.items.map(toPublicWarehouse),
    total: result.total,
    limit: query.limit,
    offset: query.offset,
  };
}

/**
 * Retrieve an active warehouse by ID.
 */
export async function getWarehouseById(id: string): Promise<PublicWarehouse> {
  const warehouse = await findWarehouseById(id);

  if (!warehouse || !warehouse.is_active) {
    throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
  }

  return toPublicWarehouse(warehouse);
}

/**
 * Create a new warehouse.
 */
export async function createNewWarehouse(
  input: CreateWarehouseInput,
): Promise<PublicWarehouse> {
  const normalizedCode = input.code.trim().toUpperCase();
  const normalizedName = input.name.trim();
  const normalizedAddress = input.address?.trim() || null;

  // Check whether the warehouse code has already been used.
  const existingWarehouse = await findWarehouseByCode(normalizedCode);

  if (existingWarehouse) {
    throw new AppError(
      409,
      "WAREHOUSE_CODE_ALREADY_EXISTS",
      "Warehouse code is already registered.",
    );
  }

  try {
    const warehouse = await createWarehouse({
      code: normalizedCode,
      name: normalizedName,
      address: normalizedAddress,
    });

    return toPublicWarehouse(warehouse);
  } catch (error: unknown) {
    // Handle duplicate-code race conditions.
    if (hasPostgresErrorCode(error, "23505")) {
      throw new AppError(
        409,
        "WAREHOUSE_CODE_ALREADY_EXISTS",
        "Warehouse code is already registered.",
      );
    }

    throw error;
  }
}

/**
 * Update an existing active warehouse.
 */
export async function updateExistingWarehouse(
  id: string,
  input: UpdateWarehouseInput,
): Promise<PublicWarehouse> {
  const currentWarehouse = await findWarehouseById(id);

  if (!currentWarehouse || !currentWarehouse.is_active) {
    throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
  }

  const normalizedInput: UpdateWarehouseInput = {};

  // Normalize code and check uniqueness.
  if (input.code !== undefined) {
    const normalizedCode = input.code.trim().toUpperCase();

    const existingWarehouse = await findWarehouseByCode(normalizedCode);

    if (existingWarehouse && existingWarehouse.id !== id) {
      throw new AppError(
        409,
        "WAREHOUSE_CODE_ALREADY_EXISTS",
        "Warehouse code is already registered.",
      );
    }

    normalizedInput.code = normalizedCode;
  }

  // Normalize name.
  if (input.name !== undefined) {
    normalizedInput.name = input.name.trim();
  }

  // Normalize address.
  if (input.address !== undefined) {
    normalizedInput.address = input.address?.trim() || null;
  }

  try {
    const updatedWarehouse = await updateWarehouse(id, normalizedInput);

    if (!updatedWarehouse) {
      throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
    }

    return toPublicWarehouse(updatedWarehouse);
  } catch (error: unknown) {
    // Handle duplicate-code race conditions.
    if (hasPostgresErrorCode(error, "23505")) {
      throw new AppError(
        409,
        "WAREHOUSE_CODE_ALREADY_EXISTS",
        "Warehouse code is already registered.",
      );
    }

    throw error;
  }
}

/**
 * Deactivate an active warehouse.
 */
export async function deactivateExistingWarehouse(
  id: string,
): Promise<PublicWarehouse> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const currentWarehouse = await lockWarehouseForDeactivation(
      client,
      id,
    );

    if (!currentWarehouse || !currentWarehouse.is_active) {
      throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
    }

    const hasDraftOrders = await hasDraftOrdersForWarehouse(client, id);

    if (hasDraftOrders) {
      throw new AppError(
        409,
        "WAREHOUSE_HAS_DRAFT_ORDERS",
        "Warehouse cannot be deactivated while draft orders reference it.",
      );
    }

    const deactivatedWarehouse = await deactivateWarehouse(client, id);

    if (!deactivatedWarehouse) {
      throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
    }

    await client.query("COMMIT");

    return toPublicWarehouse(deactivatedWarehouse);
  } catch (error: unknown) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error if rollback also fails.
    }

    throw error;
  } finally {
    client.release();
  }
}

/**
 * Reactivate a previously deactivated warehouse.
 */
export async function reactivateExistingWarehouse(
  id: string,
): Promise<PublicWarehouse> {
  const currentWarehouse = await findWarehouseById(id);

  if (!currentWarehouse) {
    throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
  }

  // Make reactivation idempotent.
  if (currentWarehouse.is_active) {
    return toPublicWarehouse(currentWarehouse);
  }

  const reactivatedWarehouse = await reactivateWarehouse(id);

  if (!reactivatedWarehouse) {
    throw new AppError(404, "WAREHOUSE_NOT_FOUND", "Warehouse not found.");
  }

  return toPublicWarehouse(reactivatedWarehouse);
}
