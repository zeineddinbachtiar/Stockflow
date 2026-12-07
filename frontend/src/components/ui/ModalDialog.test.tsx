import { StrictMode, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ModalDialog from "./ModalDialog";

function Harness({ closeDisabled = false }: { closeDisabled?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open modal
      </button>
      <button type="button">Outside action</button>

      {open && (
        <ModalDialog
          title="Accessible modal"
          description="Modal description"
          onClose={() => setOpen(false)}
          closeDisabled={closeDisabled}
          footer={<button type="button">Last action</button>}
        >
          <button type="button">First action</button>
        </ModalDialog>
      )}
    </>
  );
}

function NestedModalHarness() {
  const [parentOpen, setParentOpen] = useState(false);
  const [childOpen, setChildOpen] = useState(false);
  const [showChildTrigger, setShowChildTrigger] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setParentOpen(true)}>
        Open parent modal
      </button>

      {parentOpen && (
        <ModalDialog
          title="Parent modal"
          closeLabel="Close parent dialog"
          onClose={() => setParentOpen(false)}
        >
          {showChildTrigger && (
            <button type="button" onClick={() => setChildOpen(true)}>
              Open nested modal
            </button>
          )}

          <button type="button">Parent action</button>

          {childOpen && (
            <ModalDialog
              title="Nested modal"
              onClose={() => setChildOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setShowChildTrigger(false);
                  setChildOpen(false);
                }}
              >
                Close nested modal and remove trigger
              </button>
            </ModalDialog>
          )}
        </ModalDialog>
      )}
    </>
  );
}
describe("ModalDialog accessibility lifecycle", () => {
  it("removes the Escape and focusin listeners when unmounted in StrictMode", () => {
    const onClose = vi.fn();
    render(
      <button type="button" data-testid="outside-element">
        Outside element
      </button>,
    );
    const { unmount } = render(
      <StrictMode>
        <ModalDialog title="Unmounted modal" onClose={onClose}>
          <button type="button">Modal action</button>
        </ModalDialog>
      </StrictMode>,
    );

    const outside = screen.getByTestId("outside-element");

    unmount();
    outside.focus();
    fireEvent.focusIn(outside);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
    expect(outside).toHaveFocus();
  });

  it("moves focus to the first focusable element when opened", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveFocus();
  });

  it("exposes complete dialog semantics when a description is provided", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    const dialog = screen.getByRole("dialog", { name: "Accessible modal" });

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");
    expect(
      document.getElementById(dialog.getAttribute("aria-describedby")!),
    ).toHaveTextContent("Modal description");
    expect(
      screen.getByRole("button", { name: "Close dialog" }),
    ).toHaveAccessibleName("Close dialog");
  });

  it("closes when the backdrop is pressed while close is enabled", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    const dialog = screen.getByRole("dialog");
    const backdrop = dialog.parentElement;

    expect(backdrop).not.toBeNull();

    fireEvent.mouseDown(backdrop!);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("prevents backdrop and Escape from closing while close is disabled", async () => {
    const user = userEvent.setup();
    render(<Harness closeDisabled />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    const dialog = screen.getByRole("dialog");
    const backdrop = dialog.parentElement;

    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDisabled();
    expect(backdrop).not.toBeNull();

    fireEvent.mouseDown(backdrop!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("handles Escape, locks body scroll, and restores focus", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Open modal" });

    await user.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps the modal lifecycle correct under React.StrictMode", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "auto";
    const { unmount } = render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );

    const trigger = screen.getByRole("button", { name: "Open modal" });

    await user.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("auto");
    expect(document.activeElement).toBe(trigger);

    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    unmount();

    expect(document.body.style.overflow).toBe("auto");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.body.style.overflow).toBe("auto");
  });

  it("restores the body's previous overflow value", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "scroll";
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.body.style.overflow).toBe("scroll");
  });

  it("traps Tab navigation at both ends", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    const close = screen.getByRole("button", { name: "Close dialog" });
    const first = screen.getByRole("button", { name: "First action" });
    const last = screen.getByRole("button", { name: "Last action" });

    // Tab from the last element wraps to the close button.
    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    // Shift+Tab from the first element wraps to the last element.
    close.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    // Normal reverse navigation moves from the first content action
    // back to the close button.
    first.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(close);
  });

  it("returns focus to the modal when focus moves outside programmatically", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Open modal" });

    await user.click(trigger);

    const close = screen.getByRole("button", { name: "Close dialog" });

    trigger.focus();

    expect(document.activeElement).toBe(close);
  });

  it("removes document listeners when unmounted", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "";
    const { unmount } = render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));
    unmount();

    expect(document.body.style.overflow).toBe("");
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.focusIn(document.body);
    expect(document.body).toHaveFocus();
  });

  it("isolates background content and restores its original attributes", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Open modal" });
    const outside = screen.getByRole("button", { name: "Outside action" });

    await user.click(trigger);

    expect(trigger).toHaveAttribute("inert");
    expect(trigger).toHaveAttribute("aria-hidden", "true");
    expect(outside).toHaveAttribute("inert");
    expect(outside).toHaveAttribute("aria-hidden", "true");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(trigger).not.toHaveAttribute("inert");
    expect(trigger).not.toHaveAttribute("aria-hidden");
    expect(outside).not.toHaveAttribute("inert");
    expect(outside).not.toHaveAttribute("aria-hidden");
  });

  it("preserves pre-existing background isolation attributes", async () => {
    const user = userEvent.setup();

    function PreIsolatedHarness() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open isolated modal
          </button>

          <button
            type="button"
            inert={true}
            aria-hidden="true"
            data-testid="pre-isolated-background"
          >
            Pre-isolated background
          </button>

          {open && (
            <ModalDialog title="Isolated modal" onClose={() => setOpen(false)}>
              <button type="button">Modal action</button>
            </ModalDialog>
          )}
        </>
      );
    }

    render(<PreIsolatedHarness />);

    const trigger = screen.getByRole("button", {
      name: "Open isolated modal",
    });

    const background = screen.getByTestId("pre-isolated-background");

    expect(background).toHaveAttribute("inert");
    expect(background).toHaveAttribute("aria-hidden", "true");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("inert");
    expect(trigger).toHaveAttribute("aria-hidden", "true");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // The background element must retain its original isolation.
    expect(background).toHaveAttribute("inert");
    expect(background).toHaveAttribute("aria-hidden", "true");

    // The normal trigger must return to its original state.
    expect(trigger).not.toHaveAttribute("inert");
    expect(trigger).not.toHaveAttribute("aria-hidden");
  });

  it("prevents Escape from closing a modal while close is disabled", async () => {
    const user = userEvent.setup();
    render(<Harness closeDisabled />);

    await user.click(screen.getByRole("button", { name: "Open modal" }));

    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDisabled();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("supports nested modals without closing the parent", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "";
    render(<NestedModalHarness />);

    const parentTrigger = screen.getByRole("button", {
      name: "Open parent modal",
    });

    await user.click(parentTrigger);

    const childTrigger = screen.getByRole("button", {
      name: "Open nested modal",
    });

    await user.click(childTrigger);

    expect(
      screen.getByRole("dialog", { name: "Nested modal" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: "Nested modal" }),
    ).not.toBeInTheDocument();

    expect(document.body.style.overflow).toBe("hidden");

    expect(
      screen.getByRole("dialog", { name: "Parent modal" }),
    ).toBeInTheDocument();

    expect(document.activeElement).toBe(childTrigger);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(parentTrigger);
  });
  it("restores focus to the parent when a nested modal trigger is removed", async () => {
    const user = userEvent.setup();
    render(<NestedModalHarness />);

    await user.click(screen.getByRole("button", { name: "Open parent modal" }));

    await user.click(screen.getByRole("button", { name: "Open nested modal" }));

    expect(
      screen.getByRole("dialog", { name: "Nested modal" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Close nested modal and remove trigger",
      }),
    );

    expect(
      screen.queryByRole("dialog", { name: "Nested modal" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("dialog", { name: "Parent modal" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: "Open nested modal" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Close parent dialog" }),
    ).toHaveFocus();
  });
});
