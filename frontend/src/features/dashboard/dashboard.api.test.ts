import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { server } from "../../test/mocks/server";
import {
  getDashboardDraftOrders,
  getDashboardLowStock,
  getDashboardProducts,
  getDashboardRecentOrders,
  getDashboardWarehouses,
  type DashboardInventoryItem,
  type DashboardOrder,
} from "./dashboard.api";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

const API_PATH = new URL(API_URL).pathname.replace(/\/+$/, "");

const TOKEN = "dashboard-test-access-token";

const inventoryItem: DashboardInventoryItem = {
  id: "inventory-001",
  productId: "product-001",
  productSku: "WM-001",
  productName: "Wireless Mouse",
  warehouseName: "Surabaya Distribution Center",
  quantityOnHand: 5,
  reorderLevel: 10,
  isLowStock: true,
};

const draftOrder: DashboardOrder = {
  id: "order-001",
  orderNumber: "SO-2026-0001",
  customerName: "Acme Corporation",
  warehouseName: "Surabaya Distribution Center",
  status: "DRAFT",
  orderedAt: "2026-01-15T00:00:00.000Z",
  itemCount: 2,
  totalAmount: "1250000.00",
};

const recentOrder: DashboardOrder = {
  ...draftOrder,
  status: "CONFIRMED",
};

const success = <T,>(data: T) => ({
  status: "success" as const,
  data,
});

function expectAuthorizedRequest(
  request: Request,
  expectedPath: string,
): void {
  const url = new URL(request.url);

  expect(`${url.pathname}${url.search}`).toBe(
    `${API_PATH}${expectedPath}`,
  );

  expect(request.headers.get("Authorization")).toBe(`Bearer ${TOKEN}`);
}

describe("Dashboard API", () => {
  it("fetches dashboard products with limit one", async () => {
    server.use(
      http.get(`${API_URL}/products`, ({ request }) => {
        expectAuthorizedRequest(request, "/products?limit=1");

        return HttpResponse.json(
          success({
            products: [{ id: "product-001" }],
            total: 42,
            limit: 1,
            offset: 0,
          }),
        );
      }),
    );

    const result = await getDashboardProducts(TOKEN);

    expect(result).toEqual({
      products: [{ id: "product-001" }],
      total: 42,
      limit: 1,
      offset: 0,
    });
  });

  it("fetches dashboard warehouses with limit one", async () => {
    server.use(
      http.get(`${API_URL}/warehouses`, ({ request }) => {
        expectAuthorizedRequest(request, "/warehouses?limit=1");

        return HttpResponse.json(
          success({
            warehouses: [{ id: "warehouse-001" }],
            total: 3,
            limit: 1,
            offset: 0,
          }),
        );
      }),
    );

    const result = await getDashboardWarehouses(TOKEN);

    expect(result).toEqual({
      warehouses: [{ id: "warehouse-001" }],
      total: 3,
      limit: 1,
      offset: 0,
    });
  });

  it("fetches low-stock inventory with the expected filters", async () => {
    server.use(
      http.get(`${API_URL}/inventory`, ({ request }) => {
        expectAuthorizedRequest(
          request,
          "/inventory?lowStock=true&limit=5",
        );

        return HttpResponse.json(
          success({
            inventory: [inventoryItem],
            total: 7,
            limit: 5,
            offset: 0,
          }),
        );
      }),
    );

    const result = await getDashboardLowStock(TOKEN);

    expect(result).toEqual({
      inventory: [inventoryItem],
      total: 7,
      limit: 5,
      offset: 0,
    });
  });

  it("fetches draft orders with the DRAFT status filter", async () => {
    server.use(
      http.get(`${API_URL}/orders`, ({ request }) => {
        expectAuthorizedRequest(
          request,
          "/orders?status=DRAFT&limit=1",
        );

        return HttpResponse.json(
          success({
            orders: [draftOrder],
            total: 4,
            limit: 1,
            offset: 0,
          }),
        );
      }),
    );

    const result = await getDashboardDraftOrders(TOKEN);

    expect(result).toEqual({
      orders: [draftOrder],
      total: 4,
      limit: 1,
      offset: 0,
    });
  });

  it("fetches recent orders with limit five", async () => {
    server.use(
      http.get(`${API_URL}/orders`, ({ request }) => {
        expectAuthorizedRequest(request, "/orders?limit=5");

        return HttpResponse.json(
          success({
            orders: [recentOrder],
            total: 5,
            limit: 5,
            offset: 0,
          }),
        );
      }),
    );

    const result = await getDashboardRecentOrders(TOKEN);

    expect(result).toEqual({
      orders: [recentOrder],
      total: 5,
      limit: 5,
      offset: 0,
    });
  });
});