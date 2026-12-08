import type { HTMLAttributes } from "react";
import styles from "./Code.module.css";

export type CodeProps = Omit<HTMLAttributes<HTMLElement>, "color"> & {
  block?: boolean;
  className?: string;
};

const base = "font-mono text-sm text-foreground bg-ghost rounded-md";

export function Code({
  block = false,
  className,
  children,
  ...props
}: CodeProps) {
  if (block) {
    return (
      <pre
        tabIndex={0}
        className={`${base} block w-full overflow-x-auto whitespace-pre px-md py-sm leading-md m-0 ${styles.root} ${className ?? ""}`}
        {...props}
      >
        {children}
      </pre>
    );
  }
  return (
    <code
      className={`${base} px-xs py-xxs leading-none ${styles.root} ${className ?? ""}`}
      {...props}
    >
      {children}
    </code>
  );
}
