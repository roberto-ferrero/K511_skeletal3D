# OrientationGizmo

Generic presentation-only extension in @k511/ds. It uses existing DS Button
controls and SVG lines; Three.js objects and camera calculations stay in the
adapter. The lab provides X red, Y green and Z blue, adapted to a Y-up world.

## Contract

- axes: stable IDs, visible labels, localized accessible labels, colors,
  positive/negative polarity and projected x/y/depth coordinates in [-1,1].
- label: localized group name.
- disabled: disable activation while a manipulation is active.
- onActivate(id): request a host-owned camera action.

Positive endpoints have filled circles and labels; negative endpoints are hollow.
Depth orders overlapping endpoints. Buttons support keyboard focus and native
Enter/Space activation with a visible focus outline and tooltip. Lines are
purely decorative. The component owns no camera, document or history state.
The control stays 104px square in a fixed upper-right row. The projection icon
sits immediately to its right, vertically centered. Item opens in a separate row
below, without shifting or shrinking the camera controls, and scrolls internally
when needed. Host overlay CSS owns placement and canvas event isolation.

## Verification

Runtime tests cover all six directions and projected depth. Item tests verify
keyboard activation and host callbacks. Browser checks cover orientation updates
while orbiting, perspective/orthographic switching and context navigation.
