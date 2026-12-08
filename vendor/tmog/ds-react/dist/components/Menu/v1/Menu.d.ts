import { ButtonHTMLAttributes } from 'react';
import { MenuProps as MantineMenuProps, MenuTargetProps as MantineMenuTargetProps, MenuDropdownProps as MantineMenuDropdownProps, MenuItemProps as MantineMenuItemProps, MenuLabelProps as MantineMenuLabelProps, MenuDividerProps as MantineMenuDividerProps } from '@mantine/core';
export type MenuProps = MantineMenuProps;
export type MenuTargetProps = MantineMenuTargetProps;
export type MenuDropdownProps = MantineMenuDropdownProps;
export type MenuItemProps = MantineMenuItemProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MantineMenuItemProps | "color"> & {
    icon?: string;
};
export type MenuLabelProps = MantineMenuLabelProps;
export type MenuDividerProps = MantineMenuDividerProps;
export declare function Menu({ shadow, ...props }: MenuProps): import("react/jsx-runtime").JSX.Element;
export declare function MenuTarget({ className, ...props }: MenuTargetProps): import("react/jsx-runtime").JSX.Element;
export declare function MenuDropdown({ className, ...props }: MenuDropdownProps): import("react/jsx-runtime").JSX.Element;
export declare function MenuItem({ icon, leftSection, className, classNames, disabled, onClick, onMouseDown, onKeyDown, closeMenuOnClick, "data-disabled": dataDisabled, ...props }: MenuItemProps): import("react/jsx-runtime").JSX.Element;
export declare function MenuLabel({ className, ...props }: MenuLabelProps): import("react/jsx-runtime").JSX.Element;
export declare function MenuDivider({ className, ...props }: MenuDividerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Menu.d.ts.map