import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import {
  Button,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuLabel,
  MenuTarget,
} from "@tmog/react";
import {
  TutorialCancelled,
  TutorialTargetMissing,
  center,
  chooseFile,
  click,
  commitField,
  doubleClick,
  findTarget,
  objectLibrary,
  objectLibraryFile,
  reveal,
  setFieldValue,
  sleep,
  text,
  waitForTarget,
} from "./engine";
import { tutorials } from "./tutorials";
/** "2 · De piezas a personaje animado": numbered by its place in the menu. */
function numberedTitle(t: TFunction, tutorial: Tutorial) {
  const title = t(`tutorial.tutorials.${tutorial.id}.title`);
  const n = tutorials.findIndex((item) => item.id === tutorial.id) + 1;
  return n > 0 ? n + " · " + title : title;
}
import type { Tutorial, TutorialAction, TutorialTarget } from "./types";
import "./tutorial.css";

/** A message for the user, shown as it is when the tutorial stops. */
class TutorialStop extends Error {}

type Phase = "confirm" | "preparing" | "showing" | "acting" | "done" | "error";
interface Run {
  tutorial: Tutorial;
  index: number;
  phase: Phase;
  message?: string;
}
interface Cursor {
  x: number;
  y: number;
  visible: boolean;
  pressed: boolean;
  ctrl: boolean;
  duration: number;
}
interface Picker {
  folder: string;
  files: string[];
  selected: string | null;
}
interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface TutorialApi {
  active: boolean;
  open(tutorial: Tutorial): void;
}
const TutorialContext = createContext<TutorialApi | null>(null);

const AUTORUN_KEY = "k511.tutorial.autorun";
/**
 * How long Autorun leaves a step on screen before pressing Next: a short
 * reading time that grows with the text, between 2.5 and 8 seconds.
 */
export function readingTime(text: string): number {
  return Math.min(8000, Math.max(2500, 1500 + 45 * text.length));
}

/** Playback speed; `?tutorialSpeed=8` runs the automatic checks faster. */
const speed = (() => {
  const value = Number(
    new URLSearchParams(window.location.search).get("tutorialSpeed"),
  );
  return value > 0 ? value : 1;
})();

/** The Tutorials button of the header: lists the tutorials we ship. */
export function TutorialMenu() {
  const api = useContext(TutorialContext);
  const { t } = useTranslation();
  if (!api) return null;
  return (
    <Menu position="bottom-end" withinPortal>
      <MenuTarget>
        <Button
          size="sm"
          variant="ghost"
          icon="graduation-cap"
          data-tour="tutorials"
          disabled={api.active}
        >
          {t("tutorial.menu")}
        </Button>
      </MenuTarget>
      <MenuDropdown className="tutorial-menu">
        <MenuLabel>{t("tutorial.menuLabel")}</MenuLabel>
        {tutorials.map((tutorial) => (
          <MenuItem
            key={tutorial.id}
            onClick={() => api.open(tutorial)}
            data-tutorial={tutorial.id}
          >
            <span className="tutorial-menu-title">
              {numberedTitle(t, tutorial)}
            </span>
            <span className="tutorial-menu-description">
              {t(`tutorial.tutorials.${tutorial.id}.description`)}
            </span>
            <span className="tutorial-menu-meta">
              {t("tutorial.menuMeta", {
                steps: tutorial.steps.length,
                chapters: tutorial.chapters,
              })}
            </span>
          </MenuItem>
        ))}
      </MenuDropdown>
    </Menu>
  );
}

/**
 * The tutorial layer. While a tutorial plays ("Playing tutorial"), a
 * transparent shield covers the whole page so the user cannot use the editor,
 * a simulated cursor moves over the interface and performs each click, and a
 * bubble explains every step with Previous, Next and Exit.
 *
 * `onReset` starts a new, empty session of the editor: a tutorial always
 * starts from one, and Previous rebuilds the earlier steps from one.
 */
