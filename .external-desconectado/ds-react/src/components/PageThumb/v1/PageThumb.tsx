import type { HTMLAttributes, ReactNode } from "react";
import { Panel, type PanelVariant } from "../../Panel";

export type PageThumbVariant = PanelVariant;

export type PageThumbProps = HTMLAttributes<HTMLDivElement> & {
  variant?: PageThumbVariant;
  children?: ReactNode;
};

const PageThumbStyles = {
  root: "aspect-[4/3] w-full min-h-0",
};

export function PageThumb({
  variant = "primary",
  className,
  children,
  ...props
}: PageThumbProps) {
  return (
    <Panel
      variant={variant}
      dotted
      className={[PageThumbStyles.root, className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </Panel>
  );
}
