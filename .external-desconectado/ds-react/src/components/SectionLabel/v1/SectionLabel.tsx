import type { HTMLAttributes, ReactNode } from "react";

export type SectionLabelProps = Omit<
  HTMLAttributes<HTMLParagraphElement>,
  "children"
> & {
  children: ReactNode;
};

const SectionLabelStyles = {
  root: "mb-3 flex items-center gap-2 font-mono text-2xs uppercase tracking-[.2em] text-foreground/40",
  rule: "h-px w-3.5 bg-foreground/40",
};

export function SectionLabel({
  children,
  className,
  ...props
}: SectionLabelProps) {
  return (
    <p {...props} className={`${SectionLabelStyles.root} ${className ?? ""}`}>
      <span className={SectionLabelStyles.rule} aria-hidden />
      {children}
    </p>
  );
}
