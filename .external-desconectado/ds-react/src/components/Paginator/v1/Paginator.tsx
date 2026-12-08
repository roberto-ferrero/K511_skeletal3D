import { Icon } from "@tmog/icons";
import { Button, type ButtonSize } from "../../Button/v1";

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

const PaginatorStyles = {
  root: "inline-flex items-center gap-xs",
  dots: "px-xxs font-sans text-xs text-primary/40 select-none",
  endSlot: "relative inline-flex items-center justify-center",
  endSizer: "invisible select-none",
  endIcon: {
    xs: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3",
    sm: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3",
    md: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5",
  },
};

export function getPaginatorItems(
  total: number,
  page: number,
  siblings: number,
  boundaries: number,
): PaginatorItem[] {
  const pages = Math.max(0, Math.floor(total));
  if (pages <= 0) return [];

  const siblingCount = Math.max(0, siblings);
  const boundaryCount = Math.max(0, boundaries);
  const visibleCount = siblingCount * 2 + 3 + boundaryCount * 2;

  if (visibleCount >= pages) {
    return range(1, pages);
  }

  const current = clamp(page, 1, pages);
  const leftSibling = Math.max(current - siblingCount, boundaryCount);
  const rightSibling = Math.min(current + siblingCount, pages - boundaryCount);
  const showLeftDots = leftSibling > boundaryCount + 2;
  const showRightDots = rightSibling < pages - boundaryCount - 1;

  if (!showLeftDots && showRightDots) {
    const leftCount = siblingCount * 2 + boundaryCount + 2;
    return [
      ...range(1, leftCount),
      "dots",
      ...range(pages - boundaryCount + 1, pages),
    ];
  }

  if (showLeftDots && !showRightDots) {
    const rightCount = siblingCount * 2 + boundaryCount + 2;
    return [
      ...range(1, boundaryCount),
      "dots",
      ...range(pages - rightCount + 1, pages),
    ];
  }

  return [
    ...range(1, boundaryCount),
    "dots",
    ...range(leftSibling, rightSibling),
    "dots",
    ...range(pages - boundaryCount + 1, pages),
  ];
}

export function Paginator({
  value,
  total,
  onChange,
  siblings = 1,
  boundaries = 1,
  size = "xs",
  disabled = false,
  className,
  "aria-label": ariaLabel = "Pagination",
}: PaginatorProps) {
  const items = getPaginatorItems(total, value, siblings, boundaries);
  if (items.length === 0) return null;

  const pages = Math.max(1, Math.floor(total));
  const current = clamp(value, 1, pages);

  return (
    <nav
      aria-label={ariaLabel}
      className={`${PaginatorStyles.root}${className ? ` ${className}` : ""}`}
    >
      <EndButton
        direction="prev"
        size={size}
        disabled={disabled || current <= 1}
        onClick={() => onChange(current - 1)}
      />
      {items.map((item, index) =>
        item === "dots" ? (
          <span
            key={`dots-${index}`}
            className={PaginatorStyles.dots}
            aria-hidden
          >
            …
          </span>
        ) : (
          <PageButton
            key={item}
            page={item}
            size={size}
            current={item === current}
            disabled={disabled}
            onChange={onChange}
          />
        ),
      )}
      <EndButton
        direction="next"
        size={size}
        disabled={disabled || current >= pages}
        onClick={() => onChange(current + 1)}
      />
    </nav>
  );
}

function EndButton({
  direction,
  size,
  disabled,
  onClick,
}: {
  direction: "prev" | "next";
  size: PaginatorSize;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size={size}
      variant="default"
      aria-label={direction === "prev" ? "Previous page" : "Next page"}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={PaginatorStyles.endSlot}>
        <span className={PaginatorStyles.endSizer} aria-hidden>
          8
        </span>
        <Icon
          name={direction === "prev" ? "chevron-left" : "chevron-right"}
          className={PaginatorStyles.endIcon[size]}
          aria-hidden
        />
      </span>
    </Button>
  );
}

function PageButton({
  page,
  size,
  current,
  disabled,
  onChange,
}: {
  page: number;
  size: PaginatorSize;
  current: boolean;
  disabled: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <Button
      type="button"
      size={size}
      variant={current ? "primary" : "default"}
      aria-current={current ? "page" : undefined}
      aria-label={`Page ${page}`}
      disabled={disabled}
      onClick={() => {
        if (!current) onChange(page);
      }}
    >
      {page}
    </Button>
  );
}

function range(start: number, end: number): number[] {
  if (end < start) return [];
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