export function TutorialProvider({
  onReset,
  children,
}: {
  onReset(): void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [run, setRun] = useState<Run | null>(null);
  const [cursor, setCursorState] = useState<Cursor>({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    visible: false,
    pressed: false,
    ctrl: false,
    duration: 0,
  });
  const cursorRef = useRef(cursor);
  const setCursor = (patch: Partial<Cursor>) => {
    cursorRef.current = { ...cursorRef.current, ...patch };
    setCursorState(cursorRef.current);
  };
  const [anchorTarget, setAnchorTarget] = useState<TutorialTarget | null>(null);
  const [anchor, setAnchor] = useState<Rect | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  const job = useRef<AbortController | null>(null);
  const [autorun, setAutorunState] = useState(
    () => window.localStorage?.getItem(AUTORUN_KEY) === "1",
  );
  const setAutorun = (value: boolean) => {
    window.localStorage?.setItem(AUTORUN_KEY, value ? "1" : "0");
    setAutorunState(value);
  };
  const tRef = useRef<TFunction>(t);
  tRef.current = t;

  const patchRun = (patch: Partial<Run>) =>
    setRun((current) => (current ? { ...current, ...patch } : current));

  /** Runs one piece of tutorial work; a newer one cancels it. */
  const work = useCallback((task: (signal: AbortSignal) => Promise<void>) => {
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    task(controller.signal).catch((error: unknown) => {
      if (error instanceof TutorialCancelled || controller.signal.aborted)
        return;
      const message =
        error instanceof TutorialTargetMissing
          ? tRef.current("tutorial.targetMissing", {
              target: error.description,
            })
          : error instanceof TutorialStop
            ? error.message
            : tRef.current("tutorial.failed", { error: String(error) });
      setAnchorTarget(null);
      setPicker(null);
      patchRun({ phase: "error", message });
    });
  }, []);

  // ── Cursor ──────────────────────────────────────────────────────────────
  async function moveCursor(x: number, y: number, signal: AbortSignal) {
    const from = cursorRef.current;
    const distance = Math.hypot(x - from.x, y - from.y);
    const duration = Math.min(900, Math.max(220, distance * 1.1)) / speed;
    setCursor({ x, y, visible: true, duration });
    await sleep(duration + 40, signal);
  }
  async function moveTo(element: Element, signal: AbortSignal) {
    const { x, y } = center(element);
    await moveCursor(x, y, signal);
  }
  async function press(signal: AbortSignal, ctrl = false) {
    setCursor({ pressed: true, ctrl });
    await sleep(140 / speed, signal);
    setCursor({ pressed: false });
    await sleep(80 / speed, signal);
  }

  // ── Actions ─────────────────────────────────────────────────────────────
  async function perform(
    action: TutorialAction,
    signal: AbortSignal,
    animate: boolean,
  ) {
    const tr = tRef.current;
    if (action.kind === "waitFor") {
      await waitForTarget(action.target, tr, signal, {
        timeout: action.timeout ?? 30000,
      });
      return;
    }
    if (action.kind === "scrollTo") {
      // Lists that only render the rows in view (the timeline tree) need
      // their scroll moved before a row out of view can be found: from the
      // top, half a page at a time, until the wanted row is there.
      const list = await waitForTarget(action.target, tr, signal);
      const scroll = async (top: number) => {
        list.scrollTop = top;
        list.dispatchEvent(new Event("scroll"));
        await sleep(60, signal);
      };
      await scroll(0);
      while (
        !findTarget(action.find, tr) &&
        list.scrollTop + list.clientHeight < list.scrollHeight - 1
      )
        await scroll(list.scrollTop + Math.max(20, list.clientHeight / 2));
      return;
    }
    const element = await waitForTarget(action.target, tr, signal, {
      enabled: action.kind !== "pickFile",
    });
    reveal(element);
    if (animate) await moveTo(element, signal);
    switch (action.kind) {
      case "click":
        if (animate) await press(signal);
        click(element);
        break;
      case "ctrlClick":
        if (animate) await press(signal, true);
        click(element, true);
        setCursor({ ctrl: false });
        break;
      case "doubleClick":
        if (animate) {
          await press(signal);
          await press(signal);
        }
        doubleClick(element);
        break;
      case "type": {
        const field = element as HTMLInputElement;
        const value = text(action.value, tr);
        if (animate) await press(signal);
        click(field);
        field.select?.();
        if (animate)
          for (let end = 1; end <= value.length; end++) {
            setFieldValue(field, value.slice(0, end));
            await sleep(55 / speed, signal);
          }
        else setFieldValue(field, value);
        commitField(field);
        if (action.submit)
          field.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
          );
        field.blur();
        break;
      }
      case "select": {
        const select = element as HTMLSelectElement;
        if (animate) await press(signal);
        const wanted = text(action.value, tr);
        // By value, or else by the visible label (options whose values are
        // ids, such as the clips an animation channel can play).
        const option = [...select.options].find(
          (o) => o.value === wanted || o.textContent === wanted,
        );
        select.value = option?.value ?? wanted;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
        break;
      }
      case "wheel": {
        // OrbitControls listens on the canvas.
        const canvas = element.querySelector("canvas") ?? element;
        const { x, y } = center(canvas);
        for (let i = 0; i < Math.abs(action.steps); i++) {
          canvas.dispatchEvent(
            new WheelEvent("wheel", {
              deltaY: Math.sign(action.steps) * 100,
              clientX: x,
              clientY: y,
              bubbles: true,
              cancelable: true,
            }),
          );
          await sleep(animate ? 90 / speed : 10, signal);
        }
        break;
      }
      case "pickFile":
        await pickFile(element as HTMLInputElement, action.file, signal, {
          animate,
        });
        break;
    }
    // Let the editor finish reacting before the next action.
    await sleep(animate ? 160 / speed : 30, signal);
  }

  /** The simulated system picker: the cursor chooses the file in it. */
  async function pickFile(
    input: HTMLInputElement,
    file: string,
    signal: AbortSignal,
    { animate }: { animate: boolean },
  ) {
    const tr = tRef.current;
    const library = await objectLibrary();
    if (!library.folder) throw new TutorialStop(tr("tutorial.noLibrary"));
    if (!library.files.includes(file))
      throw new TutorialStop(tr("tutorial.missingFile", { file }));
    const bytes = objectLibraryFile(file);
    if (animate) {
      await press(signal);
      setPicker({
        folder: library.folder,
        files: library.files,
        selected: null,
      });
      const row = await waitFor(
        () =>
          document.querySelector(`[data-picker-file="${CSS.escape(file)}"]`),
        signal,
      );
      await sleep(350 / speed, signal);
      await moveTo(row, signal);
      await press(signal);
      setPicker((current) => current && { ...current, selected: file });
      await sleep(300 / speed, signal);
      const open = await waitFor(
        () => document.querySelector("[data-picker-open]"),
        signal,
      );
      await moveTo(open, signal);
      await press(signal);
    }
    let chosen: File;
    try {
      chosen = await bytes;
    } catch {
      throw new TutorialStop(tr("tutorial.missingFile", { file }));
    }
    setPicker(null);
    chooseFile(input, chosen);
  }

  async function waitFor<T>(find: () => T | null, signal: AbortSignal) {
    for (;;) {
      const found = find();
      if (found) return found;
      await sleep(30, signal);
    }
  }

  // ── Steps ───────────────────────────────────────────────────────────────
  async function show(tutorial: Tutorial, index: number, signal: AbortSignal) {
    const step = tutorial.steps[index];
    const element = await waitForTarget(step.target, tRef.current, signal);
    reveal(element);
    setAnchorTarget(step.target);
    patchRun({ index, phase: "showing" });
    await moveTo(element, signal);
  }

  /** Starts from an empty editor and replays steps before `index` at once. */
  async function rebuild(
    tutorial: Tutorial,
    index: number,
    signal: AbortSignal,
  ) {
    setAnchorTarget(null);
    setPicker(null);
    patchRun({ index, phase: "preparing", message: undefined });
    onReset();
    await sleep(60, signal);
    for (const action of tutorial.setup ?? [])
      await perform(action, signal, false);
    for (const step of tutorial.steps.slice(0, index))
      for (const action of step.actions) await perform(action, signal, false);
    await show(tutorial, index, signal);
  }

  const open = useCallback((tutorial: Tutorial) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setRun({ tutorial, index: 0, phase: "confirm" });
  }, []);

  function start() {
    if (!run) return;
    const tutorial = run.tutorial;
    work(async (signal) => {
      patchRun({ phase: "preparing" });
      const library = await objectLibrary();
      if (!library.folder)
        throw new TutorialStop(tRef.current("tutorial.noLibrary"));
      const missing = tutorial.files.find((f) => !library.files.includes(f));
      if (missing)
        throw new TutorialStop(
          tRef.current("tutorial.missingFile", { file: missing }),
        );
      setCursor({ visible: true });
      await rebuild(tutorial, 0, signal);
    });
  }

  function next() {
    if (!run || run.phase !== "showing") return;
    const { tutorial, index } = run;
    work(async (signal) => {
      patchRun({ phase: "acting" });
      for (const action of tutorial.steps[index].actions)
        await perform(action, signal, true);
      if (index + 1 < tutorial.steps.length)
        await show(tutorial, index + 1, signal);
      else {
        setAnchorTarget(null);
        patchRun({ phase: "done" });
      }
    });
  }

  function previous() {
    if (!run) return;
    const { tutorial, index, phase } = run;
    const target = phase === "done" ? tutorial.steps.length - 1 : index - 1;
    if (target < 0) return;
    work((signal) => rebuild(tutorial, target, signal));
  }

  function retry() {
    if (!run) return;
    const { tutorial, index } = run;
    work((signal) => rebuild(tutorial, index, signal));
  }

  const exit = useCallback(() => {
    job.current?.abort();
    job.current = null;
    setRun(null);
    setPicker(null);
    setAnchorTarget(null);
    setCursor({ visible: false, pressed: false, ctrl: false });
  }, []);

  // Autorun: after a short reading time, Next presses itself.
  const nextRef = useRef(next);
  nextRef.current = next;
  const autoStep =
    autorun && run?.phase === "showing" ? run.tutorial.steps[run.index] : null;
  const autoDelay = autoStep
    ? readingTime(
        t(`tutorial.tutorials.${run!.tutorial.id}.steps.${autoStep.id}`),
      ) / speed
    : 0;
  useEffect(() => {
    if (!autoStep) return;
    const timer = window.setTimeout(() => nextRef.current(), autoDelay);
    return () => window.clearTimeout(timer);
  }, [autoStep, autoDelay]);

  // ── Blocking the editor while playing ───────────────────────────────────
  const active = run !== null;
  useEffect(() => {
    if (!active) return;
    const block = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest?.(".tutorial-ui")) return;
      // The tutorial's own simulated keys (Enter in a field) go through.
      if (!event.isTrusted) return;
      if (event instanceof KeyboardEvent && event.key === "Escape") exit();
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const types = ["keydown", "keyup", "keypress"];
    types.forEach((type) => window.addEventListener(type, block, true));
    return () =>
      types.forEach((type) => window.removeEventListener(type, block, true));
  }, [active, exit]);
  useEffect(() => () => job.current?.abort(), []);

  // Follow the anchored element: panels scroll and layouts move.
  useEffect(() => {
    if (!anchorTarget) {
      setAnchor(null);
      return;
    }
    let frame = 0;
    let last = "";
    const track = () => {
      const element = findTarget(anchorTarget, tRef.current);
      const rect = element?.getBoundingClientRect();
      const next = rect
        ? {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }
        : null;
      const key = JSON.stringify(next);
      if (key !== last) {
        last = key;
        setAnchor(next);
      }
      frame = requestAnimationFrame(track);
    };
    track();
    return () => cancelAnimationFrame(frame);
  }, [anchorTarget]);

  return (
    <TutorialContext.Provider value={{ active, open }}>
      {children}
      {run &&
        createPortal(
          <TutorialOverlay
            run={run}
            cursor={cursor}
            anchor={anchor}
            picker={picker}
            onStart={start}
            onNext={next}
            onPrevious={previous}
            onRetry={retry}
            onExit={exit}
            autorun={autorun}
            autoDelay={autoDelay}
            onAutorun={setAutorun}
          />,
          document.body,
        )}
    </TutorialContext.Provider>
  );
}

