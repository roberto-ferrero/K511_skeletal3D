# HierarchyTree — generic DS extension

## Component definition

**Location:** `packages/editor3d-ds` (`@k511/ds`).
**Issue:** none assigned. **Status:** implemented in phase 1; additive selection added in phase 3.1; activation, icons and drag/drop added in the GUI refinement.

The existing TMOG Design System exports no generic hierarchy control. This
extension keeps generic interactions separate from scene, asset, bone, and
rigging semantics. It composes `@tmog/react` Button and `@tmog/icons`, with shared
theme tokens. A future upstream DS contribution can move this component without
moving domain code. K511 does not add a direct Mantine replacement.

This document records the DS component workflow's contract, states, composition,
styling, accessibility, and tested use by the scene and assembly composer.

## Props

| Prop          | Type                                              | Meaning                                                                         |
| ------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `nodes`       | readonly HierarchyNode[]                          | Forest of unique stable IDs, labels, and optional children.                     |
| `selectedId`  | string or null                                    | Controlled single selection.                                                    |
| `selectedIds` | readonly string[] (optional)                      | Controlled multiple selection; when supplied, takes precedence over selectedId. |
| `onActivate`  | (id: string) => void (optional)                   | Double-click / Enter activation request.                                        |
| `onDragStart` | (id: string, event: DragEvent) => void (optional) | Host owns payload and allowed operations.                                       |
| `onDrop`      | (id: string, event: DragEvent) => void (optional) | Host validates target and performs domain command.                              |
| `onSelect`    | (id: string, additive?: boolean) => void          | Selection request; no document mutation.                                        |
| `ariaLabel`   | string                                            | Localized name of the tree.                                                     |
| `emptyLabel`  | string                                            | Localized empty-state text.                                                     |

There are no domain IDs, Three.js objects, repository calls, or English strings
inside the component. IDs must be unique across the tree. Nodes may provide an Icon name and an explicit `branch` flag for empty folders.
Nodes also accept optional description text, descriptionLabel for an accessible
source description, and labelClassName / descriptionClassName styling hooks.
The accessible name stays equal to label; secondary text is announced through
aria-description. A native tooltip exposes both full names.
Hosts pass valid
acyclic trees and preserve identity across updates.

## States and interaction

- Empty: localized explanatory text.
- Populated: expanded forest with visible hierarchy levels.
- Selected: controlled highlight; focus and selection remain distinct.
- Collapsed: descendants leave the visible keyboard traversal.
- Focus: one tab stop and a visible outline; no trapping.
- Up/Down: previous/next visible row. Home/End: first/last visible row.
- Right: expand or focus the first child. Left: collapse or focus the parent.
- Space / pointer row click: select. Chevron click: toggle.
- Enter activates when onActivate is supplied, otherwise selects. Double-click
  activates; explicit folder branches toggle instead.
- With selectedIds, Ctrl/Cmd-click or Ctrl/Cmd-Enter/Space requests additive
  selection; the host toggles membership. Other selection requests replace it.
- Renaming/reordering with stable IDs preserves component selection identity.

A flat ARIA tree exposes treeitem role, level, position/set size, selected state,
and expanded state. Decorative icons are hidden from the accessibility tree.
The optional multiple-selection mode exposes aria-multiselectable and each
selected row; single-selection consumers retain their previous behavior.
Drag/drop delegates payload and validation to the host. Shift-range selection,
inline rename, context menus, loading/error models and virtualization are not
implemented by this component yet. Editor reparent validation will remain in
domain commands, not the generic control.

## Styling

One default density with a 28px minimum row height and 12px labels, 16px indentation, shared
foreground/primary tokens, selected fill/border, and visible keyboard focus.
The host owns panel size and scrolling. Labels inherit the host's locale. Both
names truncate with ellipsis inside the row. The primary name is given priority
up to 55% of the available line when a secondary description is present.
The host supplies semantic name colors; the DS has no asset/instance coupling.

## Verification

The component test traverses the hierarchy, selects with Enter/Space, collapses
and expands with arrows, moves to a parent, and verifies a single tab stop.
The laboratory uses the same component and demonstrates selection in its inspector.
Phase 3.1 component tests cover Ctrl-click and keyboard additive selection,
selected ARIA state, and grouping selected objects into an isolated composition.
Browser verification also covers selection, native folder and viewport drops,
double-click activation and nested child rendering. The GUI component tests
exercise the same tree in the library and contextual workspace.
