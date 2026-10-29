import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PanelHeader } from "@k511/ds";
import { ProvisionalButton } from "./ProvisionalButton";
import { DemoPlayer } from "./timelineDemo";
export function PlayerPanel({
  id,
  label,
  snapshot,
}: {
  id: string;
  label: string;
  snapshot: string;
}) {
  const { t } = useTranslation();
  const [runtime, setRuntime] = useState<DemoPlayer | null>(null);
  const [state, setState] = useState({ position: 0, playing: false, x: 0 });
  useEffect(() => {
    const demo = new DemoPlayer(snapshot, id);
    setRuntime(demo);
    const unsubscribe = demo.player.subscribe((value) => {
      const evaluated = demo.timeline.evaluate("Calibration", value.position);
      setState({
        position: value.position,
        playing: value.playing,
        x: Number(evaluated.objects.probe.x),
      });
    });
    return () => {
      unsubscribe();
      demo.dispose();
    };
  }, [snapshot, id]);
  return (
    <article className="player-card" aria-label={label}>
      <PanelHeader title={label} level={3}>
        <span>{state.playing ? t("playing") : t("ready")}</span>
      </PanelHeader>
      <div className="panel-body player-body">
        <div
          className="sample-track"
          role="img"
          aria-label={t("sample") + ": " + state.x.toFixed(2)}
        >
          <div
            className="sample-probe"
            style={{ left: (state.x / 4) * 90 + "%" }}
          />
        </div>
        <div className="player-readout">
          <span>
            {t("time")} <output>{state.position.toFixed(2)}</output>{" "}
            {t("seconds")}
          </span>
          <span>
            {t("value")} <output>{state.x.toFixed(2)}</output>
          </span>
        </div>
        <div className="player-actions">
          <ProvisionalButton
            size="xs"
            icon={state.playing ? "pause" : "play"}
            disabled={!runtime}
            onClick={() => {
              if (state.playing) runtime?.player.pause();
              else runtime?.player.play({ loop: true });
            }}
          >
            {state.playing ? t("pause") : t("play")}
          </ProvisionalButton>
          <ProvisionalButton
            size="xs"
            icon="skip-forward"
            onClick={() => runtime?.player.seek(2)}
          >
            {t("midpoint")}
          </ProvisionalButton>
          <ProvisionalButton
            size="xs"
            icon="rotate-ccw"
            onClick={() => {
              runtime?.player.pause();
              runtime?.player.seek(0);
            }}
          >
            {t("reset")}
          </ProvisionalButton>
        </div>
      </div>
    </article>
  );
}
