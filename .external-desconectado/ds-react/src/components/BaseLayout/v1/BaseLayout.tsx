import React from "react";

export type BaseLayoutHeaderProps = { children: React.ReactNode };
export function BaseLayoutHeader({ children }: BaseLayoutHeaderProps) {
  return <>{children}</>;
}

export type BaseLayoutToolbarProps = { children: React.ReactNode };
export function BaseLayoutToolbar({ children }: BaseLayoutToolbarProps) {
  return <>{children}</>;
}

export type BaseLayoutLeftBarProps = { children: React.ReactNode };
export function BaseLayoutLeftBar({ children }: BaseLayoutLeftBarProps) {
  return <>{children}</>;
}

export type BaseLayoutRightBarProps = { children: React.ReactNode };
export function BaseLayoutRightBar({ children }: BaseLayoutRightBarProps) {
  return <>{children}</>;
}

export type BaseLayoutProps = {
  children: React.ReactNode;
  leftBarWidth?: string;
  rightBarWidth?: string;
  className?: string;
};

export function BaseLayout({
  children,
  leftBarWidth = "max-content",
  rightBarWidth = "max-content",
  className,
}: BaseLayoutProps) {
  let header: React.ReactNode = null;
  let toolbar: React.ReactNode = null;
  let leftBar: React.ReactNode = null;
  let rightBar: React.ReactNode = null;
  const rest: React.ReactNode[] = [];

  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ children: React.ReactNode }>(child)) {
      if (child.type === BaseLayoutHeader) {
        header = child.props.children;
        return;
      }
      if (child.type === BaseLayoutToolbar) {
        toolbar = child.props.children;
        return;
      }
      if (child.type === BaseLayoutLeftBar) {
        leftBar = child.props.children;
        return;
      }
      if (child.type === BaseLayoutRightBar) {
        rightBar = child.props.children;
        return;
      }
    }
    rest.push(child);
  });

  const hasHeader = header != null;
  const hasLeft = leftBar != null;
  const hasRight = rightBar != null;
  const hasToolbar = toolbar != null;

  const cols = `${hasLeft ? leftBarWidth : "0"} 1fr ${hasRight ? rightBarWidth : "0"}`;
  const rows = [hasHeader && "auto", hasToolbar && "auto", "1fr"]
    .filter(Boolean)
    .join(" ");
  const areas = [
    hasHeader && '"header header header"',
    hasToolbar && '"left topbar right"',
    '"left main right"',
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={["grid h-screen overflow-hidden text-foreground", className]
        .filter(Boolean)
        .join(" ")}
      style={{
        gridTemplateColumns: cols,
        gridTemplateRows: rows,
        gridTemplateAreas: areas,
      }}
    >
      {hasHeader && <div style={{ gridArea: "header" }}>{header}</div>}
      {hasLeft && (
        <aside
          style={{ gridArea: "left" }}
          className="overflow-y-auto"
          aria-label="Left sidebar"
        >
          {leftBar}
        </aside>
      )}
      {hasToolbar && <div style={{ gridArea: "topbar" }}>{toolbar}</div>}
      <main style={{ gridArea: "main" }} className="overflow-y-auto min-w-0">
        {rest}
      </main>
      {hasRight && (
        <aside
          style={{ gridArea: "right" }}
          className="overflow-y-auto overflow-x-hidden"
          aria-label="Right sidebar"
        >
          {rightBar}
        </aside>
      )}
    </div>
  );
}
