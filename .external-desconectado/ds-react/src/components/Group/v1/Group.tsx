import React from "react";
import { buildGapClasses, type ResponsiveGap } from "../../shared/breakpoints";

export type GroupAlign = "start" | "center" | "end" | "stretch";
export type GroupJustify = "start" | "center" | "end" | "between";

export type GroupProps<T extends React.ElementType = "div"> = {
  as?: T;
  gap?: ResponsiveGap;
  align?: GroupAlign;
  justify?: GroupJustify;
  wrap?: boolean;
  children?: React.ReactNode;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;

const GroupStyles = {
  align: {
    start: "items-start",
    center: "items-center",
    end: "items-end",
    stretch: "items-stretch",
  },
  justify: {
    start: "justify-start",
    center: "justify-center",
    end: "justify-end",
    between: "justify-between",
  },
};

export function Group<T extends React.ElementType = "div">({
  as,
  gap = "md",
  align = "start",
  justify = "start",
  wrap = false,
  children,
  className,
  ...props
}: GroupProps<T>) {
  const Component = (as ?? "div") as React.ElementType;
  const wrapClass = wrap ? "flex-wrap" : "flex-nowrap";
  return (
    <Component
      className={`flex flex-row ${buildGapClasses(gap)} ${GroupStyles.align[align]} ${GroupStyles.justify[justify]} ${wrapClass}${className ? ` ${className}` : ""}`}
      {...props}
    >
      {children}
    </Component>
  );
}
