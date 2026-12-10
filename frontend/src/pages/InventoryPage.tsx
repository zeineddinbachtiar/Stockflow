import { useCallback, useEffect, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Package,
  Plus,
  RefreshCw,
  Settings2,
} from "lucide-react";
import { useSearchParams } from "react-router";

import { useAuth } from "../context/useAuth";
import ModalDialog from "../components/ui/ModalDialog";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import MutationFeedback from "../components/ui/MutationFeedback";
import LoadMoreOptions from "../components/ui/LoadMoreOptions";
import QueryStateMessage from "../components/ui/QueryStateMessage";
import { getCategories } from "../features/categories/category.api";
import type { Category } from "../features/categories/category.types";
import {
  adjustStock,
  getInventory,
  getInventoryById,
  issueStock,
  receiveStock,
  updateReorderLevel,
} from "../features/inventory/inventory.api";
import InventoryOperationDialog, {
  type InventoryOperation,
} from "../features/inventory/InventoryOperationDialog";
import type {
  InventoryBalance,
  InventoryOperationResult,
  InventoryQueryParams,
  ReorderLevelPayload,
  StockAdjustmentPayload,
  StockOperationPayload,
} from "../features/inventory/inventory.types";
import type { Product } from "../features/products/product.types";
import { getProducts } from "../features/products/product.api";
import { getWarehouses } from "../features/warehouses/warehouse.api";

const PAGE_SIZE = 10;
const OPTION_PAGE_SIZE = 100;

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatQuantity(value: number): string {
  return value.toLocaleString("id-ID");
}

