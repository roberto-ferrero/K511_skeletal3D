import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./vertical-split.css";

export interface VerticalSplitProps {
  first: ReactNode;
  second: ReactNode;
  label: string;
  className?: string;
  initialRatio?: number;
  minFirst?: number;
  minSecond?: number;
}
/** Session-local layout; changing the split never mutates an editor document. */
export function VerticalSplit({
  first,
  second,
  label,
  className = "",
  initialRatio = 0.68,
  minFirst = 280,
  minSecond = 120,
}: VerticalSplitProps) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const firstId = useId();
  const [height, setHeight] = useState(580);
  const [ratio, setRatio] = useState(initialRatio);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{
    id: number;
    y: number;
    pixels: number;
    ratio: number;
  } | null>(null);
  const available = Math.max(1, height - 8);
  const scale = Math.min(1, available / Math.max(1, minFirst + minSecond));
  const minimum = minFirst * scale,
    maximum = available - minSecond * scale;
  const clamp = (value: number) => Math.max(minimum, Math.min(maximum, value));
  const pixels = clamp(ratio * available);
  function finish(cancel = false) {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    if (cancel) setRatio(current.ratio);
    setDragging(false);
    if (handle.current?.hasPointerCapture(current.id))
      handle.current.releasePointerCapture(current.id);
  }
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const measure = () => {
      const next = element.getBoundingClientRect().height;
      if (next > 0) setHeight(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const cancel = () => finish(true);
    window.addEventListener("blur", cancel);
    return () => window.removeEventListener("blur", cancel);
  }, []);
  return (
    <div
      ref={host}
      className={`vertical-split ${className}`}
      style={{ gridTemplateRows: `${pixels}px 8px minmax(0, 1fr)` }}
    >
      <div id={firstId} className="vertical-split-pane">
        {first}
      </div>
      <div
        ref={handle}
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-controls={firstId}
        aria-valuemin={Math.round((minimum / available) * 100)}
        aria-valuemax={Math.round((maximum / available) * 100)}
        aria-valuenow={Math.round((pixels / available) * 100)}
        className="vertical-split-handle"
        data-dragging={dragging || undefined}
        onPointerDown={(event) => {
          if (event.button !== 0 || drag.current) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            y: event.clientY,
            pixels,
            ratio,
          };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const current = drag.current;
          if (current?.id === event.pointerId)
            setRatio(
              clamp(current.pixels + event.clientY - current.y) / available,
            );
        }}
        onPointerUp={(event) => {
          if (drag.current?.id === event.pointerId) finish();
        }}
        onPointerCancel={(event) => {
          if (drag.current?.id === event.pointerId) finish(true);
        }}
        onLostPointerCapture={() => finish(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && drag.current) {
            event.preventDefault();
            finish(true);
            return;
          }
          const next =
            event.key === "ArrowUp"
              ? pixels - 16
              : event.key === "ArrowDown"
                ? pixels + 16
                : event.key === "Home"
                  ? minimum
                  : event.key === "End"
                    ? maximum
                    : null;
          if (next !== null) {
            event.preventDefault();
            setRatio(clamp(next) / available);
          }
        }}
      >
        <span aria-hidden="true" />
      </div>
      <div className="vertical-split-pane">{second}</div>
    </div>
  );
}
