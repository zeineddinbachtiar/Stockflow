import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { server } from "../test/mocks/server";
import { renderWithProviders as renderWithQueryProviders } from "../test/renderWithProviders";
import WarehousesPage from "./WarehousesPage";
import type { ReactElement } from "react";
import type { UserRole } from "../types/auth.types";

function renderWithProviders(ui: ReactElement, role: UserRole = "ADMIN") {
  return renderWithQueryProviders(<MemoryRouter>{ui}</MemoryRouter>, role);
}

import type {
  Warehouse,
  WarehousePayload,
} from "../features/warehouses/warehouse.types";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

const warehouse: Warehouse = {
  id: "warehouse-001",
  code: "WH-JKT",
  name: "Jakarta Central Warehouse",
  address: "Central Jakarta",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const success = <T,>(data: T) => ({
  status: "success" as const,
  data,
});

function installWarehouseHandlers(initial: Warehouse[] = [warehouse]) {
  const records = initial.map((item) => ({ ...item }));

  server.use(
    http.get(`${API_URL}/warehouses`, ({ request }) => {
      const url = new URL(request.url);
      const limit = Number(url.searchParams.get("limit") ?? 10);
      const offset = Number(url.searchParams.get("offset") ?? 0);
      const status = url.searchParams.get("status") ?? "active";
      const filtered = records.filter(
        (item) => item.isActive === (status === "active"),
      );

      return HttpResponse.json(
        success({
          warehouses: filtered.slice(offset, offset + limit),
          total: filtered.length,
          limit,
          offset,
        }),
      );
    }),

    http.post(`${API_URL}/warehouses`, async ({ request }) => {
      const payload = (await request.json()) as WarehousePayload;

      const created: Warehouse = {
        ...warehouse,
        ...payload,
        id: "warehouse-new",
        isActive: true,
      };

      records.push(created);

      return HttpResponse.json(success({ warehouse: created }), {
        status: 201,
      });
    }),

    http.patch(`${API_URL}/warehouses/:id`, async ({ params, request }) => {
      const payload = (await request.json()) as Partial<WarehousePayload>;
      const index = records.findIndex((item) => item.id === params.id);

      if (index === -1) {
        return HttpResponse.json(
          { message: "Warehouse not found." },
          { status: 404 },
        );
      }

      const updated: Warehouse = {
        ...records[index]!,
        ...payload,
        updatedAt: "2026-02-01T00:00:00.000Z",
      };

      records[index] = updated;

      return HttpResponse.json(success({ warehouse: updated }));
    }),

    http.patch(`${API_URL}/warehouses/:id/deactivate`, ({ params }) => {
      const index = records.findIndex((item) => item.id === params.id);

      if (index === -1) {
        return HttpResponse.json(
          { message: "Warehouse not found." },
          { status: 404 },
        );
      }

      const updated: Warehouse = {
        ...records[index]!,
        isActive: false,
      };

      records[index] = updated;

      return HttpResponse.json(success({ warehouse: updated }));
    }),

    http.patch(`${API_URL}/warehouses/:id/reactivate`, ({ params }) => {
      const index = records.findIndex((item) => item.id === params.id);

      if (index === -1) {
        return HttpResponse.json(
          { message: "Warehouse not found." },
          { status: 404 },
        );
      }

      const updated: Warehouse = {
        ...records[index]!,
        isActive: true,
      };

      records[index] = updated;

      return HttpResponse.json(success({ warehouse: updated }));
    }),
  );

  return records;
}

describe("WarehousesPage", () => {
  it("loads warehouses and displays ADMIN management actions", async () => {
    installWarehouseHandlers();

    renderWithProviders(<WarehousesPage />);

    expect(
      await screen.findByText("Jakarta Central Warehouse"),
    ).toBeInTheDocument();
    const warehousesTable = screen.getByRole("table");
    expect(warehousesTable.parentElement).toHaveClass(
      "overflow-x-auto",
      "overscroll-x-contain",
    );
    expect(warehousesTable).toHaveClass("min-w-[760px]");
    expect(warehousesTable).toHaveClass("responsive-data-table");
    expect(
      warehousesTable.querySelector('[data-label="Address"]'),
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toHaveClass(
      "sticky",
    );

    expect(
      screen.getByRole("button", { name: "Add Warehouse" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Edit Jakarta Central Warehouse",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Deactivate Jakarta Central Warehouse",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View Inventory" }),
    ).toHaveAttribute("href", "/inventory?warehouseId=warehouse-001");
  });

  it.each(["WAREHOUSE_STAFF", "SALES_STAFF"] as const)(
    "%s can read warehouses but cannot see management actions",
    async (role) => {
      installWarehouseHandlers();

      renderWithProviders(<WarehousesPage />, role);

      expect(
        await screen.findByText("Jakarta Central Warehouse"),
      ).toBeInTheDocument();

      expect(
        screen.queryByRole("button", { name: "Add Warehouse" }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Edit Jakarta Central Warehouse",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Deactivate Jakarta Central Warehouse",
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "View Inventory" }),
      ).toHaveAttribute("href", "/inventory?warehouseId=warehouse-001");
    },
  );

  it("creates a warehouse and refreshes the directory", async () => {
    const user = userEvent.setup();
    installWarehouseHandlers();

    renderWithProviders(<WarehousesPage />);

    await screen.findByText("Jakarta Central Warehouse");

    await user.click(screen.getByRole("button", { name: "Add Warehouse" }));

    await user.type(screen.getByLabelText("Warehouse Code"), "WH-SBY");

    await user.type(
      screen.getByLabelText("Warehouse Name"),
      "Surabaya Distribution Center",
    );

    await user.click(screen.getByRole("button", { name: "Create Warehouse" }));

    expect(
      await screen.findByText("Surabaya Distribution Center"),
    ).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Warehouse created successfully.",
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("edits an existing warehouse", async () => {
    const user = userEvent.setup();
    installWarehouseHandlers();

    renderWithProviders(<WarehousesPage />);

    await screen.findByText("Jakarta Central Warehouse");

    await user.click(
      screen.getByRole("button", {
        name: "Edit Jakarta Central Warehouse",
      }),
    );

    const nameInput = screen.getByLabelText("Warehouse Name");

    await user.clear(nameInput);
    await user.type(nameInput, "Jakarta Main Warehouse");

    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(
      await screen.findByText("Jakarta Main Warehouse"),
    ).toBeInTheDocument();
  });

  it("deactivates a warehouse only after confirmation", async () => {
    const user = userEvent.setup();

    installWarehouseHandlers();
    renderWithProviders(<WarehousesPage />);

    await screen.findByText("Jakarta Central Warehouse");

    await user.click(
      screen.getByRole("button", {
        name: "Deactivate Jakarta Central Warehouse",
      }),
    );

    await user.click(
      screen.getByRole("button", { name: "Deactivate warehouse" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByText("Jakarta Central Warehouse"),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByText("No warehouses found")).toBeInTheDocument();
  });

  it("keeps the warehouse active when deactivation is cancelled", async () => {
    const user = userEvent.setup();

    installWarehouseHandlers();
    renderWithProviders(<WarehousesPage />);

    await screen.findByText("Jakarta Central Warehouse");

    await user.click(
      screen.getByRole("button", {
        name: "Deactivate Jakarta Central Warehouse",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Jakarta Central Warehouse")).toBeInTheDocument();
  });

  it("supports pagination", async () => {
    const user = userEvent.setup();

    const records = Array.from({ length: 11 }, (_, index) => ({
      ...warehouse,
      id: `warehouse-${index + 1}`,
      code: `WH-${index + 1}`,
      name: `Warehouse ${index + 1}`,
    }));

    installWarehouseHandlers(records);

    renderWithProviders(<WarehousesPage />);

    expect(await screen.findByText("Warehouse 1")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Warehouse 11")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("displays an API error when warehouses cannot load", async () => {
    server.use(
      http.get(`${API_URL}/warehouses`, () =>
        HttpResponse.json(
          { message: "Database unavailable." },
          { status: 503 },
        ),
      ),
    );

    renderWithProviders(<WarehousesPage />);

    expect(
      await screen.findByText("Unable to load warehouses"),
    ).toBeInTheDocument();

    expect(screen.getByText("Database unavailable.")).toBeInTheDocument();
  });

  it("displays an error when warehouse deactivation fails", async () => {
    const user = userEvent.setup();

    installWarehouseHandlers();
    server.use(
      http.patch(`${API_URL}/warehouses/:id/deactivate`, () =>
        HttpResponse.json(
          { message: "Warehouse cannot be deactivated." },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<WarehousesPage />);

    await screen.findByText("Jakarta Central Warehouse");

    await user.click(
      screen.getByRole("button", {
        name: "Deactivate Jakarta Central Warehouse",
      }),
    );

    await user.click(
      screen.getByRole("button", { name: "Deactivate warehouse" }),
    );

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Unable to deactivate warehouse");
    expect(alert).toHaveTextContent("Warehouse cannot be deactivated.");
  });

  it("displays an empty state when no active warehouses exist", async () => {
    installWarehouseHandlers([]);

    renderWithProviders(<WarehousesPage />);

    expect(await screen.findByText("No warehouses found")).toBeInTheDocument();
    expect(
      screen.getByText("Create your first warehouse to get started."),
    ).toBeInTheDocument();
  });

  it("lets ADMIN browse inactive warehouses and reactivate after confirmation", async () => {
    const user = userEvent.setup();
    installWarehouseHandlers([{ ...warehouse, isActive: false }]);

    renderWithProviders(<WarehousesPage />);

    await user.click(await screen.findByRole("button", { name: "Inactive" }));

    expect(
      await screen.findByText("Jakarta Central Warehouse"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Inactive", { selector: "span" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Reactivate Jakarta Central Warehouse",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Edit Jakarta Central Warehouse",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Deactivate Jakarta Central Warehouse",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View Inventory" }),
    ).toHaveAttribute("href", "/inventory?warehouseId=warehouse-001");

    await user.click(
      screen.getByRole("button", {
        name: "Reactivate Jakarta Central Warehouse",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Reactivate warehouse" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Warehouse reactivated successfully.",
    );

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(
      await screen.findByText("Jakarta Central Warehouse"),
    ).toBeInTheDocument();
  });

  it("supports pagination within inactive warehouses", async () => {
    const user = userEvent.setup();
    const records = Array.from({ length: 11 }, (_, index) => ({
      ...warehouse,
      id: `inactive-warehouse-${index + 1}`,
      code: `INACTIVE-${index + 1}`,
      name: `Inactive Warehouse ${index + 1}`,
      isActive: false,
    }));

    installWarehouseHandlers(records);
    renderWithProviders(<WarehousesPage />);

    await user.click(await screen.findByRole("button", { name: "Inactive" }));

    expect(await screen.findByText("Inactive Warehouse 1")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByText("Inactive Warehouse 11"),
    ).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("displays an empty state when no inactive warehouses exist", async () => {
    const user = userEvent.setup();
    installWarehouseHandlers([]);

    renderWithProviders(<WarehousesPage />);

    await user.click(await screen.findByRole("button", { name: "Inactive" }));

    expect(await screen.findByText("No warehouses found")).toBeInTheDocument();
    expect(
      screen.getByText("There are no inactive warehouses."),
    ).toBeInTheDocument();
  });

  it.each(["WAREHOUSE_STAFF", "SALES_STAFF"] as const)(
    "%s cannot browse or reactivate inactive warehouses",
    async (role) => {
      installWarehouseHandlers([{ ...warehouse, isActive: false }]);

      renderWithProviders(<WarehousesPage />, role);

      expect(
        screen.queryByRole("button", { name: "Inactive" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Reactivate/ }),
      ).not.toBeInTheDocument();
    },
  );

  it("displays and dismisses reactivation errors", async () => {
    const user = userEvent.setup();
    installWarehouseHandlers([{ ...warehouse, isActive: false }]);

    server.use(
      http.patch(`${API_URL}/warehouses/:id/reactivate`, () =>
        HttpResponse.json(
          { message: "Warehouse reactivation failed." },
          { status: 500 },
        ),
      ),
    );

    renderWithProviders(<WarehousesPage />);

    await user.click(await screen.findByRole("button", { name: "Inactive" }));
    await screen.findByText("Jakarta Central Warehouse");

    await user.click(
      screen.getByRole("button", {
        name: "Reactivate Jakarta Central Warehouse",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Reactivate warehouse" }),
    );

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Unable to reactivate warehouse");
    expect(alert).toHaveTextContent("Warehouse reactivation failed.");

    await user.click(screen.getByRole("button", { name: "Dismiss error" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Jakarta Central Warehouse")).toBeInTheDocument();
  });
  it("does not show active warehouses when inactive loading fails", async () => {
    const user = userEvent.setup();

    let finishInactiveRequest!: () => void;
    let inactiveRequestStarted = false;

    server.use(
      http.get(`${API_URL}/warehouses`, async ({ request }) => {
        const url = new URL(request.url);

        if (url.searchParams.get("status") === "inactive") {
          inactiveRequestStarted = true;

          await new Promise<void>((resolve) => {
            finishInactiveRequest = resolve;
          });

          return HttpResponse.json(
            { message: "Inactive warehouses are unavailable." },
            { status: 503 },
          );
        }

        return HttpResponse.json(
          success({
            warehouses: [warehouse],
            total: 1,
            limit: 10,
            offset: 0,
          }),
        );
      }),
    );

    renderWithProviders(<WarehousesPage />);

    expect(
      await screen.findByText("Jakarta Central Warehouse"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Inactive" }));

    await waitFor(() => {
      expect(inactiveRequestStarted).toBe(true);
    });

    expect(
      screen.queryByText("Jakarta Central Warehouse"),
    ).not.toBeInTheDocument();

    finishInactiveRequest();

    const alert = await screen.findByRole("alert");

    expect(alert).toHaveTextContent("Unable to load warehouses");
    expect(alert).toHaveTextContent("Inactive warehouses are unavailable.");
    expect(
      screen.queryByText("Jakarta Central Warehouse"),
    ).not.toBeInTheDocument();
  });
});
