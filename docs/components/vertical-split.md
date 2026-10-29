# VerticalSplit

A generic two-pane vertical layout in @k511/ds. The horizontal separator moves
vertically to redistribute the available height. It has no editor/document
semantics and adds no dependencies.

## Contract

| Prop           | Default  | Purpose                                  |
| -------------- | -------- | ---------------------------------------- |
| first / second | required | Pane content                             |
| label          | required | Localized accessible separator name      |
| initialRatio   | 0.68     | Initial share assigned to the first pane |
| minFirst       | 280 px   | Minimum first-pane height                |
| minSecond      | 120 px   | Minimum second-pane height               |
| className      | empty    | Host layout styling                      |

The parent supplies a finite height. An 8 px separator is excluded from the
available pane height. ResizeObserver tracks the host and clamps the split to
its bounds. If the host cannot fit both minima, they scale down proportionally.
Pane content owns its scrolling. In the lab, a short library uses a 90 px preview
and hides the usage hint so the item list remains usable.

## Interaction and accessibility

- Drag with the primary pointer; pointer capture continues outside the handle.
- Arrow Up/Down changes the first pane by 16 px. Home/End reach its bounds.
- Escape, pointer cancellation, lost capture or window blur cancels an active
  drag and restores its starting ratio. Pointer release keeps the new ratio.
- The focusable separator exposes its orientation, controlled pane and current,
  minimum and maximum percentage. Its focus and active states use DS tokens.
- Additional pointers do not interfere with an active drag. Observers and the
  window listener are removed on unmount.

Sizing is local component state. It survives scene/asset context transitions
while the unified workspace stays mounted. Reload/unmount resets it. Resizing
does not publish an asset, mutate a document or create an undo entry.

## Verification

The component tests cover pointer ownership, bounds, commit/cancel, keyboard
adjustment and blur rollback. Workspace tests cover context transitions and
unchanged document history. Browser verification covers drag resizing, compact
library scrolling, keyboard adjustment and retained sizing in contextual editing.
