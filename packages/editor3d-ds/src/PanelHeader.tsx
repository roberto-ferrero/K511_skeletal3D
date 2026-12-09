import type { ReactNode } from "react";
import "./panel-header.css";

export interface PanelHeaderProps {
  title: ReactNode;
  level?: 2 | 3;
  children?: ReactNode;
  /** Shown right after the title, outside the heading (a help button). */
  help?: ReactNode;
}

/** Shared title strip for editor panels; actions and scrolling belong below it. */
export function PanelHeader({
  title,
  level = 2,
  children,
  help,
}: PanelHeaderProps) {
  const Heading = level === 3 ? "h3" : "h2";
  const heading = <Heading className="k511-panel-title">{title}</Heading>;
  return (
    <header className="k511-panel-header">
      {help ? (
        <div className="k511-panel-heading">
          {heading}
          {help}
        </div>
      ) : (
        heading
      )}
      {children && <div className="k511-panel-status">{children}</div>}
    </header>
  );
}
