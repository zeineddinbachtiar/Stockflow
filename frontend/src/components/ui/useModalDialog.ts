import { useEffect, useRef, type RefObject } from "react";

interface ModalEntry {
  dialog: HTMLElement;
  restoreFocus: HTMLElement | null;
}

interface BackgroundState {
  inert: boolean;
  inertValue: string | null;
  ariaHidden: string | null;
}

const modalStack: ModalEntry[] = [];

let previousBodyOverflow: string | null = null;

const isolatedBackground = new Map<HTMLElement, BackgroundState>();

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      [
        "a[href]",
        "area[href]",
        "button:not(:disabled)",
        'input:not(:disabled):not([type="hidden"])',
        "select:not(:disabled)",
        "textarea:not(:disabled)",
        "iframe",
        "object",
        "embed",
        '[contenteditable="true"]',
        '[tabindex]:not([tabindex="-1"])',
      ].join(", "),
    ),
  ).filter(
    (element) =>
      !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      element.tabIndex >= 0,
  );
}

function focusFirstFocusable(dialog: HTMLElement): void {
  const focusable = getFocusableElements(dialog);
  (focusable[0] ?? dialog).focus();
}

function restoreBackgroundIsolation(): void {
  for (const [element, state] of isolatedBackground) {
    if (state.inert) {
      element.setAttribute("inert", state.inertValue ?? "");
    } else {
      element.removeAttribute("inert");
    }

    if (state.ariaHidden === null) {
      element.removeAttribute("aria-hidden");
    } else {
      element.setAttribute("aria-hidden", state.ariaHidden);
    }
  }

  isolatedBackground.clear();
}

function isolateBackground(dialog: HTMLElement | undefined): void {
  restoreBackgroundIsolation();

  if (!dialog?.isConnected) return;

  let current: HTMLElement | null = dialog;

  while (current && current !== document.body) {
    const parentElement: HTMLElement | null = current.parentElement;

    if (parentElement === null) break;

    for (const child of Array.from(parentElement.children)) {
      if (child === current || !(child instanceof HTMLElement)) {
        continue;
      }

      if (!isolatedBackground.has(child)) {
        isolatedBackground.set(child, {
          inert: child.hasAttribute("inert"),
          inertValue: child.getAttribute("inert"),
          ariaHidden: child.getAttribute("aria-hidden"),
        });
      }

      child.setAttribute("inert", "");
      child.setAttribute("aria-hidden", "true");
    }

    current = parentElement;
  }
}

function refreshActiveModal(): void {
  const activeEntry = modalStack[modalStack.length - 1];
  isolateBackground(activeEntry?.dialog);
}

export default function useModalDialog(
  dialogRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  enabled = true,
  closeDisabled = false,
): void {
  const onCloseRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    closeDisabledRef.current = closeDisabled;
  }, [closeDisabled]);

  useEffect(() => {
    if (!enabled) return;

    const dialogElement = dialogRef.current;

    if (dialogElement === null) return;

    const dialog: HTMLElement = dialogElement;

    const restoreFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const entry: ModalEntry = { dialog, restoreFocus };

    if (modalStack.length === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    modalStack.push(entry);
    refreshActiveModal();

    focusFirstFocusable(dialog);

    function isTopmost(): boolean {
      return modalStack[modalStack.length - 1] === entry;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (!isTopmost()) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();

        if (!closeDisabledRef.current) {
          onCloseRef.current();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const focusable = getFocusableElements(dialog);

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (!dialog.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      const activeIndex = focusable.indexOf(activeElement as HTMLElement);

      if (activeIndex === -1) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent): void {
      if (!isTopmost()) return;

      const target = event.target;

      if (target instanceof Node && dialog.contains(target)) {
        return;
      }

      focusFirstFocusable(dialog);
    }

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("focusin", handleFocusIn, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("focusin", handleFocusIn, true);

      const wasTopmost = isTopmost();
      const index = modalStack.indexOf(entry);

      if (index !== -1) {
        modalStack.splice(index, 1);
      }

      refreshActiveModal();

      if (modalStack.length === 0) {
        document.body.style.overflow = previousBodyOverflow ?? "";
        previousBodyOverflow = null;
      }

      if (!wasTopmost) return;

      const nextEntry = modalStack[modalStack.length - 1];

      if (nextEntry) {
        if (
          restoreFocus?.isConnected &&
          nextEntry.dialog.contains(restoreFocus)
        ) {
          restoreFocus.focus();
        } else {
          focusFirstFocusable(nextEntry.dialog);
        }

        return;
      }

      if (entry.restoreFocus?.isConnected) {
        entry.restoreFocus.focus();
      }
    };
  }, [dialogRef, enabled]);
}
