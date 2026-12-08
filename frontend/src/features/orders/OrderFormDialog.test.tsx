import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import OrderFormDialog from "./OrderFormDialog";

const options = {
  customers: [
    {
      id: "1",
      customerCode: "CUST-001",
      name: "Maju",
      email: null,
      phone: null,
      address: null,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  warehouses: [
    {
      id: "2",
      code: "WH-001",
      name: "Main",
      address: null,
      isActive: true,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
  products: [
    {
      id: "3",
      categoryId: "4",
      sku: "SKU-001",
      name: "Widget",
      description: null,
      unitPrice: "10000",
      isActive: true,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
    {
      id: "5",
      categoryId: "4",
      sku: "SKU-002",
      name: "Gadget",
      description: null,
      unitPrice: "20000",
      isActive: true,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    },
  ],
};

const inactiveWarehouse = {
  id: "warehouse-inactive",
  code: "WH-OLD",
  name: "Old warehouse",
  address: null,
  isActive: false,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

describe("OrderFormDialog", () => {
  it("validates required values", async () => {
    render(
      <OrderFormDialog
        mode="create"
        {...options}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.submit(screen.getByRole("dialog").querySelector("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select a customer and warehouse.",
    );
  });

  it("submits create payload without a frontend unit price", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <OrderFormDialog
        mode="create"
        {...options}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Customer"), "1");
    await user.selectOptions(screen.getByLabelText("Warehouse"), "2");
    await user.selectOptions(screen.getByLabelText("Product"), "3");
    await user.click(screen.getByRole("button", { name: "Add item" }));
    const productSelects = screen.getAllByLabelText("Product");
    await user.selectOptions(productSelects[1]!, "5");
    await user.click(screen.getByRole("button", { name: "Create Draft" }));

    expect(onSubmit).toHaveBeenCalledWith({
      customerId: "1",
      warehouseId: "2",
      items: [
        { productId: "3", quantity: 1 },
        { productId: "5", quantity: 1 },
      ],
    });
  });

  it("rejects zero quantities", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <OrderFormDialog
        mode="create"
        {...options}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Customer"), "1");
    await user.selectOptions(screen.getByLabelText("Warehouse"), "2");
    await user.selectOptions(screen.getByLabelText("Product"), "3");
    fireEvent.change(screen.getByLabelText("Quantity"), {
      target: { value: "0" },
    });
    fireEvent.submit(screen.getByRole("dialog").querySelector("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Each quantity must be a positive whole number.",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does not submit or close while a save is in progress", () => {
    const onSubmit = vi.fn();
    const onClose = vi.fn();
    render(
      <OrderFormDialog
        mode="create"
        {...options}
        isSubmitting
        submitError={null}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Close order form" }),
    ).toBeDisabled();

    fireEvent.submit(dialog.querySelector("form")!);
    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(onSubmit).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("retains an inactive draft warehouse and allows changing to an active one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const order = {
      id: "order-001",
      orderNumber: "SO-001",
      customerId: "1",
      customerCode: "CUST-001",
      customerName: "Maju",
      warehouseId: inactiveWarehouse.id,
      warehouseCode: inactiveWarehouse.code,
      warehouseName: inactiveWarehouse.name,
      warehouseIsActive: false,
      createdBy: "user-1",
      createdByName: "Sales",
      status: "DRAFT" as const,
      orderedAt: "2026-01-01",
      confirmedAt: null,
      cancelledAt: null,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      itemCount: 1,
      totalAmount: "10000",
      items: [
        {
          id: "item-001",
          productId: "3",
          productSku: "SKU-001",
          productName: "Widget",
          quantity: 1,
          unitPrice: "10000",
          lineTotal: "10000",
        },
      ],
    };

    render(
      <OrderFormDialog
        mode="edit"
        order={order}
        {...options}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    const warehouseSelect = screen.getByLabelText("Warehouse");
    expect(warehouseSelect).toHaveValue(inactiveWarehouse.id);
    expect(
      screen.getByRole("option", { name: /Inactive — current/ }),
    ).toBeInTheDocument();

    await user.selectOptions(warehouseSelect, options.warehouses[0]!.id);
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(onSubmit).toHaveBeenCalledWith({ warehouseId: "2" });
  });

  it("allows saving an existing draft without changing its inactive warehouse", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const order = {
      id: "order-002",
      orderNumber: "SO-002",
      customerId: "1",
      customerCode: "CUST-001",
      customerName: "Maju",
      warehouseId: inactiveWarehouse.id,
      warehouseCode: inactiveWarehouse.code,
      warehouseName: inactiveWarehouse.name,
      warehouseIsActive: false,
      createdBy: "user-1",
      createdByName: "Sales",
      status: "DRAFT" as const,
      orderedAt: "2026-01-01",
      confirmedAt: null,
      cancelledAt: null,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      itemCount: 1,
      totalAmount: "10000",
      items: [
        {
          id: "item-002",
          productId: "3",
          productSku: "SKU-001",
          productName: "Widget",
          quantity: 1,
          unitPrice: "10000",
          lineTotal: "10000",
        },
      ],
    };

    render(
      <OrderFormDialog
        mode="edit"
        order={order}
        {...options}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    const quantity = screen.getByLabelText("Quantity");
    await user.clear(quantity);
    await user.type(quantity, "2");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(onSubmit).toHaveBeenCalledWith({
      items: [{ productId: "3", quantity: 2 }],
    });
  });

  it("does not offer an inactive warehouse for a new draft", () => {
    render(
      <OrderFormDialog
        mode="create"
        {...options}
        warehouses={[...options.warehouses, inactiveWarehouse]}
        isSubmitting={false}
        submitError={null}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("option", { name: /WH-OLD/ }),
    ).not.toBeInTheDocument();
  });
});
