import React from "react";
import {
  buildGapClasses,
  buildColsClasses,
  buildRowGapClasses,
  buildColGapClasses,
  buildContainerColsClasses,
  buildOffsetClasses,
  buildOrderClasses,
  type ResponsiveGap,
  type ResponsiveNumber,
  type ResponsiveBreakpoint,
} from "../../shared/breakpoints";

export type GridJustify =
  | "start"
  | "end"
  | "center"
  | "stretch"
  | "between"
  | "around"
  | "evenly";

export type GridAlign = "start" | "end" | "center" | "stretch";

export type GridColAlign = "start" | "end" | "center" | "stretch";

const GridStyles = {
  justifyContent: {
    start: "justify-start",
    end: "justify-end",
    center: "justify-center",
    stretch: "justify-stretch",
    between: "justify-between",
    around: "justify-around",
    evenly: "justify-evenly",
  },
  align: {
    start: "items-start",
    end: "items-end",
    center: "items-center",
    stretch: "items-stretch",
  },
  colAlign: {
    start: "self-start",
    end: "self-end",
    center: "self-center",
    stretch: "self-stretch",
  },
};

export type GridProps = {
  cols?: ResponsiveNumber;
  gap?: ResponsiveGap;
  rowGap?: ResponsiveGap;
  colGap?: ResponsiveGap;
  justify?: GridJustify;
  align?: GridAlign;
  grow?: boolean;
  containerQuery?: boolean;
  children?: React.ReactNode;
  className?: string;
};

export type GridColSpan = number | "auto" | "full";

export type GridColProps = {
  span?:
    | GridColSpan
    | Partial<Record<"base" | ResponsiveBreakpoint, GridColSpan>>;
  offset?: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>;
  order?: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>;
  align?: GridColAlign;
  children?: React.ReactNode;
  className?: string;
};

function buildSpanClasses(span: GridColProps["span"]): string {
  if (span === undefined) return "";
  if (typeof span === "number") return `col-span-${span}`;
  if (span === "auto") return "col-auto";
  if (span === "full") return "col-span-full";
  return Object.entries(span)
    .map(([bp, s]) => {
      const cls =
        s === "auto"
          ? "col-auto"
          : s === "full"
            ? "col-span-full"
            : `col-span-${s}`;
      return bp === "base" ? cls : `${bp}:${cls}`;
    })
    .join(" ");
}

export function Grid({
  cols = 12,
  gap = "md",
  rowGap,
  colGap,
  justify,
  align,
  grow,
  containerQuery,
  children,
  className,
}: GridProps) {
  const gapClasses =
    rowGap !== undefined || colGap !== undefined
      ? [
          buildColGapClasses(colGap ?? gap),
          buildRowGapClasses(rowGap ?? gap),
        ].join(" ")
      : buildGapClasses(gap);

  const colsClasses = containerQuery
    ? buildContainerColsClasses(cols)
    : buildColsClasses(cols);

  const classes = [
    "grid",
    colsClasses,
    gapClasses,
    grow ? "auto-cols-fr" : "",
    justify ? GridStyles.justifyContent[justify] : "",
    align ? GridStyles.align[align] : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const inner = <div className={classes}>{children}</div>;

  if (containerQuery) {
    return <div className="@container">{inner}</div>;
  }

  return inner;
}

export function GridCol({
  span,
  offset,
  order,
  align,
  children,
  className,
}: GridColProps) {
  const classes = [
    buildSpanClasses(span),
    offset !== undefined ? buildOffsetClasses(offset) : "",
    order !== undefined ? buildOrderClasses(order) : "",
    align ? GridStyles.colAlign[align] : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return <div className={classes || undefined}>{children}</div>;
}
