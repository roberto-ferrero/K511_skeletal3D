import {
  Drawer as MantineDrawer,
  type DrawerProps as MantineDrawerProps,
} from "@mantine/core";
import { ActionIcon } from "../../ActionIcon/v1";
import styles from "./Drawer.module.css";

export type DrawerSize = "sm" | "md" | "lg";
export type DrawerPosition = "left" | "right" | "top" | "bottom";
export type DrawerVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

const mantineSizeMap: Record<DrawerSize, string> = {
  sm: "sm",
  md: "md",
  lg: "lg",
};

export type DrawerProps = Omit<MantineDrawerProps, "size" | "variant"> & {
  size?: DrawerSize;
  variant?: DrawerVariant;
  position?: DrawerPosition;
};

const DrawerStyles = {
  inner: "left-0 right-0",
  content: "bg-background p-0",
  header:
    "bg-transparent border-b mx-0 px-lg py-md h-auto min-h-auto flex items-center gap-sm",
  title: "font-sans font-bold text-lg leading-xl text-foreground",
  body: "font-sans text-foreground mx-0 px-lg py-md",
  positions: {
    left: "rounded-r-xl border-y border-r",
    right: "rounded-l-xl border-y border-l",
    top: "rounded-b-xl border-x border-b",
    bottom: "rounded-t-xl border-x border-t",
  },
  colors: {
    default: "border-primary/30",
    primary: "border-primary",
    secondary: "border-secondary",
    danger: "border-danger",
    positive: "border-positive",
    accent: "border-accent",
  },
};

export function Drawer({
  size = "md",
  variant = "default",
  position = "right",
  title,
  children,
  opened,
  onClose,
  withCloseButton = true,
  closeButtonProps,
  withOverlay = true,
  overlayProps,
  ...props
}: DrawerProps) {
  const hasHeader = !!title || withCloseButton;
  const closeAriaLabel = closeButtonProps?.["aria-label"] ?? "Close";

  return (
    <MantineDrawer.Root
      size={mantineSizeMap[size]}
      position={position}
      opened={opened}
      onClose={onClose}
      classNames={{
        inner: DrawerStyles.inner,
        content: `${styles.content} ${DrawerStyles.content} ${DrawerStyles.positions[position]} ${DrawerStyles.colors[variant]}`,
        header: `${styles.header} ${DrawerStyles.header} ${DrawerStyles.colors[variant]}`,
        title: `${styles.title} ${DrawerStyles.title}`,
        body: `${styles.body} ${DrawerStyles.body}`,
      }}
      {...props}
    >
      {withOverlay && <MantineDrawer.Overlay {...overlayProps} />}
      <MantineDrawer.Content>
        {hasHeader && (
          <MantineDrawer.Header>
            {title && <MantineDrawer.Title>{title}</MantineDrawer.Title>}
            {withCloseButton && (
              <span className="ms-auto">
                <ActionIcon
                  icon="x"
                  variant="default"
                  buttonType="default"
                  aria-label={closeAriaLabel}
                  disabled={closeButtonProps?.disabled}
                  onClick={(event) => {
                    closeButtonProps?.onClick?.(event);
                    onClose();
                  }}
                />
              </span>
            )}
          </MantineDrawer.Header>
        )}
        <MantineDrawer.Body>{children}</MantineDrawer.Body>
      </MantineDrawer.Content>
    </MantineDrawer.Root>
  );
}
