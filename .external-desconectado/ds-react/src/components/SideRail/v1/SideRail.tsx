import type { HTMLAttributes, ReactNode } from "react";

export type SideRailProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  brand?: ReactNode;
  user?: ReactNode;
  modules?: ReactNode;
  modulesLabel?: ReactNode;
  secondary?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
};

const SideRailStyles = {
  aside: "relative w-16 shrink-0 self-stretch overflow-visible",
  panel:
    "group/rail relative z-40 flex w-16 min-h-full flex-col overflow-hidden border-r border-white/5 bg-gradient-to-b from-[color-mix(in_srgb,var(--color-ground)_92%,white)] to-ground py-4 shadow-[8px_0_28px_-16px_rgba(0,0,0,.7)] transition-[width] duration-300 ease-out hover:w-60",
  sectionLabel:
    "mt-4 shrink-0 whitespace-nowrap px-3.5 font-mono text-2xs tracking-[.2em] text-foreground/40 opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100",
  divider: "mx-3.5 mt-4 h-px shrink-0 bg-white/10",
  nav: "mt-2 flex shrink-0 flex-col gap-0.5 px-2",
  footer: "mt-auto shrink-0 px-2 pt-3",
};

export function SideRail({
  brand,
  user,
  modules,
  modulesLabel,
  secondary,
  footer,
  children,
  className,
  ...props
}: SideRailProps) {
  return (
    <aside {...props} className={`${SideRailStyles.aside} ${className ?? ""}`}>
      <div className={SideRailStyles.panel}>
        {brand}
        {user}
        {(modules != null || secondary != null) && (
          <div className={SideRailStyles.divider} aria-hidden />
        )}
        {modules != null ? (
          <>
            {modulesLabel != null ? (
              <p className={SideRailStyles.sectionLabel}>{modulesLabel}</p>
            ) : null}
            <nav className={SideRailStyles.nav}>{modules}</nav>
          </>
        ) : null}
        {secondary != null ? (
          <>
            <div className={SideRailStyles.divider} aria-hidden />
            <nav className={`${SideRailStyles.nav} mt-3`}>{secondary}</nav>
          </>
        ) : null}
        {children}
        {footer != null ? (
          <div className={SideRailStyles.footer}>{footer}</div>
        ) : null}
      </div>
    </aside>
  );
}
