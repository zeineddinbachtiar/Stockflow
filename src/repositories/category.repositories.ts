import { pool } from "../config/database";
import type {
  CategoryListQuery,
  CategoryRecord,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../types/category.types";
import type { PaginatedRecords } from "../types/common.types";
import type { PoolClient } from "pg";

/**
 * Retrieve active categories with pagination.
 */
export async function findAllActiveCategories(
  query: CategoryListQuery,
): Promise<PaginatedRecords<CategoryRecord>> {
  return findCategoriesByStatus(query, true);
}

/**
 * Retrieve inactive categories with pagination.
 */
export async function findAllInactiveCategories(
  query: CategoryListQuery,
): Promise<PaginatedRecords<CategoryRecord>> {
  return findCategoriesByStatus(query, false);
}

async function findCategoriesByStatus(
  query: CategoryListQuery,
  isActive: boolean,
): Promise<PaginatedRecords<CategoryRecord>> {
  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM categories
     WHERE is_active = $1`,
    [isActive],
  );

  const result = await pool.query<CategoryRecord>(
    `SELECT
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at
     FROM categories
     WHERE is_active = $1
     ORDER BY name ASC, id ASC
     LIMIT $2
     OFFSET $3`,
    [isActive, query.limit, query.offset],
  );

  return {
    items: result.rows,
    total: Number(countResult.rows[0]?.total ?? 0),
  };
}

/**
 * Retrieve a category by ID.
 * Returns null if the category does not exist.
 */
export async function findCategoryById(
  id: string,
): Promise<CategoryRecord | null> {
  const result = await pool.query<CategoryRecord>(
    `SELECT
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at
     FROM categories
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}
/**
 * Lock a category while evaluating its lifecycle transition.
 */
export async function lockCategoryForLifecycle(
  client: PoolClient,
  id: string,
): Promise<CategoryRecord | null> {
  const result = await client.query<CategoryRecord>(
    `SELECT
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at
     FROM categories
     WHERE id = $1
     FOR UPDATE`,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Lock an active category while a product is created,
 * moved to the category, or reactivated.
 */
export async function lockActiveCategoryForProduct(
  client: PoolClient,
  id: string,
): Promise<boolean> {
  const result = await client.query<{ id: string }>(
    `SELECT id
     FROM categories
     WHERE id = $1
       AND is_active = TRUE
     FOR SHARE`,
    [id],
  );

  return result.rowCount === 1;
}

/**
 * Count active products assigned to a category.
 */
export async function countActiveProductsByCategory(
  client: PoolClient,
  categoryId: string,
): Promise<number> {
  const result = await client.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM products
     WHERE category_id = $1
       AND is_active = TRUE`,
    [categoryId],
  );

  return Number(result.rows[0]?.total ?? 0);
}

/**
 * Retrieve a category by its exact name.
 * Includes inactive categories because category names are unique
 * across the entire table.
 */
export async function findCategoryByName(
  name: string,
): Promise<CategoryRecord | null> {
  const result = await pool.query<CategoryRecord>(
    `SELECT
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at
     FROM categories
     WHERE name = $1`,
    [name],
  );

  return result.rows[0] ?? null;
}

/**
 * Create a new category.
 */
export async function createCategory(
  input: CreateCategoryInput,
): Promise<CategoryRecord> {
  const result = await pool.query<CategoryRecord>(
    `INSERT INTO categories (name, description)
     VALUES ($1, $2)
     RETURNING
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at`,
    [input.name, input.description ?? null],
  );

  return result.rows[0];
}

/**
 * Update an existing category.
 * Returns null if the category does not exist.
 */
export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<CategoryRecord | null> {
  const values: Array<string | null> = [];
  const assignments: string[] = [];

  if (input.name !== undefined) {
    values.push(input.name);
    assignments.push(`name = $${values.length}`);
  }

  if (input.description !== undefined) {
    values.push(input.description);
    assignments.push(`description = $${values.length}`);
  }

  if (assignments.length === 0) {
    throw new Error("No category fields provided for update.");
  }

  values.push(id);

  const result = await pool.query<CategoryRecord>(
    `UPDATE categories
     SET ${assignments.join(", ")}
     WHERE id = $${values.length}
     RETURNING
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at`,
    values,
  );

  return result.rows[0] ?? null;
}

/**
 * Deactivate a category without physically deleting it.
 */
export async function deactivateCategory(
  client: PoolClient,
  id: string,
): Promise<CategoryRecord | null> {
  const result = await client.query<CategoryRecord>(
    `UPDATE categories
     SET is_active = FALSE
     WHERE id = $1
     RETURNING
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at`,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Reactivate a previously deactivated category.
 */
export async function reactivateCategory(
  id: string,
): Promise<CategoryRecord | null> {
  const result = await pool.query<CategoryRecord>(
    `UPDATE categories
     SET is_active = TRUE
     WHERE id = $1
     RETURNING
       id,
       name,
       description,
       is_active,
       created_at,
       updated_at`,
    [id],
  );

  return result.rows[0] ?? null;
}
