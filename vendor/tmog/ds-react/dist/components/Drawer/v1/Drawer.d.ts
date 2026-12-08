import { DrawerProps as MantineDrawerProps } from '@mantine/core';
export type DrawerSize = "sm" | "md" | "lg";
export type DrawerPosition = "left" | "right" | "top" | "bottom";
export type DrawerVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type DrawerProps = Omit<MantineDrawerProps, "size" | "variant"> & {
    size?: DrawerSize;
    variant?: DrawerVariant;
    position?: DrawerPosition;
};
export declare function Drawer({ size, variant, position, title, children, opened, onClose, withCloseButton, closeButtonProps, withOverlay, overlayProps, ...props }: DrawerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Drawer.d.ts.map