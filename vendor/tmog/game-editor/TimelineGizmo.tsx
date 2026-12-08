import { useEffect, useLayoutEffect, useRef } from "react";
import { PivotControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Group, Matrix4, type Object3D } from "three";
import { useGameEditorStore } from "@stores/useGameEditorStore";

import { commitEditorMatrices } from "./commitEditorMatrices";
import { useTimelineSession, useTimelinePoseRevision } from "./timelineContext";
import { gizmoSnapshot, handles, type Handle } from "./gizmoSnapshot";
import type { EditTarget } from "./timelineChannels";
import type { TransformEdit } from "./TimelineSession";

/** Independent handles allow per-channel dimming without invisible draggable hit areas. */
export function TimelineGizmo({
  ids,
  single = false,
}: {
  ids: string[];
  single?: boolean;
}) {
  const session = useTimelineSession();
  useTimelinePoseRevision();
  const graph = useGameEditorStore((state) => state.graph);
  const drag = useRef<
    | {
        edit: TransformEdit;
        snapshot: ReturnType<typeof gizmoSnapshot>;
        pivot: Matrix4;
      }
    | undefined
  >(undefined);
  const controls = useThree((state) => state.controls);
  const release = () => {
    if (controls && "enabled" in controls) controls.enabled = true;
  };
  useEffect(
    () => () => {
      drag.current?.edit.cancel();
      if (controls && "enabled" in controls) controls.enabled = true;
    },
    [session, controls],
  );
  useEffect(() => {
    if (drag.current && !drag.current.edit.active) release();
  });
  if (!graph || !ids.length) return null;
  let snapshot: ReturnType<typeof gizmoSnapshot>;
  try {
    snapshot = drag.current?.edit.active
      ? drag.current.snapshot
      : gizmoSnapshot(graph, session, ids, single);
  } catch {
    return null;
  }
  const matrix = single
    ? new Matrix4().fromArray(
        session.getPreviewMatrix(ids[0]) ??
          graph.blocks.get(ids[0])!.metadata.matrix,
      )
    : drag.current?.edit.active
      ? drag.current.pivot
      : snapshot.pivot;
  return (
    <>
      {handles.map((handle) => {
        let targets: EditTarget[] = [];
        try {
          targets = snapshot.targets(handle);
        } catch {
          /* Unsupported shear is not editable. */
        }
        const editable = !!session.destination(targets);
        return (
          <GizmoHandle
            key={`${handle.kind}-${handle.axis}`}
            handle={handle}
            matrix={matrix}
            editable={editable}
            onStart={() => {
              const edit = session.beginEdit(targets);
              if (edit)
                drag.current = { edit, snapshot, pivot: snapshot.pivot };
            }}
            onDrag={(next) => {
              const current = drag.current;
              if (current?.edit.active) {
                const previous = current.pivot;
                current.pivot = next.clone();
                if (!current.edit.update(current.snapshot.matrices(next)))
                  current.pivot = previous;
              }
            }}
            onEnd={() => {
              commitEditorMatrices(drag.current?.edit.commit());
              drag.current = undefined;
              release();
            }}
          />
        );
      })}
    </>
  );
}

const noRaycast: Object3D["raycast"] = () => {};
function GizmoHandle({
  handle,
  matrix,
  editable,
  onStart,
  onDrag,
  onEnd,
}: {
  handle: Handle;
  matrix: Matrix4;
  editable: boolean;
  onStart(): void;
  onDrag(matrix: Matrix4): void;
  onEnd(): void;
}) {
  const root = useRef<Group>(null);
  useLayoutEffect(() => {
    if (editable) return;
    const restore = new Map<Object3D, Object3D["raycast"]>();
    root.current?.traverse((object) => {
      restore.set(object, object.raycast);
      object.raycast = noRaycast;
    });
    return () => {
      restore.forEach((raycast, object) => {
        object.raycast = raycast;
      });
    };
  }, [editable]);
  const pair = handle.kind === "Slider" || handle.kind === "Rotator";
  const activeAxes = [0, 1, 2].map((axis) =>
    pair ? axis !== handle.axis : axis === handle.axis,
  ) as [boolean, boolean, boolean];
  return (
    <group
      ref={root}
      userData={{ timelineHandle: `${handle.kind}-${handle.axis}`, editable }}
    >
      <PivotControls
        matrix={matrix}
        autoTransform={false}
        fixed
        scale={50}
        depthTest={false}
        activeAxes={activeAxes}
        disableAxes={handle.kind !== "Arrow"}
        disableSliders={handle.kind !== "Slider"}
        disableRotations={handle.kind !== "Rotator"}
        disableScaling={handle.kind !== "Sphere"}
        opacity={editable ? 1 : 0.2}
        onDragStart={onStart}
        onDrag={onDrag}
        onDragEnd={onEnd}
      />
    </group>
  );
}
