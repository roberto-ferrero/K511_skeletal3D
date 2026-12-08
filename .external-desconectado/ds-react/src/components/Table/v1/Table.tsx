import { forwardRef } from "react";
import {
  Table as MantineTable,
  type TableProps as MantineTableProps,
  type TableThProps as MantineTableThProps,
  type TableTheadProps as MantineTableTheadProps,
  type TableTfootProps as MantineTableTfootProps,
  type TableTrProps as MantineTableTrProps,
  type TableTdProps as MantineTableTdProps,
  type TableTbodyProps as MantineTableTbodyProps,
  type TableCaptionProps as MantineTableCaptionProps,
} from "@mantine/core";
import table from "./Table.module.css";

export type TableVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type TableProps = Omit<MantineTableProps, "variant" | "color">;

export type TableTheadProps = Omit<MantineTableTheadProps, "variant"> & {
  variant?: TableVariant;
};
export type TableTbodyProps = Omit<MantineTableTbodyProps, "variant">;
export type TableTfootProps = Omit<MantineTableTfootProps, "variant"> & {
  variant?: TableVariant;
};
export type TableTrProps = Omit<MantineTableTrProps, "variant"> & {
  variant?: TableVariant;
  selected?: boolean;
};
export type TableThProps = Omit<MantineTableThProps, "variant"> & {
  variant?: TableVariant;
};
export type TableTdProps = Omit<MantineTableTdProps, "variant"> & {
  variant?: TableVariant;
};
export type TableCaptionProps = Omit<MantineTableCaptionProps, "variant"> & {
  variant?: TableVariant;
};

const TableStyles = {
  root: "font-sans text-foreground w-full",
  thead: "border-0",
  tfoot: "border-0",
  th: "border-0 p-0 font-semibold uppercase tracking-widest text-xs",
  thWrapper: "block px-md py-sm",
  tr: "border-b border-primary/5",
  td: "px-md py-md text-sm font-medium not-italic",
  caption: "text-xs uppercase tracking-widest px-md py-sm",
  colors: {
    default: {
      th: "text-primary-muted",
      td: "text-foreground",
    },
    primary: {
      th: "text-primary",
      td: "text-primary",
    },
    secondary: {
      th: "text-secondary",
      td: "text-secondary",
    },
    danger: {
      th: "text-danger",
      td: "text-danger",
    },
    positive: {
      th: "text-positive",
      td: "text-positive",
    },
    accent: {
      th: "text-accent",
      td: "text-accent",
    },
  },
};

export function Table({ className = "", ...props }: TableProps) {
  return (
    <MantineTable
      className={`${table.root} ${TableStyles.root} ${className}`}
      {...props}
    />
  );
}

export function TableThead({
  variant = "default",
  className = "",
  ...props
}: TableTheadProps) {
  return (
    <MantineTable.Thead
      data-tmog-variant={variant}
      className={`${TableStyles.thead} ${className}`}
      {...props}
    />
  );
}

export function TableTh({
  variant = "default",
  className = "",
  children,
  ...props
}: TableThProps) {
  return (
    <MantineTable.Th className={`${TableStyles.th} ${className}`} {...props}>
      <span
        className={`${TableStyles.thWrapper} ${TableStyles.colors[variant].th}`}
      >
        {children}
      </span>
    </MantineTable.Th>
  );
}

export const TableTr = forwardRef<HTMLTableRowElement, TableTrProps>(
  function TableTr(
    { variant = "default", selected = false, className = "", ...props },
    ref,
  ) {
    return (
      <MantineTable.Tr
        ref={ref}
        {...props}
        data-tmog-variant={variant}
        data-selected={selected || undefined}
        aria-selected={selected || undefined}
        className={`${TableStyles.tr} ${className}`}
      />
    );
  },
);

export function TableTd({
  variant = "default",
  className = "",
  ...props
}: TableTdProps) {
  return (
    <MantineTable.Td
      className={`${TableStyles.colors[variant].td} ${TableStyles.td} ${className}`}
      {...props}
    />
  );
}

export function TableTfoot({
  variant = "default",
  className = "",
  ...props
}: TableTfootProps) {
  return (
    <MantineTable.Tfoot
      data-tmog-variant={variant}
      className={`${TableStyles.tfoot} ${className}`}
      {...props}
    />
  );
}

export function TableTbody(props: TableTbodyProps) {
  return <MantineTable.Tbody {...props} />;
}

export function TableCaption({
  variant = "default",
  className = "",
  ...props
}: TableCaptionProps) {
  return (
    <MantineTable.Caption
      className={`${TableStyles.caption} ${className} ${TableStyles.colors[variant].th}`}
      {...props}
    />
  );
}