function TutorialOverlay({
  run,
  cursor,
  anchor,
  picker,
  onStart,
  onNext,
  onPrevious,
  onRetry,
  onExit,
  autorun,
  autoDelay,
  onAutorun,
}: {
  run: Run;
  cursor: Cursor;
  anchor: Rect | null;
  picker: Picker | null;
  onStart(): void;
  onNext(): void;
  onPrevious(): void;
  onRetry(): void;
  onExit(): void;
  autorun: boolean;
  autoDelay: number;
  onAutorun(value: boolean): void;
}) {
  const { t } = useTranslation();
  const { tutorial, index, phase } = run;
  const autorunBox = (
    <label className="tutorial-autorun" title={t("tutorial.autorunHint")}>
      <input
        type="checkbox"
        data-tutorial-autorun
        checked={autorun}
        onChange={(event) => onAutorun(event.currentTarget.checked)}
      />
      {t("tutorial.autorun")}
    </label>
  );
  const base = `tutorial.tutorials.${tutorial.id}`;
  const title = numberedTitle(t, tutorial);
  const step = tutorial.steps[index];
  const chapters = t(base + ".chapters", { returnObjects: true }) as string[];
  const busy = phase === "acting" || phase === "preparing";
  const centered = phase === "confirm" || phase === "done" || phase === "error";
  return (
    <div
      className="tutorial-layer"
      data-tutorial-phase={phase}
      data-tutorial-step={step?.id}
      data-tutorial-index={index}
    >
      {/* The shield: the editor cannot be used while a tutorial plays. */}
      <div
        className="tutorial-shield"
        onPointerDown={(event) => event.preventDefault()}
        onContextMenu={(event) => event.preventDefault()}
        onWheel={(event) => event.stopPropagation()}
      />
      {phase !== "confirm" && (
        <div className="tutorial-ui tutorial-banner" role="status">
          <span className="tutorial-banner-dot" />
          <strong>{t("tutorial.playing")}</strong>
          <span className="tutorial-banner-title">{title}</span>
          <button type="button" className="tutorial-button" onClick={onExit}>
            {t("tutorial.exit")}
          </button>
        </div>
      )}
      {anchor && !centered && <Highlight rect={anchor} />}
      {picker && <FilePicker picker={picker} />}
      <Bubble anchor={centered ? null : anchor} dim={phase === "acting"}>
        {phase === "confirm" ? (
          <>
            <p className="tutorial-chapter">{t("tutorial.menuLabel")}</p>
            <h2>{t("tutorial.confirmTitle", { title })}</h2>
            <p>{t(base + ".description")}</p>
            <p className="tutorial-muted">{t("tutorial.confirmBody")}</p>
            <div className="tutorial-actions">
              {autorunBox}
              <button
                type="button"
                className="tutorial-button"
                onClick={onExit}
              >
                {t("tutorial.cancel")}
              </button>
              <button
                type="button"
                className="tutorial-button tutorial-button-primary"
                data-tutorial-start
                onClick={onStart}
                autoFocus
              >
                {t("tutorial.start")}
              </button>
            </div>
          </>
        ) : phase === "done" ? (
          <>
            <h2>{t("tutorial.doneTitle")}</h2>
            <p>{t("tutorial.doneBody")}</p>
            <div className="tutorial-actions">
              <button
                type="button"
                className="tutorial-button"
                onClick={onPrevious}
              >
                {t("tutorial.previous")}
              </button>
              <button
                type="button"
                className="tutorial-button tutorial-button-primary"
                onClick={onExit}
                autoFocus
              >
                {t("tutorial.exit")}
              </button>
            </div>
          </>
        ) : phase === "error" ? (
          <>
            <p className="tutorial-chapter">
              {step &&
                t("tutorial.chapter", {
                  number: step.chapter + 1,
                  total: tutorial.chapters,
                  title: chapters[step.chapter],
                })}
            </p>
            <p role="alert" className="tutorial-error">
              {run.message}
            </p>
            <div className="tutorial-actions">
              <button
                type="button"
                className="tutorial-button"
                onClick={onRetry}
              >
                {t("tutorial.retry")}
              </button>
              <button
                type="button"
                className="tutorial-button tutorial-button-primary"
                onClick={onExit}
              >
                {t("tutorial.exit")}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="tutorial-chapter">
              {t("tutorial.chapter", {
                number: step.chapter + 1,
                total: tutorial.chapters,
                title: chapters[step.chapter],
              })}
            </p>
            <p className="tutorial-text">
              {phase === "preparing"
                ? t("tutorial.preparing")
                : t(`${base}.steps.${step.id}`)}
            </p>
            {autoDelay > 0 && (
              <div
                key={index}
                className="tutorial-autorun-bar"
                style={{ animationDuration: autoDelay + "ms" }}
              />
            )}
            <div className="tutorial-actions">
              {autorunBox}
              <span className="tutorial-progress">
                {t("tutorial.progress", {
                  current: index + 1,
                  total: tutorial.steps.length,
                })}
              </span>
              <button
                type="button"
                className="tutorial-button"
                disabled={busy || index === 0}
                data-tutorial-previous
                onClick={onPrevious}
              >
                {t("tutorial.previous")}
              </button>
              <button
                type="button"
                className="tutorial-button tutorial-button-primary"
                disabled={busy}
                data-tutorial-next
                onClick={onNext}
              >
                {busy
                  ? t(
                      phase === "acting"
                        ? "tutorial.working"
                        : "tutorial.preparing",
                    )
                  : index === tutorial.steps.length - 1
                    ? t("tutorial.finish")
                    : t("tutorial.next")}
              </button>
            </div>
          </>
        )}
      </Bubble>
      <SimulatedCursor cursor={cursor} />
    </div>
  );
}

