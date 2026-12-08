import type { ButtonHTMLAttributes, MouseEvent, Ref } from "react";
import {
  Menu as MantineMenu,
  type MenuProps as MantineMenuProps,
  type MenuTargetProps as MantineMenuTargetProps,
  type MenuDropdownProps as MantineMenuDropdownProps,
  type MenuItemProps as MantineMenuItemProps,
  type MenuLabelProps as MantineMenuLabelProps,
  type MenuDividerProps as MantineMenuDividerProps,
} from "@mantine/core";
import { Icon } from "@tmog/icons";
import { Button } from "../../Button";

export type MenuProps = MantineMenuProps;
export type MenuTargetProps = MantineMenuTargetProps;
export type MenuDropdownProps = MantineMenuDropdownProps;
export type MenuItemProps = MantineMenuItemProps &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    keyof MantineMenuItemProps | "color"
  > & { icon?: string };
export type MenuLabelProps = MantineMenuLabelProps;
export type MenuDividerProps = MantineMenuDividerProps;

const MenuStyles = {
  // Modal-like surface: rounded with a primary (blue) border, matching `Modal`.
  // `background` token is translucent in the dark theme (rgba(0,0,0,0.9)), which
  // lets the page show through. Stack a second layer of the same token to
  // composite to ~fully opaque while staying theme-aware.
  dropdown:
    "absolute data-[fixed]:fixed !bg-background !bg-[image:linear-gradient(var(--color-background),var(--color-background))] !border-2 !border-primary !rounded-xl !shadow-md p-xs",
  // Center the icon+label group in the row; Mantine's itemLabel is `flex: 1`,
  // which otherwise stretches the label and pushes the pair off-center.
  item: "font-sans flex w-full items-center justify-center gap-xs !rounded-sm px-sm py-xs enabled:cursor-pointer transition-colors hover:!bg-transparent",
  itemSection: "flex items-center justify-center shrink-0 !me-0",
  itemLabel: "leading-none flex items-center !flex-none",
  // Default text + hover color, omitted when the consumer sets `color` so
  // Mantine's color (e.g. danger "red") is not overridden. Hover/active
  // color only applies when the item is enabled.
  itemColor:
    "text-foreground enabled:hover:!text-secondary enabled:active:!text-secondary",
  label: "font-sans text-foreground/60 text-sm px-sm py-xxs",
  divider: "!border-foreground/20",
  target: "inline-flex items-center justify-center",
};

export function Menu({ shadow = "md", ...props }: MenuProps) {
  return <MantineMenu shadow={shadow} {...props} />;
}

export function MenuTarget({ className, ...props }: MenuTargetProps) {
  return (
    <MantineMenu.Target
      {...props}
      className={`${MenuStyles.target}${className ? ` ${className}` : ""}`}
    />
  );
}

export function MenuDropdown({ className, ...props }: MenuDropdownProps) {
  return (
    <MantineMenu.Dropdown
      className={`${MenuStyles.dropdown}${className ? ` ${className}` : ""}`}
      {...props}
    />
  );
}

type MenuItemRootProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
};

function blockDisabledMenuEvent(event: {
  preventDefault: () => void;
  stopPropagation: () => void;
}) {
  event.preventDefault();
  event.stopPropagation();
}

export function MenuItem({
  icon,
  leftSection,
  className,
  classNames,
  disabled,
  onClick,
  onMouseDown,
  onKeyDown,
  closeMenuOnClick,
  "data-disabled": dataDisabled,
  ...props
}: MenuItemProps) {
  const isDisabled = Boolean(disabled || dataDisabled);
  const colorClasses = props.color ? "" : ` ${MenuStyles.itemColor}`;
  return (
    <MantineMenu.Item
      {...props}
      disabled={isDisabled}
      data-disabled={isDisabled || undefined}
      aria-disabled={isDisabled || undefined}
      closeMenuOnClick={isDisabled ? false : closeMenuOnClick}
      onClick={isDisabled ? undefined : onClick}
      onMouseDown={onMouseDown}
      onKeyDown={onKeyDown}
      leftSection={
        leftSection ??
        (icon ? (
          <Icon name={icon} className="block w-4 h-4 shrink-0" />
        ) : undefined)
      }
      className={`${MenuStyles.item}${colorClasses}${className ? ` ${className}` : ""}`}
      classNames={{
        ...classNames,
        itemSection: `${MenuStyles.itemSection}${classNames?.itemSection ? ` ${classNames.itemSection}` : ""}`,
        itemLabel: `${MenuStyles.itemLabel}${classNames?.itemLabel ? ` ${classNames.itemLabel}` : ""}`,
      }}
      renderRoot={(rootProps: MenuItemRootProps) => {
        const {
          className: rootClassName,
          onClick: rootOnClick,
          onMouseDown: rootOnMouseDown,
          onKeyDown: rootOnKeyDown,
          disabled: rootDisabled,
          children,
          ref,
          type,
          ...rootRest
        } = rootProps;
        return (
          <Button
            {...rootRest}
            ref={ref}
            type={type ?? "button"}
            appearance="plain"
            disabled={isDisabled || Boolean(rootDisabled)}
            className={rootClassName}
            onClick={
              isDisabled
                ? blockDisabledMenuEvent
                : (rootOnClick as MenuItemRootProps["onClick"])
            }
            onMouseDown={
              isDisabled
                ? (event: MouseEvent<HTMLButtonElement>) => {
                    blockDisabledMenuEvent(event);
                  }
                : (rootOnMouseDown as MenuItemRootProps["onMouseDown"])
            }
            onKeyDown={
              isDisabled
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      blockDisabledMenuEvent(event);
                    }
                  }
                : (rootOnKeyDown as MenuItemRootProps["onKeyDown"])
            }
          >
            {children}
          </Button>
        );
      }}
    />
  );
}

export function MenuLabel({ className, ...props }: MenuLabelProps) {
  return (
    <MantineMenu.Label
      className={`${MenuStyles.label}${className ? ` ${className}` : ""}`}
      {...props}
    />
  );
}

export function MenuDivider({ className, ...props }: MenuDividerProps) {
  return (
    <MantineMenu.Divider
      className={`${MenuStyles.divider}${className ? ` ${className}` : ""}`}
      {...props}
    />
  );
}
