import { AppError } from "../errors/app-error";
import { hasPostgresErrorCode } from "../utils/postgres-errors";
import {
  createCategory,
  deactivateCategory,
  findAllActiveCategories,
  findAllInactiveCategories,
  findCategoryById,
  findCategoryByName,
  reactivateCategory,
  updateCategory,
  countActiveProductsByCategory,
lockCategoryForLifecycle,
} from "../repositories/category.repositories";

import type {
  CategoryListQuery,
  CategoryRecord,
  CreateCategoryInput,
  PublicCategory,
  UpdateCategoryInput,
} from "../types/category.types";
import { pool } from "../config/database";

/**
 * Convert database category record into public response format.
 */
function toPublicCategory(category: CategoryRecord): PublicCategory {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    isActive: category.is_active,
    createdAt: category.created_at,
    updatedAt: category.updated_at,
  };
}

/**
 * Retrieve categories by lifecycle status with pagination.
 */
export async function getAllCategories(query: CategoryListQuery): Promise<{
  categories: PublicCategory[];
  total: number;
  limit: number;
  offset: number;
}> {
  const result =
    query.status === "inactive"
      ? await findAllInactiveCategories(query)
      : await findAllActiveCategories(query);

  return {
    categories: result.items.map(toPublicCategory),
    total: result.total,
    limit: query.limit,
    offset: query.offset,
  };
}

/**
 * Retrieve an active category by ID.
 */
export async function getCategoryById(id: string): Promise<PublicCategory> {
  const category = await findCategoryById(id);

  if (!category || !category.is_active) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
  }

  return toPublicCategory(category);
}

/**
 * Create a new category.
 */
export async function createNewCategory(
  input: CreateCategoryInput,
): Promise<PublicCategory> {
  const normalizedName = input.name.trim();
  const normalizedDescription = input.description?.trim() || null;

  // Check whether the category name has already been used.
  const existingCategory = await findCategoryByName(normalizedName);

  if (existingCategory) {
    throw new AppError(
      409,
      "CATEGORY_ALREADY_EXISTS",
      "Category name is already registered.",
    );
  }

  try {
    const category = await createCategory({
      name: normalizedName,
      description: normalizedDescription,
    });

    return toPublicCategory(category);
  } catch (error: unknown) {
    // Handle a duplicate-name race condition.
    if (hasPostgresErrorCode(error, "23505")) {
      throw new AppError(
        409,
        "CATEGORY_ALREADY_EXISTS",
        "Category name is already registered.",
      );
    }

    throw error;
  }
}

/**
 * Update an existing active category.
 */
export async function updateExistingCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<PublicCategory> {
  // Ensure the category exists and is active.
  const currentCategory = await findCategoryById(id);

  if (!currentCategory || !currentCategory.is_active) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
  }

  const normalizedInput: UpdateCategoryInput = {};

  // Normalize the name if it is provided.
  if (input.name !== undefined) {
    const normalizedName = input.name.trim();

    const existingCategory = await findCategoryByName(normalizedName);

    if (existingCategory && existingCategory.id !== id) {
      throw new AppError(
        409,
        "CATEGORY_ALREADY_EXISTS",
        "Category name is already registered.",
      );
    }

    normalizedInput.name = normalizedName;
  }

  // Normalize the description if it is provided.
  if (input.description !== undefined) {
    normalizedInput.description = input.description?.trim() || null;
  }

  try {
    const updatedCategory = await updateCategory(id, normalizedInput);

    if (!updatedCategory) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    return toPublicCategory(updatedCategory);
  } catch (error: unknown) {
    // Handle duplicate-name race conditions.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(
        409,
        "CATEGORY_ALREADY_EXISTS",
        "Category name is already registered.",
      );
    }

    throw error;
  }
}

/**
 * Deactivate an active category without deleting it.
 */
/**
 * Deactivate a category only when no active products use it.
 */
export async function deactivateExistingCategory(
  id: string,
): Promise<PublicCategory> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const currentCategory = await lockCategoryForLifecycle(client, id);

    if (!currentCategory || !currentCategory.is_active) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    const activeProductCount = await countActiveProductsByCategory(client, id);

    if (activeProductCount > 0) {
      const usage =
        activeProductCount === 1
          ? "1 active product still uses it"
          : `${activeProductCount} active products still use it`;

      throw new AppError(
        409,
        "CATEGORY_HAS_ACTIVE_PRODUCTS",
        `Cannot deactivate this category because ${usage}. Move or deactivate those products first.`,
        { activeProductCount },
      );
    }

    const deactivatedCategory = await deactivateCategory(client, id);

    if (!deactivatedCategory) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    await client.query("COMMIT");

    return toPublicCategory(deactivatedCategory);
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
 * Reactivate a previously deactivated category.
 */
export async function reactivateExistingCategory(
  id: string,
): Promise<PublicCategory> {
  const currentCategory = await findCategoryById(id);

  if (!currentCategory) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
  }

  // Make reactivation idempotent.
  if (currentCategory.is_active) {
    return toPublicCategory(currentCategory);
  }

  const reactivatedCategory = await reactivateCategory(id);

  if (!reactivatedCategory) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found.");
  }

  return toPublicCategory(reactivatedCategory);
}
