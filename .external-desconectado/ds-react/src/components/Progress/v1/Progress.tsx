import {
  useCallback,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Progress as MantineProgress } from "@mantine/core";
import {
  clampPercent,
  ProgressStyles,
  ProgressTrack,
  type ProgressSize,
  type ProgressVariant,
} from "./ProgressTrack";

export type { ProgressSize, ProgressVariant };

type MantineProgressRootProps = ComponentProps<typeof MantineProgress.Root>;

export type ProgressProps = Omit<
  MantineProgressRootProps,
  "variant" | "color" | "size" | "unstyled" | "classNames" | "className"
> & {
  variant?: ProgressVariant;
  size?: ProgressSize;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Drag the track. The percent caption stays hidden unless `showValue` is set. */
  interactive?: boolean;
  /** Show the percent (or `valueLabel`). Defaults to on for a static bar and off when interactive. */
  showValue?: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label?: ReactNode;
  valueLabel?: ReactNode;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  className?: string;
};

const interactiveRoot =
  "group relative w-full cursor-pointer py-xs data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-30";

function clampRange(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function stepPrecision(step: number): number {
  const fraction = String(step).split(".")[1];
  return fraction ? fraction.length : 0;
}

function snapToStep(
  value: number,
  min: number,
  max: number,
  step: number,
): number {
  const snapped = min + Math.round((value - min) / step) * step;
  return Number(clampRange(snapped, min, max).toFixed(stepPrecision(step)));
}

function toPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clampPercent(((value - min) / (max - min)) * 100);
}

export function Progress({
  variant = "default",
  size = "md",
  value: valueProp,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  interactive = false,
  showValue: showValueProp,
  disabled = false,
  indeterminate = false,
  label,
  valueLabel,
  onChange,
  onChangeEnd,
  className,
  ...props
}: ProgressProps) {
  const [uncontrolled, setUncontrolled] = useState(() =>
    clampRange(defaultValue ?? min, min, max),
  );
  const ranged =
    valueProp === undefined ? uncontrolled : clampRange(valueProp, min, max);
  const staticValue = clampPercent(valueProp ?? 0);
  const clamped = interactive ? toPercent(ranged, min, max) : staticValue;
  const fillValue = indeterminate && !interactive ? 40 : clamped;
  const showValue =
    showValueProp ??
    (!interactive &&
      valueLabel !== null &&
      (valueLabel !== undefined || !indeterminate));
  const displayValue = valueLabel ?? `${Math.round(clamped)}%`;
  const showHeader = label != null || showValue;
  const colors = ProgressStyles.colors[variant];
  const currentRef = useRef(ranged);
  currentRef.current = ranged;
  const trackRef = useRef<HTMLDivElement>(null);

  const commit = useCallback(
    (next: number) => {
      const snapped = snapToStep(next, min, max, step);
      currentRef.current = snapped;
      if (valueProp === undefined) setUncontrolled(snapped);
      onChange?.(snapped);
      return snapped;
    },
    [max, min, onChange, step, valueProp],
  );

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return ranged;
      const ratio = (clientX - rect.left) / rect.width;
      return min + Math.min(1, Math.max(0, ratio)) * (max - min);
    },
    [max, min, ranged],
  );

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || disabled || event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    commit(valueFromClientX(event.clientX));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      !interactive ||
      disabled ||
      !event.currentTarget.hasPointerCapture?.(event.pointerId)
    ) {
      return;
    }
    commit(valueFromClientX(event.clientX));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || disabled) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    onChangeEnd?.(currentRef.current);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || disabled) return;
    const jump = step * 10;
    let next: number | undefined;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = ranged + step;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = ranged - step;
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      case "PageUp":
        next = ranged + jump;
        break;
      case "PageDown":
        next = ranged - jump;
        break;
      default:
        return;
    }
    event.preventDefault();
    commit(next);
  };

  const header = showHeader ? (
    <div className={ProgressStyles.header}>
      {label != null ? (
        <span className={`${ProgressStyles.label} ${colors.label}`}>
          {label}
        </span>
      ) : null}
      {showValue ? (
        <span className={`${ProgressStyles.value} ${colors.value}`}>
          {displayValue}
        </span>
      ) : null}
    </div>
  ) : null;

  const track = (
    <ProgressTrack
      variant={variant}
      size={size}
      fillValue={fillValue}
      indeterminate={indeterminate && !interactive}
      role={interactive ? undefined : "progressbar"}
      aria-valuemin={interactive ? undefined : 0}
      aria-valuemax={interactive ? undefined : 100}
      aria-valuenow={interactive || indeterminate ? undefined : staticValue}
      aria-busy={(indeterminate && !interactive) || undefined}
      aria-label={
        interactive ? undefined : typeof label === "string" ? label : undefined
      }
      {...(interactive ? {} : props)}
    />
  );

  if (interactive) {
    return (
      <div
        {...props}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={ranged}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "true" : undefined}
        data-tmog-variant={variant}
        data-tmog-size={size}
        className={`${interactiveRoot} ${className ?? ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        {header}
        <div ref={trackRef} className="w-full">
          {track}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${ProgressStyles.root} ${colors.root} ${className ?? ""}`}
      data-tmog-variant={variant}
      data-tmog-size={size}
      data-indeterminate={indeterminate ? "true" : undefined}
    >
      {header}
      {track}
    </div>
  );
}
