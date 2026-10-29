# PanelHeader

Every editor panel must render the shared PanelHeader from @k511/ds as its first
child, above navigation, action buttons and content. Use it for new panels instead
of adding an individually styled heading. It applies in scene editing, isolated
asset editing, contextual editing and auxiliary composer views.

## Appearance and API

| Prop     | Default  | Purpose                                                    |
| -------- | -------- | ---------------------------------------------------------- |
| title    | required | Localized title, optionally with an existing DS icon       |
| level    | 2        | Semantic heading level: 2 for panels, 3 for nested panels  |
| children | omitted  | Optional status on the right, such as Provisional or Ready |

The header inherits the current font family and uses a white 13 px title at
weight 650. Its background mixes 14% of the existing primary blue token with the
ground token. A subtle blue bottom border separates it from the body. All panels
share this rule, including provisional Timeline players; provisional buttons
keep their purple accent. An embedded entity name follows the lab naming
convention: asset names are green and instance names white. The surrounding
panel title remains white.

## Layout convention

```tsx
<section className="lab-panel hierarchy-panel">
  <PanelHeader title={t("instancesIn", { name: contextName })} />
  <div className="panel-body hierarchy-body">
    {/* Actions first, followed by the hierarchy/content. */}
  </div>
</section>
```

The panel is a column with zero outer padding. Padding and scrolling belong to
the body so the header remains at the top while that content scrolls. The header
never shrinks, owns no interaction state and does not alter document history.
Keep ordinary inspector field groups subordinate to the Inspector panel heading.
Application and dialog titles retain their existing shell components.

The library body retains its own preview/list sizing, including a compact preview
at small heights. The shared divider continues to resize the entire panel, header
included. Viewport navigation and transform tools sit below its title strip.

## Verification

Browser checks cover common computed colors and white title text, header-first
layout, library minimum height, context transitions, independent inspector
scrolling, composer panels and Timeline players. Existing workspace, hierarchy,
viewport/inspector, splitter and assembly-workbench regression suites cover the
surrounding interactions; no document schema or command behavior changed.
