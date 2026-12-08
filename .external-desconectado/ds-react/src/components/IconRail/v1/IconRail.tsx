import type { HTMLAttributes, ReactNode } from "react";
import { Panel, type PanelVariant } from "../../Panel";
import { FieldLabel } from "../../FieldLabel";

export type IconRailVariant = PanelVariant;

export type IconRailProps = HTMLAttributes<HTMLElement> & {
  variant?: IconRailVariant;
  /** Main vertical rail buttons. */
  children: ReactNode;
  /** Optional footer cluster (e.g. account / settings buttons). */
  footer?: ReactNode;
  /** Tiny mono label above the footer cluster. */
  footerLabel?: ReactNode;
};

const IconRailStyles = {
  root: "flex w-16 shrink-0 flex-col items-center py-md",
  nav: "flex flex-col items-center gap-xxs",
  footer: "mt-auto flex flex-col items-center gap-xxs",
  footerLabel: "mb-xxs",
};

export function IconRail({
  variant = "primary",
  children,
  footer,
  footerLabel,
  className,
  ...props
}: IconRailProps) {
  return (
    <Panel
      as="aside"
      variant={variant}
      className={[IconRailStyles.root, className].filter(Boolean).join(" ")}
      {...props}
    >
      <nav className={IconRailStyles.nav}>{children}</nav>
      {footer || footerLabel ? (
        <div className={IconRailStyles.footer}>
          {footerLabel ? (
            <FieldLabel className={IconRailStyles.footerLabel}>
              {footerLabel}
            </FieldLabel>
          ) : null}
          {footer}
        </div>
      ) : null}
    </Panel>
  );
}
