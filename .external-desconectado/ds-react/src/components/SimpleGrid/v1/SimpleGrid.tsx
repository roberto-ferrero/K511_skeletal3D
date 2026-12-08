import React from "react";
import {
  buildColGapClasses,
  buildRowGapClasses,
  buildColsClasses,
  buildContainerColsClasses,
  type ResponsiveGap,
  type ResponsiveNumber,
} from "../../shared/breakpoints";
import styles from "./SimpleGrid.module.css";

export type SimpleGridType = "breakpoint" | "container";

export type SimpleGridProps = {
  cols?: ResponsiveNumber;
  spacing?: ResponsiveGap;
  verticalSpacing?: ResponsiveGap;
  type?: SimpleGridType;
  autoFill?: string;
  autoFit?: string;
  children?: React.ReactNode;
  className?: string;
};

export function SimpleGrid({
  cols = 1,
  spacing = "md",
  verticalSpacing,
  type = "breakpoint",
  autoFill,
  autoFit,
  children,
  className,
}: SimpleGridProps) {
  const gapClasses = [
    buildColGapClasses(spacing),
    buildRowGapClasses(verticalSpacing ?? spacing),
  ].join(" ");

  if (autoFill || autoFit) {
    const autoClass = autoFill ? styles.autoFill : styles.autoFit;
    const minWidth = autoFill ?? autoFit;
    return (
      <div
        className={["grid", autoClass, gapClasses, className ?? ""]
          .filter(Boolean)
          .join(" ")}
        style={{ "--sgrid-min-width": minWidth } as React.CSSProperties}
      >
        {children}
      </div>
    );
  }

  const colsClasses =
    type === "container"
      ? buildContainerColsClasses(cols)
      : buildColsClasses(cols);

  const inner = (
    <div
      className={["grid", colsClasses, gapClasses, className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );

  if (type === "container") {
    return <div className="@container">{inner}</div>;
  }

  return inner;
}
