import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@tmog/react";
import { PanelHeader } from "@k511/ds";
import { useTranslation } from "react-i18next";
import {
  assetClipOptions,
  type AssetDefinition,
  type AssetInstance,
} from "@k511/core";
import { NestedPlayback, type SceneViewport } from "@k511/three";

/**
 * Lists the animations of the selected object and previews them in place,
 * without entering the asset. Nothing is written to the project.
 */
export function InstanceClips({
  instance,
  instances,
  assets,
  viewport,
}: {
  instance: AssetInstance;
  instances: readonly AssetInstance[];
  assets: readonly AssetDefinition[];
  viewport: SceneViewport | null;
}) {
  const { t } = useTranslation();
  const asset = assets.find((item) => item.id === instance.assetId);
  const clips = useMemo(() => (asset ? assetClipOptions(asset) : []), [asset]);
  const [clipId, setClipId] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clip = clips.find((item) => item.id === clipId) ?? null;
  const playback = useMemo(() => new NestedPlayback(assets), [assets]);
  useEffect(() => () => playback.dispose(), [playback]);
  const latest = useRef({ viewport, instances });
  latest.current = { viewport, instances };
  useEffect(() => {
    if (!clip) return;
    latest.current.viewport?.setNestedPlayback?.(
      playback.evaluate(
        [
          {
            id: "preview",
            instanceId: instance.id,
            clipId: clip.id,
            start: 0,
            speed: 1,
            loop: true,
          },
        ],
        time,
        latest.current.instances,
      ),
    );
  }, [clip, time, playback, instance.id, viewport]);
  // Leaving the preview hands the pose back to whoever drove it before.
  useEffect(
    () => () => latest.current.viewport?.setNestedPlayback?.(null),
    [clip?.id, instance.id],
  );
  useEffect(() => {
    if (!playing || !clip) return;
    let frame = 0,
      previous = performance.now();
    const duration = clip.duration || 1;
    const tick = (now: number) => {
      const delta = (now - previous) / 1000;
      previous = now;
      setTime((value) => (value + delta) % duration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, clip]);
  if (!clips.length) return null;
  return (
    <section className="rig-panel" aria-label={t("animation.clipsTitle")}>
      <PanelHeader title={t("animation.clipsTitle")} level={3} />
      <div className="rig-body instance-clips">
        {clips.map((item) => (
          <Button
            key={item.id}
            size="xs"
            variant={item.id === clip?.id ? "primary" : "ghost"}
            aria-pressed={item.id === clip?.id}
            onClick={() => {
              const same = item.id === clip?.id;
              setClipId(same ? null : item.id);
              setTime(0);
              setPlaying(!same);
            }}
          >
            {(asset?.kind === "assembly" && asset.defaultClipId === item.id
              ? "★ "
              : "") +
              item.name +
              " · " +
              Math.round(item.duration * 100) / 100 +
              "s"}
          </Button>
        ))}
        {clip && (
          <div className="instance-clips-transport">
            <Button size="xs" onClick={() => setPlaying((value) => !value)}>
              {t(playing ? "animation.clipsStop" : "animation.clipsPlay")}
            </Button>
            <input
              type="range"
              aria-label={t("animation.clipsTime")}
              min={0}
              max={clip.duration || 1}
              step={0.01}
              value={time}
              onChange={(event) => {
                setPlaying(false);
                setTime(Number(event.currentTarget.value));
              }}
            />
          </div>
        )}
        <p className="muted">{t("animation.clipsHint")}</p>
      </div>
    </section>
  );
}
