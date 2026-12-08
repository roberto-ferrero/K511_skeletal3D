import { useCallback, useEffect, useRef, useState, type Ref } from "react";
import type { ComboboxProps } from "@mantine/core";

function fieldElement(reference: unknown): Element | null {
  return reference instanceof Element ? reference : null;
}

/** Width string Mantine's `rem()` leaves untouched (`calc(` is returned as-is). */
export function menuWidthFromWrapper(width: number) {
  return `calc(${width}px)`;
}

/** Floating UI cross-axis: negative moves a bottom menu toward the wrapper's left. */
export function fieldCrossAxis(wrapperLeft: number, referenceLeft: number) {
  return wrapperLeft - referenceLeft;
}

/**
 * Gap in px between the bottom edge of the wrapper and the top of the dropdown.
 * Keeps the menu clearly below the field without a large visual jump.
 */
export const FIELD_MENU_GAP = 4;

/**
 * Floating UI main-axis offset.
 * The combobox reference is the inner input; the wrapper extends below it.
 * This compensates for that inset so the menu appears under the wrapper
 * border, then adds an explicit gap.
 */
export function fieldMainAxis(
  wrapperBottom: number,
  referenceBottom: number,
): number {
  return wrapperBottom - referenceBottom + FIELD_MENU_GAP;
}

/**
 * The combobox reference is the inner input, inset from the bordered wrapper.
 * `width: "target"` then sizes the menu to that inner box.
 * Writing the wrapper width from Floating UI's `size.apply` does not stick:
 * PopoverDropdown re-renders `style.width` from the `width` prop and wipes it,
 * while the negative offset remains, so the menu sits left of the field.
 * A `calc(Npx)` width is copied into that style and kept.
 */
export function useFieldAlignedMenu(wrapperSelector: string) {
  const nodeRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const [width, setWidth] = useState<string | undefined>(undefined);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  const ref = useCallback(
    (node: HTMLElement | null) => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      const field =
        node == null
          ? null
          : node.matches(wrapperSelector)
            ? node
            : node.querySelector(wrapperSelector);
      nodeRef.current = field instanceof HTMLElement ? field : null;
      if (!nodeRef.current) {
        return;
      }
      const fieldNode = nodeRef.current;
      const apply = () => {
        const next = menuWidthFromWrapper(
          fieldNode.getBoundingClientRect().width,
        );
        setWidth((current) => (current === next ? current : next));
      };
      apply();
      if (typeof ResizeObserver === "undefined") {
        return;
      }
      const observer = new ResizeObserver(apply);
      observer.observe(fieldNode);
      observerRef.current = observer;
    },
    [wrapperSelector],
  );

  const comboboxProps = {
    position: "bottom-start" as const,
    ...(width ? { width: width as ComboboxProps["width"] } : {}),
    offset: (({ elements }: { elements: { reference: unknown } }) => {
      const reference = fieldElement(elements.reference);
      const closest = reference?.closest(wrapperSelector);
      const wrapper =
        nodeRef.current ?? (closest instanceof HTMLElement ? closest : null);
      if (!reference || !wrapper) {
        return { mainAxis: FIELD_MENU_GAP, crossAxis: 0 };
      }
      const refRect = reference.getBoundingClientRect();
      const wrapperRect = wrapper.getBoundingClientRect();
      return {
        mainAxis: fieldMainAxis(wrapperRect.bottom, refRect.bottom),
        crossAxis: fieldCrossAxis(wrapperRect.left, refRect.left),
      };
    }) as NonNullable<ComboboxProps["offset"]>,
    middlewares: {
      flip: true,
      shift: false,
      inline: false,
    },
  };

  return { ref, comboboxProps };
}

export function mergeWrapperRef<T extends HTMLElement>(
  userRef: Ref<T> | undefined,
  menuRef: (node: T | null) => void,
) {
  return (node: T | null) => {
    menuRef(node);
    if (typeof userRef === "function") {
      userRef(node);
    } else if (userRef) {
      userRef.current = node;
    }
  };
}
