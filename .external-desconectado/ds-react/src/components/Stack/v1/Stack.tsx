import React from "react";
import { buildGapClasses, type ResponsiveGap } from "../../shared/breakpoints";

export type StackAlign = "start" | "center" | "end" | "stretch";
export type StackJustify = "start" | "center" | "end" | "between";

export type StackProps<T extends React.ElementType = "div"> = {
  as?: T;
  gap?: ResponsiveGap;
  align?: StackAlign;
  justify?: StackJustify;
  children?: React.ReactNode;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;

const StackStyles = {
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

export function Stack<T extends React.ElementType = "div">({
  as,
  gap = "md",
  align = "stretch",
  justify = "start",
  children,
  className,
  ...props
}: StackProps<T>) {
  const Component = (as ?? "div") as React.ElementType;
  return (
    <Component
      className={`flex flex-col ${buildGapClasses(gap)} ${StackStyles.align[align]} ${StackStyles.justify[justify]}${className ? ` ${className}` : ""}`}
      {...props}
    >
      {children}
    </Component>
  );
}
