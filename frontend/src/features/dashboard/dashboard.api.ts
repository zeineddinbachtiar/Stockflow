import { apiRequest } from "../../lib/api";
import type { ApiEnvelope } from "../../types/auth.types";

interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
}

interface ProductListData extends PaginationMeta {
  products: Array<{ id: string }>;
}

interface WarehouseListData extends PaginationMeta {
  warehouses: Array<{ id: string }>;
}

export interface DashboardInventoryItem {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  warehouseName: string;
  quantityOnHand: number;
  reorderLevel: number;
  isLowStock: boolean;
}

interface InventoryListData extends PaginationMeta {
  inventory: DashboardInventoryItem[];
}

export type DashboardOrderStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export interface DashboardOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  warehouseName: string;
  status: DashboardOrderStatus;
  orderedAt: string;
  itemCount: number;
  totalAmount: string;
}

interface OrderListData extends PaginationMeta {
  orders: DashboardOrder[];
}

export async function getDashboardProducts(
  accessToken: string,
): Promise<ProductListData> {
  const response = await apiRequest<ApiEnvelope<ProductListData>>(
    "/products?limit=1",
    {},
    accessToken,
  );

  return response.data;
}

export async function getDashboardWarehouses(
  accessToken: string,
): Promise<WarehouseListData> {
  const response = await apiRequest<ApiEnvelope<WarehouseListData>>(
    "/warehouses?limit=1",
    {},
    accessToken,
  );

  return response.data;
}

export async function getDashboardLowStock(
  accessToken: string,
): Promise<InventoryListData> {
  const response = await apiRequest<ApiEnvelope<InventoryListData>>(
    "/inventory?lowStock=true&limit=5",
    {},
    accessToken,
  );

  return response.data;
}

export async function getDashboardDraftOrders(
  accessToken: string,
): Promise<OrderListData> {
  const response = await apiRequest<ApiEnvelope<OrderListData>>(
    "/orders?status=DRAFT&limit=1",
    {},
    accessToken,
  );

  return response.data;
}

export async function getDashboardRecentOrders(
  accessToken: string,
): Promise<OrderListData> {
  const response = await apiRequest<ApiEnvelope<OrderListData>>(
    "/orders?limit=5",
    {},
    accessToken,
  );

  return response.data;
}
