import { pool } from "../config/database";
import type { PoolClient } from "pg";

import type {
  ProductRecord,
  CreateProductInput,
  UpdateProductInput,
  ProductListQuery,
} from "../types/product.types";
import type { PaginatedRecords } from "../types/common.types";

/**
 * Retrieve active products with pagination and optional search.
 */

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, "!$&");
}

export async function findAllActiveProducts(
  query: ProductListQuery,
): Promise<PaginatedRecords<ProductRecord>> {
  return findProductsByStatus(query, true);
}

export async function findAllInactiveProducts(
  query: ProductListQuery,
): Promise<PaginatedRecords<ProductRecord>> {
  return findProductsByStatus(query, false);
}

async function findProductsByStatus(
  query: ProductListQuery,
  isActive: boolean,
): Promise<PaginatedRecords<ProductRecord>> {
  const search = query.search
  ? escapeLikePattern(query.search)
  : null;
  const categoryId = query.categoryId ?? null;

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM products
     WHERE is_active = $1
       AND ($2::bigint IS NULL OR category_id = $2::bigint)
      AND (
  $3::text IS NULL
  OR name ILIKE '%' || $3 || '%' ESCAPE '!'
  OR sku ILIKE '%' || $3 || '%' ESCAPE '!'
)`,
    [isActive, categoryId, search],
  );

  const result = await pool.query<ProductRecord>(
    `SELECT
     p.id,
     p.category_id,
     c.name AS category_name,
     p.sku,
     p.name,
     p.description,
     p.unit_price,
     p.is_active,
     p.created_at,
     p.updated_at
   FROM products p
   INNER JOIN categories c ON c.id = p.category_id
   WHERE p.is_active = $1
     AND ($2::bigint IS NULL OR p.category_id = $2::bigint)
     AND (
       $3::text IS NULL
       OR p.name ILIKE '%' || $3 || '%' ESCAPE '!'
       OR p.sku ILIKE '%' || $3 || '%' ESCAPE '!'
     )
   ORDER BY p.name ASC, p.id ASC
   LIMIT $4 OFFSET $5`,
    [isActive, categoryId, search, query.limit, query.offset],
  );

  return {
    items: result.rows,
    total: Number(countResult.rows[0]?.total ?? 0),
  };
}

/**
 * Retrieve a product by ID.
 * Returns null if the product does not exist.
 */
export async function findProductById(
  id: string,
): Promise<ProductRecord | null> {
  const result = await pool.query<ProductRecord>(
    `SELECT
     p.id,
     p.category_id,
     c.name AS category_name,
     p.sku,
     p.name,
     p.description,
     p.unit_price,
     p.is_active,
     p.created_at,
     p.updated_at
   FROM products p
   INNER JOIN categories c ON c.id = p.category_id
   WHERE p.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Retrieve a product by SKU.
 * Includes inactive products because SKU is unique
 * across the entire products table.
 */
export async function findProductBySku(
  sku: string,
  client?: PoolClient,
): Promise<ProductRecord | null> {
  const executor = client ?? pool;

  const result = await executor.query<ProductRecord>(
    `SELECT
       id,
       category_id,
       sku,
       name,
       description,
       unit_price,
       is_active,
       created_at,
       updated_at
     FROM products
     WHERE sku = $1`,
    [sku],
  );

  return result.rows[0] ?? null;
}

/**
 * Create a new product.
 */
export async function createProduct(
  client: PoolClient,
  input: CreateProductInput,
): Promise<ProductRecord> {
  const result = await client.query<ProductRecord>(
    `INSERT INTO products (
       category_id,
       sku,
       name,
       description,
       unit_price
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING
       id,
       category_id,
       sku,
       name,
       description,
       unit_price,
       is_active,
       created_at,
       updated_at`,
    [
      input.categoryId,
      input.sku,
      input.name,
      input.description ?? null,
      input.unitPrice,
    ],
  );

  return result.rows[0];
}

/**
 * Update an existing product.
 * Returns null if the product does not exist.
 */
export async function updateProduct(
  client: PoolClient,
  id: string,
  input: UpdateProductInput,
): Promise<ProductRecord | null> {
  const values: Array<string | null> = [];
  const assignments: string[] = [];

  if (input.categoryId !== undefined) {
    values.push(input.categoryId);
    assignments.push(`category_id = $${values.length}`);
  }

  if (input.sku !== undefined) {
    values.push(input.sku);
    assignments.push(`sku = $${values.length}`);
  }

  if (input.name !== undefined) {
    values.push(input.name);
    assignments.push(`name = $${values.length}`);
  }

  if (input.description !== undefined) {
    values.push(input.description);
    assignments.push(`description = $${values.length}`);
  }

  if (input.unitPrice !== undefined) {
    values.push(input.unitPrice);
    assignments.push(`unit_price = $${values.length}`);
  }

  if (assignments.length === 0) {
    throw new Error("No product fields provided for update.");
  }

  values.push(id);

  const result = await client.query<ProductRecord>(
    `UPDATE products
     SET ${assignments.join(", ")}
     WHERE id = $${values.length}
     RETURNING
       id,
       category_id,
       sku,
       name,
       description,
       unit_price,
       is_active,
       created_at,
       updated_at`,
    values,
  );

  return result.rows[0] ?? null;
}

/**
 * Deactivate a product without physically deleting it.
 */
export async function lockProductForLifecycle(
  client: PoolClient,
  id: string,
): Promise<ProductRecord | null> {
  const result = await client.query<ProductRecord>(
    `SELECT
       id,
       category_id,
       sku,
       name,
       description,
       unit_price,
       is_active,
       created_at,
       updated_at
     FROM products
     WHERE id = $1
     FOR UPDATE`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function setProductActiveState(
  client: PoolClient,
  id: string,
  isActive: boolean,
): Promise<ProductRecord | null> {
  const result = await client.query<ProductRecord>(
    `UPDATE products
     SET
       is_active = $2,
       updated_at = NOW()
     WHERE id = $1
     RETURNING
       id,
       category_id,
       sku,
       name,
       description,
       unit_price,
       is_active,
       created_at,
       updated_at`,
    [id, isActive],
  );

  return result.rows[0] ?? null;
}
