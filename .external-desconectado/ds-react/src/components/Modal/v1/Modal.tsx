import {
  Modal as MantineModal,
  type ModalProps as MantineModalProps,
} from "@mantine/core";
import type { ReactNode } from "react";
import { ActionIcon } from "../../ActionIcon/v1";
import { IconBox, type IconBoxVariant } from "../../IconBox/v1";
import styles from "./Modal.module.css";

export type ModalSize = "sm" | "md" | "lg";
export type ModalVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

const mantineSizeMap: Record<ModalSize, string> = {
  sm: "sm",
  md: "md",
  lg: "lg",
};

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

const ModalStyles = {
  content: "bg-background rounded-xl border p-0",
  header:
    "bg-transparent mx-0 px-md py-lg h-auto min-h-auto flex items-center gap-sm",
  title:
    "font-sans font-semibold uppercase tracking-widest text-xs text-foreground",
  close: "ml-auto flex shrink-0 items-center gap-xs",
  body: "font-sans text-foreground mx-0 px-md py-lg",
  actions: "flex items-center gap-sm px-md pb-lg",
  colors: {
    default: "border-primary/30",
    primary: "border-primary/30",
    secondary: "border-secondary/30",
    danger: "border-danger/30",
    positive: "border-positive/30",
    accent: "border-accent/30",
  },
};

const iconVariant: Record<ModalVariant, IconBoxVariant> = {
  default: "primary",
  primary: "primary",
  secondary: "secondary",
  danger: "danger",
  positive: "positive",
  accent: "accent",
};

const iconWellBg: Record<ModalVariant, string> = {
  default: "bg-primary/10",
  primary: "bg-primary/10",
  secondary: "bg-secondary/10",
  danger: "bg-danger/10",
  positive: "bg-positive/10",
  accent: "bg-accent/10",
};

export function Modal({
  size = "md",
  variant = "default",
  icon,
  actions,
  headerActions,
  headerDivider = true,
  title,
  children,
  opened,
  onClose,
  withCloseButton = true,
  closeButtonProps,
  withOverlay = true,
  overlayProps,
  scrollAreaComponent: _scrollAreaComponent,
  ...props
}: ModalProps) {
  const hasHeader = !!title || !!icon || !!headerActions || withCloseButton;
  const closeAriaLabel = closeButtonProps?.["aria-label"] ?? "Close";
  const variantBorder = ModalStyles.colors[variant];

  return (
    <MantineModal.Root
      size={mantineSizeMap[size]}
      opened={opened}
      onClose={onClose}
      classNames={{
        content: `${styles.content} ${ModalStyles.content} ${variantBorder}`,
        header: `${styles.header} ${ModalStyles.header}${headerDivider ? " border-b" : ""} ${variantBorder}`,
        title: `${styles.title} ${ModalStyles.title}`,
        body: `${styles.body} ${ModalStyles.body}`,
      }}
      {...props}
    >
      {withOverlay && <MantineModal.Overlay {...overlayProps} />}
      <MantineModal.Content>
        {hasHeader && (
          <MantineModal.Header>
            {icon && (
              <IconBox
                icon={icon}
                type="round"
                size="sm"
                variant={iconVariant[variant]}
                className={iconWellBg[variant]}
              />
            )}
            {title && <MantineModal.Title>{title}</MantineModal.Title>}
            {(headerActions || withCloseButton) && (
              <span className={ModalStyles.close}>
                {headerActions}
                {withCloseButton && (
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
                )}
              </span>
            )}
          </MantineModal.Header>
        )}
        <MantineModal.Body>{children}</MantineModal.Body>
        {actions ? (
          <div className={`${styles.actions} ${ModalStyles.actions}`}>
            {actions}
          </div>
        ) : null}
      </MantineModal.Content>
    </MantineModal.Root>
  );
}
