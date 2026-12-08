import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

type FieldLabelOwnProps<E extends ElementType = "p"> = {
  as?: E;
  children: ReactNode;
  className?: string;
};

export type FieldLabelProps<E extends ElementType = "p"> =
  FieldLabelOwnProps<E> &
    Omit<ComponentPropsWithoutRef<E>, keyof FieldLabelOwnProps<E>>;

const FieldLabelStyles = {
  root: "font-mono text-2xs uppercase tracking-ultra text-foreground/70 mb-0",
};

export function FieldLabel<E extends ElementType = "p">({
  as,
  children,
  className,
  ...props
}: FieldLabelProps<E>) {
  const Comp = as ?? ("p" as ElementType);
  return (
    <Comp
      className={[FieldLabelStyles.root, className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </Comp>
  );
}
