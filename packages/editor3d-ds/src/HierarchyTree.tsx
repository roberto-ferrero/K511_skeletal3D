import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Button } from "@tmog/react";
import { Icon } from "@tmog/icons";
import { TreeIcon, type LocalIconName } from "./TreeIcon";
import "./hierarchy.css";

export interface HierarchyNode {
  id: string;
  label: string;
  labelClassName?: string;
  description?: string;
  descriptionLabel?: string;
  descriptionClassName?: string;
  children?: readonly HierarchyNode[];
  /** A TMOG (Lucide) icon name, or one of K511's own (see TreeIcon). */
  icon?: React.ComponentProps<typeof Icon>["name"] | LocalIconName;
  branch?: boolean;
}
export interface HierarchyTreeProps {
  nodes: readonly HierarchyNode[];
  selectedId: string | null;
  selectedIds?: readonly string[];
  onSelect(id: string, additive?: boolean): void;
  onActivate?(id: string): void;
  onDragStart?(id: string, event: DragEvent<HTMLButtonElement>): void;
  onDrop?(id: string, event: DragEvent<HTMLButtonElement>): void;
  ariaLabel: string;
  emptyLabel: string;
}
/** Single-selection tree. IDs must be unique and stable across updates. */
export function HierarchyTree({
  nodes,
  selectedId,
  selectedIds,
  onSelect,
  onActivate,
  onDragStart,
  onDrop,
  ariaLabel,
  emptyLabel,
}: HierarchyTreeProps) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const rows: {
    node: HierarchyNode;
    parentId: string | null;
    level: number;
  }[] = [];
  function collect(
    items: readonly HierarchyNode[],
    parentId: string | null,
    level: number,
  ) {
    for (const node of items) {
      rows.push({ node, parentId, level });
      if (!collapsed.has(node.id))
        collect(node.children ?? [], node.id, level + 1);
    }
  }
  collect(nodes, null, 1);
  const activeId = rows.some(({ node }) => node.id === focusedId)
    ? focusedId
    : rows.some(({ node }) => node.id === selectedId)
      ? selectedId
      : rows[0]?.node.id;
  function focus(id: string | undefined | null) {
    if (!id) return;
    setFocusedId(id);
    refs.current.get(id)?.focus();
  }
  function toggle(id: string) {
    setCollapsed((before) => {
      const next = new Set(before);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, id: string) {
    const index = rows.findIndex(({ node }) => node.id === id);
    const row = rows[index];
    if (!row) return;
    switch (event.key) {
      case "ArrowDown":
        focus(rows[Math.min(index + 1, rows.length - 1)]?.node.id);
        break;
      case "ArrowUp":
        focus(rows[Math.max(0, index - 1)]?.node.id);
        break;
      case "Home":
        focus(rows[0]?.node.id);
        break;
      case "End":
        focus(rows.at(-1)?.node.id);
        break;
      case "ArrowRight":
        if (row.node.children?.length) {
          if (collapsed.has(id)) toggle(id);
          else focus(row.node.children[0].id);
        }
        break;
      case "ArrowLeft":
        if (row.node.children?.length && !collapsed.has(id)) toggle(id);
        else focus(row.parentId);
        break;
      case "Enter":
        if (row.node.branch) {
          toggle(id);
          break;
        }
        if (onActivate) onActivate(id);
        else
          onSelect(
            id,
            Boolean(selectedIds) && (event.ctrlKey || event.metaKey),
          );
        break;
      case " ":
        onSelect(id, Boolean(selectedIds) && (event.ctrlKey || event.metaKey));
        break;
      default:
        return;
    }
    event.preventDefault();
  }
  // A flat ARIA tree with explicit levels supports virtualization in a future DS release.
  if (!rows.length) return <p className="hierarchy-empty">{emptyLabel}</p>;
  return (
    <div
      role="tree"
      aria-label={ariaLabel}
      aria-multiselectable={selectedIds ? true : undefined}
      className="hierarchy-tree"
    >
      {rows.map(({ node, parentId, level }) => {
        const siblings = rows.filter((row) => row.parentId === parentId);
        const branch = node.branch ?? Boolean(node.children?.length);
        return (
          <Button
            key={node.id}
            appearance="plain"
            role="treeitem"
            aria-label={node.label}
            aria-description={node.descriptionLabel ?? node.description}
            title={
              node.description
                ? `${node.label} · ${node.description}`
                : node.label
            }
            ref={(element) => {
              if (element) refs.current.set(node.id, element);
              else refs.current.delete(node.id);
            }}
            aria-level={level}
            aria-posinset={
              siblings.findIndex((row) => row.node.id === node.id) + 1
            }
            aria-setsize={siblings.length}
            aria-selected={
              selectedIds
                ? selectedIds.includes(node.id)
                : selectedId === node.id
            }
            aria-expanded={branch ? !collapsed.has(node.id) : undefined}
            tabIndex={activeId === node.id ? 0 : -1}
            className="hierarchy-row"
            onDoubleClick={() =>
              node.branch ? toggle(node.id) : onActivate?.(node.id)
            }
            draggable={Boolean(onDragStart)}
            onDragStart={(event) => onDragStart?.(node.id, event)}
            onDragOver={(event) => {
              if (onDrop) event.preventDefault();
            }}
            onDrop={(event) => onDrop?.(node.id, event)}
            style={{ paddingInlineStart: (level - 1) * 16 + 8 }}
            onFocus={() => setFocusedId(node.id)}
            onKeyDown={(event) => key(event, node.id)}
            onClick={(event) => {
              focus(node.id);
              if (
                branch &&
                (event.target as Element).closest("[data-tree-toggle]")
              )
                toggle(node.id);
              else
                onSelect(
                  node.id,
                  Boolean(selectedIds) && (event.ctrlKey || event.metaKey),
                );
            }}
          >
            <span className="hierarchy-label">
              <span
                aria-hidden="true"
                data-tree-toggle={branch ? "true" : undefined}
              >
                <TreeIcon
                  name={
                    branch
                      ? collapsed.has(node.id)
                        ? "chevron-right"
                        : "chevron-down"
                      : (node.icon ?? "box")
                  }
                  className="icon icon-16"
                />
              </span>
              {branch && node.icon && (
                <TreeIcon name={node.icon} className="icon icon-16" />
              )}
              <span
                className={["hierarchy-name", node.labelClassName]
                  .filter(Boolean)
                  .join(" ")}
              >
                {node.label}
              </span>
              {node.description && (
                <>
                  <span className="hierarchy-separator" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={[
                      "hierarchy-description",
                      node.descriptionClassName,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {node.description}
                  </span>
                </>
              )}
            </span>
          </Button>
        );
      })}
    </div>
  );
}
