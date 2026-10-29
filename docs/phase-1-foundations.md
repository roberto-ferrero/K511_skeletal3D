# Phase 1: modular foundations

## Implemented boundaries

The domain core accepts plain JSON with schema version 1. Project documents
contain asset definitions, scene occurrences, resource metadata, and authored
configuration. Mesh definitions and assembly definitions form a discriminated
union; an optional rig component turns an assembly into a RiggedAssembly3D.
There is no inheritance from Three.js objects.

The public domain types live in
[model.ts](../packages/editor3d-core/src/model.ts). Project version 1 governs
its nested records; asset and rig records also declare version 1. Asset revision
is an optimistic concurrency counter, distinct from schema version.
Timeline411 payloads retain definition version 0.4.0.

A target is resolved relative to an owning scene instance and its asset:
`(sceneInstanceId, occurrenceIds[], kind, id?)`. Each occurrence ID identifies
an assembly node that references another asset. An address descends through
definition references, not display names or array indexes. The final kind is
root, node, bone, or control. Two uses of the same arm asset therefore have
distinct occurrence paths. A hierarchy parentId does not change definition
ownership or introduce another asset-reference boundary.

Validation rejects duplicate IDs, invalid sibling names, missing parents and
references, parent/dependency cycles, non-finite values, singular scales,
unnormalized quaternions, invalid rig bindings/chains, and unsafe override paths.
Rig ancestry requires positive uniform scale in this initial contract.
Non-JSON values, accessors, sparse arrays and cyclic JavaScript objects fail
before serialization. Parsing returns independent data.

The snapshot envelope and sheet reference are checked in the domain; the
Timeline411 adapter validates the embedded timeline structure when constructing
a consumer. Property-specific override validation/reconciliation and full clip
binding validation belong to phases 3 and 5. These records do not implement
rig solving, clip authoring, or event dispatch.

## Memory and commands

`AssetRepository` and `ResourceRepository` are asynchronous ports with in-memory
implementations. Resource bytes are copied on read/write and kept outside JSON.
Asset publication requires the expected revision, validates the prospective
library, and commits atomically. Competing saves cannot silently replace one
another. These ports can later be backed by persistent storage.

`DocumentStore` validates each command before replacing authored state.
Commands are transient executable objects; only their resulting document is
serializable. Gesture previews start from a fixed baseline, commit as one undo
entry, or cancel without changing history. Reads return copies. Failed updates
leave the last valid state intact, and a no-op does not erase redo history.

Editor selection/mode and runtime players/poses are separate session objects.
Playback does not call document commands and cannot create authored undo entries.
The Three.js adapter applies position, quaternion, and scale without retaining
mutable domain vectors.

## Shared Timeline411 and Design System

The maintained source remains in the connected TMOG checkout:

- `tmog-frontend-react/src/features/timeline/core`
- `tmog-frontend-react/src/features/timeline/view`
- `tmog-frontend-ds/packages/{react,icons,tokens,token-contract}/dist`

K511 owns small forwarding entry points:
`@tmog/timeline411/core` and `@tmog/timeline411/view`.
The core entry does not import the HTML view. Vite and TypeScript resolve
`@timeline411-source/*` through the setup-created source link. Source is not
vendored, forked, or rewritten, and the original Game Editor imports stay intact.

This is a development package boundary, not a registry publication. A future
shared-package release must move ownership once and migrate both consumers
together. The current setup requires the connected checkout and built DS outputs.
The inspected upstream baseline is recorded in the main plan. A moving local
checkout is not an immutable dependency: rerun compatibility checks after
upstream changes.

Vite deduplicates installed dependencies into K511 while resolving real package
paths. Explicit transform settings avoid applying a linked package's relative
tsconfig inheritance from the junction's location. Both consumer boundaries
use the same source. The production lab bundle does not access the checkout
or TMOG services at runtime.

The lab uses DS ThemeProvider, Button, Input, tokens, CSS, and icons. It has its
own English/Spanish i18n instance. The existing Timeline411 HTML authoring view
retains its current localization; phase 1 bundles/tests that view but does not
present it as a fully translated clip editor.

## Embedding and laboratory behavior

Import `EditorLab` from `@k511/lab` inside the configured workspace and mount it
with an optional `documentStore` and `initialLanguage` (`en` or `es`).
The store is chosen on mount; remount to switch projects. The composition root
imports Mantine baseline styles and the shared DS stylesheet.
There is no application router, authentication, HTTP client, or Game Editor
store dependency in the shell.

Project rename is an undoable command. Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z operate
outside text fields so native text editing remains available. The generic tree
supports arrow keys, Home/End, Enter/Space, and pointer selection/disclosure.

The two calibration players deserialize one authored animation into independent
Timeline411 runtime sessions. Each owns its time, subscriptions, and pose.
Unmount disposes subscriptions and animation clocks. Play/pause, midpoint seek,
and reset are available for each probe. The sample readouts show evaluated
position X and time. This is a contract demonstration, not scene authoring.

The shell includes the planned library/tree/viewport/inspector/timeline layout.
Scene tools and library controls arrive in phase 2. Its responsive layout stacks
panels on narrow screens; full touch editing and responsive acceptance testing
remain later work.

## Verification evidence — 2026-10-28

- Domain and laboratory tests: **32 passing tests in 4 files**.
- Original Timeline411 and Game Editor integration tests: **130 passing tests
  in 23 files**, including Theatre.js snapshot compatibility and HTML view tests.
- Type checking: root workspace and core-only configuration without DOM globals.
- Lint: ESLint plus AST-based core dependency validation.
- Production build: standalone laboratory and compatibility bundles for actual
  TimelineLevel and Timeline411 HTML view.
- Browser verification at `http://127.0.0.1:5110/`: English/Spanish strings,
  DS styling/icons, project rename/undo, probe A midpoint and playback while
  probe B remains at zero. Keyboard tree behavior is covered by component tests.
- Formatting and Git whitespace checks are recorded in the phase 1 plan.

The compatibility check covers the existing Timeline consumer and its tests.
It does not claim that the entire TMOG frontend or backend was rebuilt. The
original frontend toolchain could not launch through its current local
installation; K511 supplies the verification tools without reinstalling TMOG.
No shared Timeline, Game Editor, or DS source files were modified.

The production build currently reports a large bundle warning from shared
DS/icon imports. It is usable for the laboratory; bundle splitting and the
published dependency workflow remain distribution improvements, not verified
performance claims.
