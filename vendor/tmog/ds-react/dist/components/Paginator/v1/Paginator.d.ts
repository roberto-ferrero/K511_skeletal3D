import { ButtonSize } from '../../Button/v1';
export type PaginatorSize = Extract<ButtonSize, "xs" | "sm" | "md">;
export type PaginatorItem = number | "dots";
export type PaginatorProps = {
    value: number;
    total: number;
    onChange: (page: number) => void;
    siblings?: number;
    boundaries?: number;
    size?: PaginatorSize;
    disabled?: boolean;
    className?: string;
    "aria-label"?: string;
};
export declare function getPaginatorItems(total: number, page: number, siblings: number, boundaries: number): PaginatorItem[];
export declare function Paginator({ value, total, onChange, siblings, boundaries, size, disabled, className, "aria-label": ariaLabel, }: PaginatorProps): import("react/jsx-runtime").JSX.Element | null;
//# sourceMappingURL=Paginator.d.ts.map