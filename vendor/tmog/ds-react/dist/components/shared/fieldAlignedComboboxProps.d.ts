import { Ref } from 'react';
import { ComboboxProps } from '@mantine/core';
/** Width string Mantine's `rem()` leaves untouched (`calc(` is returned as-is). */
export declare function menuWidthFromWrapper(width: number): string;
/** Floating UI cross-axis: negative moves a bottom menu toward the wrapper's left. */
export declare function fieldCrossAxis(wrapperLeft: number, referenceLeft: number): number;
/**
 * Gap in px between the bottom edge of the wrapper and the top of the dropdown.
 * Keeps the menu clearly below the field without a large visual jump.
 */
export declare const FIELD_MENU_GAP = 4;
/**
 * Floating UI main-axis offset.
 * The combobox reference is the inner input; the wrapper extends below it.
 * This compensates for that inset so the menu appears under the wrapper
 * border, then adds an explicit gap.
 */
export declare function fieldMainAxis(wrapperBottom: number, referenceBottom: number): number;
/**
 * The combobox reference is the inner input, inset from the bordered wrapper.
 * `width: "target"` then sizes the menu to that inner box.
 * Writing the wrapper width from Floating UI's `size.apply` does not stick:
 * PopoverDropdown re-renders `style.width` from the `width` prop and wipes it,
 * while the negative offset remains, so the menu sits left of the field.
 * A `calc(Npx)` width is copied into that style and kept.
 */
export declare function useFieldAlignedMenu(wrapperSelector: string): {
    ref: (node: HTMLElement | null) => void;
    comboboxProps: {
        offset: NonNullable<ComboboxProps["offset"]>;
        middlewares: {
            flip: boolean;
            shift: boolean;
            inline: boolean;
        };
        width?: ComboboxProps["width"];
        position: "bottom-start";
    };
};
export declare function mergeWrapperRef<T extends HTMLElement>(userRef: Ref<T> | undefined, menuRef: (node: T | null) => void): (node: T | null) => void;
//# sourceMappingURL=fieldAlignedComboboxProps.d.ts.map