function Highlight({ rect }: { rect: Rect }) {
  const pad = 4;
  return (
    <div
      className="tutorial-highlight"
      style={{
        left: rect.left - pad,
        top: rect.top - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }}
    />
  );
}

type Side = "below" | "above" | "left" | "right";
const GAP = 16;
const MARGIN = 12;

/** Places the bubble next to its anchor, on the side with room. */
function placeBubble(anchor: Rect | null, width: number, height: number) {
  const vw = window.innerWidth,
    vh = window.innerHeight;
  const clamp = (v: number, min: number, max: number) =>
    Math.min(Math.max(v, min), Math.max(min, max));
  if (!anchor)
    return {
      left: (vw - width) / 2,
      top: (vh - height) / 2,
      side: null as Side | null,
      arrow: 0,
    };
  const cx = anchor.left + anchor.width / 2,
    cy = anchor.top + anchor.height / 2;
  const options: { side: Side; fits: boolean; left: number; top: number }[] = [
    {
      side: "below",
      fits: anchor.top + anchor.height + GAP + height < vh - MARGIN,
      left: clamp(cx - width / 2, MARGIN, vw - width - MARGIN),
      top: anchor.top + anchor.height + GAP,
    },
    {
      side: "above",
      fits: anchor.top - GAP - height > MARGIN,
      left: clamp(cx - width / 2, MARGIN, vw - width - MARGIN),
      top: anchor.top - GAP - height,
    },
    {
      side: "left",
      fits: anchor.left - GAP - width > MARGIN,
      left: anchor.left - GAP - width,
      top: clamp(cy - height / 2, MARGIN, vh - height - MARGIN),
    },
    {
      side: "right",
      fits: anchor.left + anchor.width + GAP + width < vw - MARGIN,
      left: anchor.left + anchor.width + GAP,
      top: clamp(cy - height / 2, MARGIN, vh - height - MARGIN),
    },
  ];
  const chosen = options.find((o) => o.fits) ?? {
    ...options[0],
    top: clamp(options[0].top, MARGIN, vh - height - MARGIN),
  };
  const arrow =
    chosen.side === "below" || chosen.side === "above"
      ? clamp(cx - chosen.left, 18, width - 18)
      : clamp(cy - chosen.top, 18, height - 18);
  return { left: chosen.left, top: chosen.top, side: chosen.side, arrow };
}

