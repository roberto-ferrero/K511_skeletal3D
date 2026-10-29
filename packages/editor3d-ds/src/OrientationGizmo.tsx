import { Button } from "@tmog/react";
import type { CSSProperties } from "react";
import "./orientation-gizmo.css";
export interface OrientationAxis {
  id: string;
  label: string;
  accessibleLabel: string;
  color: string;
  x: number;
  y: number;
  depth: number;
  positive: boolean;
}
export function OrientationGizmo({
  axes,
  label,
  disabled,
  onActivate,
}: {
  axes: readonly OrientationAxis[];
  label: string;
  disabled?: boolean;
  onActivate(id: string): void;
}) {
  return (
    <div className="orientation-gizmo" role="group" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {axes
          .filter((a) => a.positive)
          .map((a) => (
            <line
              key={a.id}
              x1="50"
              y1="50"
              x2={50 + a.x * 32}
              y2={50 + a.y * 32}
              stroke={a.color}
              strokeWidth="2"
            />
          ))}
      </svg>
      {[...axes]
        .sort((a, b) => a.depth - b.depth)
        .map((a) => (
          <Button
            key={a.id}
            appearance="plain"
            className="orientation-axis"
            disabled={disabled}
            aria-label={a.accessibleLabel}
            title={a.accessibleLabel}
            onClick={() => onActivate(a.id)}
            style={
              {
                left: 50 + a.x * 32 + "%",
                top: 50 + a.y * 32 + "%",
                zIndex: Math.round((a.depth + 1) * 10) + 1,
                "--axis-color": a.color,
                "--axis-fill": a.positive ? a.color : "var(--color-ground)",
              } as CSSProperties
            }
          >
            {a.positive ? a.label : <span aria-hidden="true">·</span>}
          </Button>
        ))}
    </div>
  );
}
