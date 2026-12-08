import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import InventoryOperationDialog, {
  type InventoryOperation,
} from "./InventoryOperationDialog";
import type { InventoryBalance } from "./inventory.types";
import type { Product } from "../products/product.types";
import type { Warehouse } from "../warehouses/warehouse.types";

const warehouse: Warehouse = {
  id: "warehouse-001",
  code: "WH-JKT",
  name: "Jakarta Central Warehouse",
  address: "Jakarta",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const product: Product = {
  id: "product-001",
  categoryId: "category-001",
  sku: "LAP-001",
  name: "Business Laptop",
  description: null,
  unitPrice: "100.00",
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const inventory: InventoryBalance = {
  id: "inventory-001",
  warehouseId: warehouse.id,
  warehouseCode: warehouse.code,
  warehouseName: warehouse.name,
  warehouseIsActive: true,
  productId: product.id,
  productSku: product.sku,
  productName: product.name,
  productIsActive: true,
  quantityOnHand: 12,
  reorderLevel: 5,
  isLowStock: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderDialog(
  mode: InventoryOperation,
  isSubmitting = false,
  selectedInventory?: InventoryBalance,
  selectedWarehouse: Warehouse = warehouse,
  selectedProduct: Product = product,
) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();

  render(
    <InventoryOperationDialog
      mode={mode}
      inventory={
        selectedInventory ?? (mode === "reorder" ? inventory : undefined)
      }
      warehouses={[selectedWarehouse]}
      products={[selectedProduct]}
      warehousesLoading={false}
      productsLoading={false}
      warehousesError={null}
      productsError={null}
      isSubmitting={isSubmitting}
      submitError={null}
      onClose={onClose}
      onSubmit={onSubmit}
    />,
  );

  return { onSubmit, onClose };
}

describe("InventoryOperationDialog", () => {
  it.each(["receipt", "issue"] as const)(
    "%s requires warehouse, product, and a positive whole quantity",
    async (mode) => {
      const user = userEvent.setup();
      const { onSubmit } = renderDialog(mode);
      const dialog = screen.getByRole("dialog");
      const form = dialog.querySelector("form")!;

      fireEvent.submit(form);
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Select a warehouse and product.",
      );

      const selects = dialog.querySelectorAll("select");
      await user.selectOptions(selects[0]!, warehouse.id);
      await user.selectOptions(selects[1]!, product.id);

      const quantity = dialog.querySelector('input[type="number"]')!;
      await user.type(quantity, "0");
      fireEvent.submit(form);
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Quantity must be a positive whole number.",
      );
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("requires a non-zero adjustment and an audit reason", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog("adjustment");
    const dialog = screen.getByRole("dialog");
    const form = dialog.querySelector("form")!;
    const selects = dialog.querySelectorAll("select");

    await user.selectOptions(selects[0]!, warehouse.id);
    await user.selectOptions(selects[1]!, product.id);

    const quantity = dialog.querySelector('input[type="number"]')!;
    await user.type(quantity, "0");
    fireEvent.submit(form);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Adjustment cannot be zero.",
    );

    await user.clear(quantity);
    await user.type(quantity, "-1");
    fireEvent.submit(form);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "A reason is required for an adjustment.",
    );

    await user.type(dialog.querySelector("textarea")!, "Cycle count");
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledWith({
      warehouseId: warehouse.id,
      productId: product.id,
      quantityDelta: -1,
      reason: "Cycle count",
    });
  });

  it("requires a non-negative whole-number reorder level", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog("reorder");
    const dialog = screen.getByRole("dialog");
    const form = dialog.querySelector("form")!;
    const reorderLevel = within(dialog).getByLabelText("Reorder level");

    fireEvent.change(reorderLevel, { target: { value: "-1" } });
    fireEvent.submit(form);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Reorder level must be a whole number of 0 or more.",
    );

    fireEvent.change(reorderLevel, { target: { value: "1.5" } });
    fireEvent.submit(form);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Reorder level must be a whole number of 0 or more.",
    );

    await user.clear(reorderLevel);
    await user.type(reorderLevel, "4");
    fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledWith({ reorderLevel: 4 });
  });

  it("does not submit again while a mutation is in progress", () => {
    const { onSubmit } = renderDialog("receipt", true);
    const dialog = screen.getByRole("dialog");

    expect(
      within(dialog).getByRole("button", { name: "Saving..." }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toBeDisabled();

    fireEvent.submit(dialog.querySelector("form")!);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("allows issue and negative adjustment from an inactive warehouse", async () => {
    const user = userEvent.setup();
    const inactiveWarehouse = { ...warehouse, isActive: false };
    const selected = { ...inventory, warehouseIsActive: false };

    const issue = renderDialog("issue", false, selected, inactiveWarehouse);
    const issueDialog = screen.getByRole("dialog");
    await user.type(issueDialog.querySelector('input[type="number"]')!, "2");
    fireEvent.submit(issueDialog.querySelector("form")!);
    expect(issue.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ warehouseId: warehouse.id, quantity: 2 }),
    );

    const adjustment = renderDialog(
      "adjustment",
      false,
      selected,
      inactiveWarehouse,
    );
    const adjustmentDialog = screen.getAllByRole("dialog").at(-1)!;
    await user.type(
      adjustmentDialog.querySelector('input[type="number"]')!,
      "-2",
    );
    await user.type(adjustmentDialog.querySelector("textarea")!, "Clearance");
    fireEvent.submit(adjustmentDialog.querySelector("form")!);
    expect(adjustment.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ quantityDelta: -2 }),
    );
  });

  it("blocks positive operations while leaving negative-balance validation to the backend", async () => {
    const user = userEvent.setup();
    const inactiveWarehouse = { ...warehouse, isActive: false };
    const selected = {
      ...inventory,
      warehouseIsActive: false,
      productIsActive: false,
      quantityOnHand: 2,
    };
    const { onSubmit } = renderDialog(
      "adjustment",
      false,
      selected,
      inactiveWarehouse,
      { ...product, isActive: false },
    );
    const dialog = screen.getByRole("dialog");
    const quantity = dialog.querySelector('input[type="number"]')!;

    await user.type(quantity, "1");
    await user.type(dialog.querySelector("textarea")!, "Invalid increase");
    fireEvent.submit(dialog.querySelector("form")!);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Inactive products only allow negative stock adjustments.",
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(quantity);
    await user.type(quantity, "-3");
    fireEvent.submit(dialog.querySelector("form")!);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ quantityDelta: -3 }),
    );
  });

  it("blocks receipt into an inactive warehouse", () => {
    const inactiveWarehouse = { ...warehouse, isActive: false };
    const selected = { ...inventory, warehouseIsActive: false };
    const { onSubmit } = renderDialog(
      "receipt",
      false,
      selected,
      inactiveWarehouse,
    );
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.submit(dialog.querySelector("form")!);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
