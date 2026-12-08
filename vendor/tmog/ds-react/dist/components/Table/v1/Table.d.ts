import { TableProps as MantineTableProps, TableThProps as MantineTableThProps, TableTheadProps as MantineTableTheadProps, TableTfootProps as MantineTableTfootProps, TableTrProps as MantineTableTrProps, TableTdProps as MantineTableTdProps, TableTbodyProps as MantineTableTbodyProps, TableCaptionProps as MantineTableCaptionProps } from '@mantine/core';
export type TableVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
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
export declare function Table({ className, ...props }: TableProps): import("react/jsx-runtime").JSX.Element;
export declare function TableThead({ variant, className, ...props }: TableTheadProps): import("react/jsx-runtime").JSX.Element;
export declare function TableTh({ variant, className, children, ...props }: TableThProps): import("react/jsx-runtime").JSX.Element;
export declare const TableTr: import('react').ForwardRefExoticComponent<Omit<MantineTableTrProps, "variant"> & {
    variant?: TableVariant;
    selected?: boolean;
} & import('react').RefAttributes<HTMLTableRowElement>>;
export declare function TableTd({ variant, className, ...props }: TableTdProps): import("react/jsx-runtime").JSX.Element;
export declare function TableTfoot({ variant, className, ...props }: TableTfootProps): import("react/jsx-runtime").JSX.Element;
export declare function TableTbody(props: TableTbodyProps): import("react/jsx-runtime").JSX.Element;
export declare function TableCaption({ variant, className, ...props }: TableCaptionProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Table.d.ts.map