export default function InventoryPage() {
  const { accessToken, user } = useAuth();
  const queryClient = useQueryClient();
  const canMutate = user?.role === "ADMIN" || user?.role === "WAREHOUSE_STAFF";
  const canViewInactiveCategories = user?.role === "ADMIN";
  const canViewInactiveWarehouses = user?.role === "ADMIN";
  const [searchParams, setSearchParams] = useSearchParams();

  const [offset, setOffset] = useState(0);
  const warehouseId = searchParams.get("warehouseId") ?? "";
  const [categoryId, setCategoryId] = useState("");
  const [productId, setProductId] = useState("");
  const [selectedProductFilter, setSelectedProductFilter] =
    useState<Product | null>(null);
  const [productSearchInput, setProductSearchInput] = useState("");
  const [productOptionSearch, setProductOptionSearch] = useState("");
  const [inventorySearchInput, setInventorySearchInput] = useState("");
  const [inventorySearch, setInventorySearch] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [selectedInventory, setSelectedInventory] =
    useState<InventoryBalance | null>(null);
  const [operation, setOperation] = useState<InventoryOperation | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    mode: "issue" | "adjustment";
    payload: StockOperationPayload | StockAdjustmentPayload;
  } | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const closeDetail = useCallback(() => setSelectedInventory(null), []);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setProductOptionSearch(productSearchInput.trim());
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [productSearchInput]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setInventorySearch(inventorySearchInput.trim());
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [inventorySearchInput]);

  const inventoryParams: InventoryQueryParams = {
    warehouseId: warehouseId || undefined,
    categoryId: categoryId || undefined,
    productId: productId || undefined,
    search: inventorySearch || undefined,
    lowStock: lowStock ? true : undefined,
    limit: PAGE_SIZE,
    offset,
  };

  const inventoryQuery = useQuery({
    queryKey: ["inventory", inventoryParams],
    queryFn: () => getInventory(accessToken!, inventoryParams),
    enabled: Boolean(accessToken),
  });

  const activeWarehousesQuery = useInfiniteQuery({
    queryKey: ["warehouses", "inventory-options", "active"],
    queryFn: ({ pageParam }) =>
      getWarehouses(accessToken!, OPTION_PAGE_SIZE, pageParam, "active"),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.offset + lastPage.limit < lastPage.total
        ? lastPage.offset + lastPage.limit
        : undefined,
    enabled: Boolean(accessToken),
    staleTime: 60_000,
  });

  const inactiveWarehousesQuery = useInfiniteQuery({
    queryKey: ["warehouses", "inventory-options", "inactive"],
    queryFn: ({ pageParam }) =>
      getWarehouses(accessToken!, OPTION_PAGE_SIZE, pageParam, "inactive"),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.offset + lastPage.limit < lastPage.total
        ? lastPage.offset + lastPage.limit
        : undefined,
    enabled: Boolean(accessToken && canViewInactiveWarehouses),
    staleTime: 60_000,
  });

  const productsQuery = useInfiniteQuery({
    queryKey: ["products", "inventory-options", productOptionSearch],
    queryFn: ({ pageParam }) =>
      getProducts(accessToken!, {
        limit: OPTION_PAGE_SIZE,
        offset: pageParam,
        search: productOptionSearch || undefined,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.offset + lastPage.limit < lastPage.total
        ? lastPage.offset + lastPage.limit
        : undefined,
    enabled: Boolean(accessToken),
    staleTime: 60_000,
  });

  const activeCategoriesQuery = useInfiniteQuery({
    queryKey: ["categories", "inventory-options", "active"],
    queryFn: ({ pageParam }) =>
      getCategories(accessToken!, OPTION_PAGE_SIZE, pageParam, "active"),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.offset + lastPage.limit < lastPage.total
        ? lastPage.offset + lastPage.limit
        : undefined,
    enabled: Boolean(accessToken),
    staleTime: 60_000,
  });

  const inactiveCategoriesQuery = useInfiniteQuery({
    queryKey: ["categories", "inventory-options", "inactive"],
    queryFn: ({ pageParam }) =>
      getCategories(accessToken!, OPTION_PAGE_SIZE, pageParam, "inactive"),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.offset + lastPage.limit < lastPage.total
        ? lastPage.offset + lastPage.limit
        : undefined,
    enabled: Boolean(accessToken && user?.role === "ADMIN"),
    staleTime: 60_000,
  });

  const detailQuery = useQuery({
    queryKey: ["inventory-detail", selectedInventory?.id],
    queryFn: () => getInventoryById(accessToken!, selectedInventory!.id),
    enabled: Boolean(accessToken && selectedInventory),
  });

  const mutation = useMutation<
    InventoryOperationResult | InventoryBalance,
    Error,
    StockOperationPayload | StockAdjustmentPayload | ReorderLevelPayload
  >({
    mutationFn: (
      payload:
        StockOperationPayload | StockAdjustmentPayload | ReorderLevelPayload,
    ) => {
      if (!accessToken || !operation) {
        throw new Error("Your session is unavailable. Please log in again.");
      }

      if (operation === "receipt") {
        return receiveStock(accessToken, payload as StockOperationPayload);
      }
      if (operation === "issue") {
        return issueStock(accessToken, payload as StockOperationPayload);
      }
      if (operation === "adjustment") {
        return adjustStock(accessToken, payload as StockAdjustmentPayload);
      }

      if (!selectedInventory) {
        throw new Error("Select an inventory balance first.");
      }

      return updateReorderLevel(
        accessToken,
        selectedInventory.id,
        payload as ReorderLevelPayload,
      );
    },
    onMutate: () => {
      setOperationError(null);
      setSuccessMessage(null);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory-detail"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setOperation(null);
      setSelectedInventory(null);
      setOperationError(null);
      setProductSearchInput("");
      setProductOptionSearch("");
      setSuccessMessage("Inventory updated successfully.");
    },
    onError: (error: Error) => setOperationError(error.message),
  });

  const inventory = inventoryQuery.data?.inventory ?? [];
  const warehouses =
    activeWarehousesQuery.data?.pages.flatMap((page) => page.warehouses) ?? [];
  const inactiveWarehouses =
    inactiveWarehousesQuery.data?.pages.flatMap((page) => page.warehouses) ??
    [];
  const warehouseFilterOptions = [
    ...warehouses,
    ...(canViewInactiveWarehouses ? inactiveWarehouses : []),
  ].filter(
    (warehouse, index, options) =>
      options.findIndex((option) => option.id === warehouse.id) === index,
  );
  const products =
    productsQuery.data?.pages.flatMap((page) => page.products) ?? [];
  const activeCategories =
    activeCategoriesQuery.data?.pages.flatMap((page) => page.categories) ?? [];
  const inactiveCategories =
    inactiveCategoriesQuery.data?.pages.flatMap((page) => page.categories) ??
    [];
  const categories: Category[] = [...activeCategories, ...inactiveCategories];
  const total = inventoryQuery.data?.total ?? 0;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isRequestError = inventoryQuery.isError && !inventoryQuery.data;
  const isRefreshError = inventoryQuery.isError && Boolean(inventoryQuery.data);

  function resetFilters() {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("warehouseId");
        return next;
      },
      { replace: true },
    );
    setCategoryId("");
    setProductId("");
    setSelectedProductFilter(null);
    setProductSearchInput("");
    setProductOptionSearch("");
    setInventorySearchInput("");
    setInventorySearch("");
    setLowStock(false);
    setOffset(0);
  }

  function openOperation(
    nextOperation: InventoryOperation,
    item?: InventoryBalance,
  ) {
    setOperationError(null);
    setSuccessMessage(null);
    setSelectedInventory(item ?? null);
    setOperation(nextOperation);
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-600">Operations</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Inventory
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor stock balances across your warehouses.
          </p>
        </div>

        {canMutate && (
          <button
            type="button"
            onClick={() => openOperation("receipt")}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} /> Receive Stock
          </button>
        )}
      </section>

      <MutationFeedback
        successMessage={successMessage}
        onDismissSuccess={() => setSuccessMessage(null)}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="font-semibold text-slate-900">Inventory Balances</h2>
            <p className="mt-1 text-sm text-slate-500">
              Filter stock by warehouse, product, or low-stock status.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-slate-500">
              Warehouse
              <select
                aria-label="Warehouse"
                value={warehouseId}
                onChange={(event) => {
                  setSearchParams(
                    (previous) => {
                      const next = new URLSearchParams(previous);
                      if (event.target.value) {
                        next.set("warehouseId", event.target.value);
                      } else {
                        next.delete("warehouseId");
                      }
                      return next;
                    },
                    { replace: true },
                  );
                  setOffset(0);
                }}
                disabled={
                  activeWarehousesQuery.isPending ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.isPending) ||
                  (activeWarehousesQuery.isError && warehouses.length === 0) ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.isError &&
                    inactiveWarehouses.length === 0)
                }
                className="mt-1 block min-w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-700"
              >
                <option value="">All warehouses</option>
                {warehouseFilterOptions.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.code}
                    {!warehouse.isActive
                      ? ` — ${warehouse.name} (Inactive)`
                      : ""}
                  </option>
                ))}
              </select>
              <QueryStateMessage
                resource="warehouses"
                isLoading={
                  activeWarehousesQuery.isPending ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.isPending)
                }
                isError={
                  activeWarehousesQuery.isError ||
                  (canViewInactiveWarehouses && inactiveWarehousesQuery.isError)
                }
                isEmpty={warehouseFilterOptions.length === 0}
                errorMessage={
                  (activeWarehousesQuery.error ??
                    inactiveWarehousesQuery.error) instanceof Error
                    ? (
                        activeWarehousesQuery.error ??
                        inactiveWarehousesQuery.error
                      )?.message
                    : undefined
                }
                onRetry={() => {
                  void activeWarehousesQuery.refetch();
                  if (canViewInactiveWarehouses) {
                    void inactiveWarehousesQuery.refetch();
                  }
                }}
              />
              <LoadMoreOptions
                resource="warehouses"
                hasMore={Boolean(
                  activeWarehousesQuery.hasNextPage ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.hasNextPage),
                )}
                isLoading={
                  activeWarehousesQuery.isFetchingNextPage ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.isFetchingNextPage)
                }
                error={
                  activeWarehousesQuery.isFetchNextPageError ||
                  (canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.isFetchNextPageError)
                    ? (activeWarehousesQuery.error ??
                        inactiveWarehousesQuery.error) instanceof Error
                      ? (
                          activeWarehousesQuery.error ??
                          inactiveWarehousesQuery.error
                        )?.message
                      : "An unexpected error occurred."
                    : null
                }
                onLoadMore={() => {
                  if (activeWarehousesQuery.hasNextPage) {
                    void activeWarehousesQuery.fetchNextPage();
                  }
                  if (
                    canViewInactiveWarehouses &&
                    inactiveWarehousesQuery.hasNextPage
                  ) {
                    void inactiveWarehousesQuery.fetchNextPage();
                  }
                }}
              />
            </label>
            <label className="text-xs font-semibold text-slate-500">
              Category
              <select
                aria-label="Category"
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  setOffset(0);
                }}
                disabled={
                  activeCategoriesQuery.isPending ||
                  (canViewInactiveCategories &&
                    inactiveCategoriesQuery.isPending) ||
                  (activeCategoriesQuery.isError &&
                    activeCategories.length === 0) ||
                  (inactiveCategoriesQuery.isError &&
                    inactiveCategories.length === 0)
                }
                className="mt-1 block min-w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-700"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {!category.isActive ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
              <QueryStateMessage
                resource="categories"
                isLoading={
                  activeCategoriesQuery.isPending ||
                  (canViewInactiveCategories &&
                    inactiveCategoriesQuery.isPending)
                }
                isError={
                  activeCategoriesQuery.isError ||
                  (canViewInactiveCategories && inactiveCategoriesQuery.isError)
                }
                isEmpty={categories.length === 0}
                errorMessage={
                  (activeCategoriesQuery.error ??
                    inactiveCategoriesQuery.error) instanceof Error
                    ? (
                        activeCategoriesQuery.error ??
                        inactiveCategoriesQuery.error
                      )?.message
                    : undefined
                }
                onRetry={() => {
                  void activeCategoriesQuery.refetch();
                  if (canViewInactiveCategories) {
                    void inactiveCategoriesQuery.refetch();
                  }
                }}
              />
              <LoadMoreOptions
                resource="categories"
                hasMore={Boolean(
                  activeCategoriesQuery.hasNextPage ||
                  inactiveCategoriesQuery.hasNextPage,
                )}
                isLoading={
                  activeCategoriesQuery.isFetchingNextPage ||
                  inactiveCategoriesQuery.isFetchingNextPage
                }
                error={
                  activeCategoriesQuery.isFetchNextPageError ||
                  inactiveCategoriesQuery.isFetchNextPageError
                    ? (activeCategoriesQuery.error ??
                        inactiveCategoriesQuery.error) instanceof Error
                      ? (
                          activeCategoriesQuery.error ??
                          inactiveCategoriesQuery.error
                        )?.message
                      : "An unexpected error occurred."
                    : null
                }
                onLoadMore={() => {
                  if (activeCategoriesQuery.hasNextPage) {
                    void activeCategoriesQuery.fetchNextPage();
                  }
                  if (inactiveCategoriesQuery.hasNextPage) {
                    void inactiveCategoriesQuery.fetchNextPage();
                  }
                }}
              />
            </label>
            <div className="text-xs font-semibold text-slate-500">
              <label htmlFor="inventory-product-filter">Product</label>
              <input
                type="search"
                aria-label="Search products"
                value={productSearchInput}
                onChange={(event) => setProductSearchInput(event.target.value)}
                placeholder="Search by SKU or product name"
                className="mt-1 block w-full min-w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-700"
              />
              <select
                id="inventory-product-filter"
                value={productId}
                onChange={(event) => {
                  setProductId(event.target.value);
                  setSelectedProductFilter(
                    products.find(
                      (product) => product.id === event.target.value,
                    ) ?? null,
                  );
                  setOffset(0);
                }}
                disabled={
                  productsQuery.isPending ||
                  (productsQuery.isError && products.length === 0)
                }
                className="mt-1 block min-w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-700"
              >
                <option value="">All products</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.sku}
                  </option>
                ))}
                {selectedProductFilter &&
                  selectedProductFilter.id === productId &&
                  !products.some((product) => product.id === productId) && (
                    <option value={productId}>
                      {selectedProductFilter.sku}
                    </option>
                  )}
              </select>
              <QueryStateMessage
                resource="products"
                isLoading={productsQuery.isPending}
                isError={
                  productsQuery.isError && !productsQuery.isFetchNextPageError
                }
                isEmpty={products.length === 0}
                errorMessage={
                  productsQuery.error instanceof Error
                    ? productsQuery.error.message
                    : undefined
                }
                onRetry={() => void productsQuery.refetch()}
              />
              <LoadMoreOptions
                resource="products"
                hasMore={Boolean(productsQuery.hasNextPage)}
                isLoading={productsQuery.isFetchingNextPage}
                error={
                  productsQuery.isFetchNextPageError
                    ? productsQuery.error instanceof Error
                      ? productsQuery.error.message
                      : "An unexpected error occurred."
                    : null
                }
                onLoadMore={() => void productsQuery.fetchNextPage()}
              />
            </div>
            <label className="text-xs font-semibold text-slate-500">
              Search inventory
              <input
                type="search"
                aria-label="Search inventory"
                value={inventorySearchInput}
                onChange={(event) => {
                  setInventorySearchInput(event.target.value);
                  setOffset(0);
                }}
                placeholder="Search by product name or SKU"
                className="mt-1 block min-w-52 rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-700"
              />
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={lowStock}
                onChange={(event) => {
                  setLowStock(event.target.checked);
                  setOffset(0);
                }}
              />{" "}
              Low stock
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={15} /> Reset
            </button>
          </div>
        </div>

        {isRequestError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load inventory</p>
              <p className="mt-1 text-sm">
                {inventoryQuery.error instanceof Error
                  ? inventoryQuery.error.message
                  : "An unexpected error occurred."}
              </p>
              <button
                type="button"
                onClick={() => void inventoryQuery.refetch()}
                className="mt-2 text-sm font-semibold underline"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {isRefreshError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
          >
            <AlertCircle size={19} className="mt-0.5 text-amber-600" />

            <div className="flex-1">
              <p className="font-semibold text-amber-800">
                Unable to refresh inventory
              </p>

              <p className="mt-1 text-sm text-amber-700">
                {inventoryQuery.error instanceof Error
                  ? inventoryQuery.error.message
                  : "An unexpected error occurred."}
              </p>

              <p className="mt-1 text-xs text-amber-700">
                Showing the last successfully loaded results.
              </p>

              <button
                type="button"
                onClick={() => void inventoryQuery.refetch()}
                className="mt-2 text-sm font-semibold text-amber-700 underline"
              >
                Retry
              </button>
            </div>
          </div>
        )}
        {!isRequestError && (
          <>
            <div className="relative mt-6 max-w-full overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
              <table className="responsive-data-table w-full min-w-[950px] text-left text-sm">
                <caption className="sr-only">Inventory balances</caption>
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-3 py-3 font-semibold">Warehouse</th>
                    <th className="px-3 py-3 font-semibold">Product</th>
                    <th className="px-3 py-3 font-semibold">On hand</th>
                    <th className="px-3 py-3 font-semibold">Reorder level</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="sticky right-0 z-10 bg-white px-3 py-3 text-right font-semibold shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.35)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryQuery.isPending &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index}>
                        <td colSpan={6} className="px-3 py-3">
                          <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                        </td>
                      </tr>
                    ))}
                  {!inventoryQuery.isPending &&
                    inventory.map((item) => (
                      <tr
                        key={item.id}
                        className="group border-b border-slate-50 hover:bg-slate-50/70"
                      >
                        <td data-label="Warehouse" className="px-3 py-4">
                          <p className="font-semibold text-slate-800">
                            {item.warehouseName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.warehouseCode}
                          </p>
                          {!item.warehouseIsActive && (
                            <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td data-label="Product" className="px-3 py-4">
                          <p className="font-semibold text-slate-800">
                            {item.productName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.productSku}
                          </p>
                          {!item.productIsActive && (
                            <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td
                          data-label="On hand"
                          className="px-3 py-4 font-semibold text-slate-800"
                        >
                          {formatQuantity(item.quantityOnHand)}
                        </td>
                        <td
                          data-label="Reorder level"
                          className="px-3 py-4 text-slate-600"
                        >
                          {formatQuantity(item.reorderLevel)}
                        </td>
                        <td data-label="Status" className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.isLowStock ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}
                          >
                            {item.isLowStock ? "Low stock" : "Healthy"}
                          </span>
                        </td>
                        <td
                          data-label="Actions"
                          className="sticky right-0 z-10 bg-white px-3 py-4 shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.35)] group-hover:bg-slate-50/70"
                        >
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedInventory(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              <Eye size={14} /> View
                            </button>
                            {canMutate && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openOperation("issue", item)}
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                  Issue
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openOperation("adjustment", item)
                                  }
                                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                  Adjust
                                </button>
                                {item.productIsActive && (
                                  <button
                                    type="button"
                                    aria-label={`Update reorder level for ${item.productName}`}
                                    onClick={() =>
                                      openOperation("reorder", item)
                                    }
                                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                                  >
                                    <Settings2 size={15} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  {!inventoryQuery.isPending && inventory.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-16">
                        <div className="flex flex-col items-center text-center">
                          <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                            <Package size={28} />
                          </div>
                          <p className="mt-4 font-semibold text-slate-800">
                            No inventory records found
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Try changing the filters or receive stock into a
                            warehouse.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {!inventoryQuery.isPending && total > 0 && (
              <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <p className="text-sm text-slate-500">
                  Showing{" "}
                  <span className="font-semibold text-slate-700">
                    {offset + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-slate-700">
                    {offset + inventory.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-slate-700">{total}</span>{" "}
                  balances
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={offset === 0}
                    onClick={() =>
                      setOffset((current) => Math.max(0, current - PAGE_SIZE))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span className="px-2 text-sm text-slate-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={offset + PAGE_SIZE >= total}
                    onClick={() => setOffset((current) => current + PAGE_SIZE)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {selectedInventory && !operation && (
        <ModalDialog
          title="Inventory Detail"
          description={`${selectedInventory.productName} at ${selectedInventory.warehouseName}`}
          onClose={closeDetail}
          closeLabel="Close detail"
          maxWidth="max-w-lg"
        >
          {detailQuery.isPending && (
            <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
          )}

          {detailQuery.isError && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              <p>Unable to load inventory detail.</p>
              <button
                type="button"
                onClick={() => void detailQuery.refetch()}
                className="mt-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {detailQuery.data && (
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500">Warehouse</dt>
                <dd className="font-semibold text-slate-800">
                  {detailQuery.data.warehouseCode} —{" "}
                  {detailQuery.data.warehouseName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Product</dt>
                <dd className="font-semibold text-slate-800">
                  {detailQuery.data.productSku}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Quantity on hand</dt>
                <dd className="font-semibold text-slate-800">
                  {formatQuantity(detailQuery.data.quantityOnHand)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Reorder level</dt>
                <dd className="font-semibold text-slate-800">
                  {formatQuantity(detailQuery.data.reorderLevel)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Last updated</dt>
                <dd className="font-semibold text-slate-800">
                  {formatDate(detailQuery.data.updatedAt)}
                </dd>
              </div>
            </dl>
          )}
        </ModalDialog>
      )}
      {operation && (
        <InventoryOperationDialog
          mode={operation}
          inventory={selectedInventory ?? undefined}
          warehouses={warehouses}
          products={products}
          warehousesLoading={activeWarehousesQuery.isPending}
          productsLoading={productsQuery.isPending}
          warehousesError={
            activeWarehousesQuery.isError &&
            !activeWarehousesQuery.isFetchNextPageError
              ? activeWarehousesQuery.error instanceof Error
                ? activeWarehousesQuery.error.message
                : "An unexpected warehouse error occurred."
              : null
          }
          productsError={
            productsQuery.isError && !productsQuery.isFetchNextPageError
              ? productsQuery.error instanceof Error
                ? productsQuery.error.message
                : "An unexpected product error occurred."
              : null
          }
          onRetryWarehouses={() => void activeWarehousesQuery.refetch()}
          onRetryProducts={() => void productsQuery.refetch()}
          hasMoreWarehouses={Boolean(activeWarehousesQuery.hasNextPage)}
          loadingMoreWarehouses={activeWarehousesQuery.isFetchingNextPage}
          warehousesPageError={
            activeWarehousesQuery.isFetchNextPageError
              ? activeWarehousesQuery.error instanceof Error
                ? activeWarehousesQuery.error.message
                : "An unexpected error occurred."
              : null
          }
          onLoadMoreWarehouses={() =>
            void activeWarehousesQuery.fetchNextPage()
          }
          hasMoreProducts={Boolean(productsQuery.hasNextPage)}
          loadingMoreProducts={productsQuery.isFetchingNextPage}
          productsPageError={
            productsQuery.isFetchNextPageError
              ? productsQuery.error instanceof Error
                ? productsQuery.error.message
                : "An unexpected error occurred."
              : null
          }
          onLoadMoreProducts={() => void productsQuery.fetchNextPage()}
          productSearch={productSearchInput}
          onProductSearchChange={setProductSearchInput}
          isSubmitting={mutation.isPending}
          submitError={operationError}
          onClose={() => {
            if (!mutation.isPending) {
              setOperation(null);
              setSelectedInventory(null);
              setOperationError(null);
              setProductSearchInput("");
              setProductOptionSearch("");
            }
          }}
          onSubmit={(payload) => {
            if (operation === "issue" || operation === "adjustment") {
              setPendingConfirmation({
                mode: operation,
                payload: payload as
                  StockOperationPayload | StockAdjustmentPayload,
              });
              return;
            }

            mutation.mutate(payload);
          }}
        />
      )}

      {pendingConfirmation && (
        <ConfirmDialog
          title={
            pendingConfirmation.mode === "issue"
              ? "Issue stock?"
              : "Apply stock adjustment?"
          }
          description={
            pendingConfirmation.mode === "issue"
              ? "This will reduce the selected inventory balance and create an ISSUE movement."
              : "This will change the selected inventory balance and create an ADJUSTMENT movement."
          }
          confirmLabel={
            pendingConfirmation.mode === "issue"
              ? "Issue stock"
              : "Apply adjustment"
          }
          tone="danger"
          isConfirming={mutation.isPending}
          onCancel={() => setPendingConfirmation(null)}
          onConfirm={() => {
            const { payload } = pendingConfirmation;
            setPendingConfirmation(null);
            mutation.mutate(payload);
          }}
        />
      )}
    </div>
  );
}
