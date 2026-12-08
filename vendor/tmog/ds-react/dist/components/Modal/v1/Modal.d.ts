import { ModalProps as MantineModalProps } from '@mantine/core';
import { ReactNode } from 'react';
export type ModalSize = "sm" | "md" | "lg";
export type ModalVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type ModalProps = Omit<MantineModalProps, "size" | "variant"> & {
    size?: ModalSize;
    variant?: ModalVariant;
    /** Lucide icon shown in a round well before the title. */
    icon?: string;
    /** Footer actions, typically Cancel plus a primary action. */
    actions?: ReactNode;
    /** Controls rendered in the header, immediately before the close button. */
    headerActions?: ReactNode;
    /** Full-bleed line under the title. Omit it on confirm dialogs. */
    headerDivider?: boolean;
};
export declare function Modal({ size, variant, icon, actions, headerActions, headerDivider, title, children, opened, onClose, withCloseButton, closeButtonProps, withOverlay, overlayProps, scrollAreaComponent: _scrollAreaComponent, ...props }: ModalProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Modal.d.ts.map