function Bubble({
  anchor,
  dim,
  children,
}: {
  anchor: Rect | null;
  dim: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 360, height: 160 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setSize((before) =>
        before.width === element.offsetWidth &&
        before.height === element.offsetHeight
          ? before
          : { width: element.offsetWidth, height: element.offsetHeight },
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const place = placeBubble(anchor, size.width, size.height);
  return (
    <div
      ref={ref}
      className={
        "tutorial-ui tutorial-bubble" +
        (dim ? " tutorial-bubble-dim" : "") +
        (place.side ? " tutorial-bubble-" + place.side : "")
      }
      role="dialog"
      aria-live="polite"
      style={{
        left: place.left,
        top: place.top,
        ["--tutorial-arrow" as string]: place.arrow + "px",
      }}
    >
      {children}
    </div>
  );
}

function SimulatedCursor({ cursor }: { cursor: Cursor }) {
  return (
    <div
      className={
        "tutorial-cursor" +
        (cursor.visible ? "" : " tutorial-cursor-hidden") +
        (cursor.pressed ? " tutorial-cursor-pressed" : "")
      }
      style={{
        transform: `translate(${cursor.x}px, ${cursor.y}px)`,
        transitionDuration: cursor.duration + "ms",
      }}
      aria-hidden="true"
    >
      <span className="tutorial-cursor-ripple" />
      <svg width="26" height="26" viewBox="0 0 26 26">
        <path
          d="M3 2 L3 21 L8.2 16.4 L11.6 24 L15 22.5 L11.7 15 L19 15 Z"
          fill="#ffffff"
          stroke="#0b1220"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      {cursor.ctrl && <span className="tutorial-cursor-key">Ctrl</span>}
    </div>
  );
}

function FilePicker({ picker }: { picker: Picker }) {
  const { t } = useTranslation();
  return (
    <div className="tutorial-ui tutorial-picker" role="dialog">
      <header className="tutorial-picker-title">
        <span>{t("tutorial.picker.title")}</span>
        <span aria-hidden="true">✕</span>
      </header>
      <div className="tutorial-picker-path">
        <span aria-hidden="true">📁</span> {picker.folder}
      </div>
      <div className="tutorial-picker-body">
        <aside className="tutorial-picker-places">
          <span>{t("tutorial.picker.folder")}</span>
          <strong>📁 {picker.folder}</strong>
        </aside>
        <div className="tutorial-picker-list">
          <div className="tutorial-picker-head">
            <span>{t("tutorial.picker.name")}</span>
            <span>{t("tutorial.picker.type")}</span>
          </div>
          {picker.files.map((file) => (
            <div
              key={file}
              data-picker-file={file}
              className={
                "tutorial-picker-row" +
                (picker.selected === file ? " tutorial-picker-selected" : "")
              }
            >
              <span>🧊 {file}</span>
              <span>{t("tutorial.picker.typeGlb")}</span>
            </div>
          ))}
        </div>
      </div>
      <footer className="tutorial-picker-footer">
        <label>
          {t("tutorial.picker.fileName")}
          <span className="tutorial-picker-field">{picker.selected ?? ""}</span>
        </label>
        <span className="tutorial-picker-filter">
          {t("tutorial.picker.filter")}
        </span>
        <span className="tutorial-picker-buttons">
          <span
            className="tutorial-button tutorial-button-primary"
            data-picker-open
          >
            {t("tutorial.picker.open")}
          </span>
          <span className="tutorial-button">{t("tutorial.picker.cancel")}</span>
        </span>
      </footer>
    </div>
  );
}
