import type {
  BtnEntry,
  BtnName,
  GamepadData,
  GamepadType,
} from "@/types/inputSystem";

// prettier-ignore
const CONTROLLER_BUTTONS: BtnEntry[] = [
  { index: 0,  xbox: "A",    ps: "Cross",    switch: "B",       location: "Bottom right" },
  { index: 1,  xbox: "B",    ps: "Circle",   switch: "A",       location: "Right right" },
  { index: 2,  xbox: "X",    ps: "Square",   switch: "Y",       location: "Left right" },
  { index: 3,  xbox: "Y",    ps: "Triangle", switch: "X",       location: "Top right" },
  { index: 4,  xbox: "LB",   ps: "L1",       switch: "L",       location: "Left bumper" },
  { index: 5,  xbox: "RB",   ps: "R1",       switch: "R",       location: "Right bumper" },
  { index: 6,  xbox: "LT",   ps: "L2",       switch: "ZL",      location: "Left trigger" },
  { index: 7,  xbox: "RT",   ps: "R2",       switch: "ZR",      location: "Right trigger" },
  { index: 8,  xbox: "View", ps: "Share",    switch: "-",       location: "Left center" },
  { index: 9,  xbox: "Menu", ps: "Options",  switch: "+",       location: "Right center" },
  { index: 10, xbox: "L3",   ps: "L Thumb",  switch: "L Stick", location: "Left stick press" },
  { index: 11, xbox: "R3",   ps: "R Thumb",  switch: "R Stick", location: "Right stick press" },
  { index: 12, xbox: "Up",   ps: "Up",       switch: "Up",      location: "D-pad up" },
  { index: 13, xbox: "Down", ps: "Down",     switch: "Down",    location: "D-pad down" },
  { index: 14, xbox: "Left", ps: "Left",     switch: "Left",    location: "D-pad left" },
  { index: 15, xbox: "Right",ps: "Right",    switch: "Right",   location: "D-pad right" },
];

// prettier-ignore
export const KEY_CODES = [
  // Letters
  "KeyA", "KeyB", "KeyC", "KeyD", "KeyE", "KeyF", "KeyG", "KeyH", "KeyI",
  "KeyJ", "KeyK", "KeyL", "KeyM", "KeyN", "KeyO", "KeyP", "KeyQ", "KeyR",
  "KeyS", "KeyT", "KeyU", "KeyV", "KeyW", "KeyX", "KeyY", "KeyZ",
  // Digits
  "Digit0", "Digit1", "Digit2", "Digit3", "Digit4",
  "Digit5", "Digit6", "Digit7", "Digit8", "Digit9",
  // Function keys
  "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12",
  // Arrows
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  // Modifiers
  "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight",
  "AltLeft", "AltRight", "MetaLeft", "MetaRight",
  // Whitespace & editing
  "Space", "Enter", "Tab", "Escape", "Backspace", "Delete", "Insert",
  // Navigation
  "Home", "End", "PageUp", "PageDown",
  // Punctuation & symbols
  "Backquote", "Minus", "Equal", "BracketLeft", "BracketRight",
  "Backslash", "Semicolon", "Quote", "Comma", "Period", "Slash",
  // Lock keys
  "CapsLock", "NumLock", "ScrollLock",
  // Numpad
  "Numpad0", "Numpad1", "Numpad2", "Numpad3", "Numpad4",
  "Numpad5", "Numpad6", "Numpad7", "Numpad8", "Numpad9",
  "NumpadAdd", "NumpadSubtract", "NumpadMultiply", "NumpadDivide",
  "NumpadDecimal", "NumpadEnter",
  // Misc
  "PrintScreen", "Pause", "ContextMenu",
];

export const AXIS_CODES = ["Left X", "Left Y", "Right X", "Right Y"];

export const MOUSE_CODES = [
  "Mouse X",
  "Mouse Y",
  "Mouse Left Button",
  "Mouse Right Button",
  "Mouse Mid Button",
];

const byIndex = new Map<number, BtnEntry>(
  CONTROLLER_BUTTONS.map((b) => [b.index, b]),
);

const byName = new Map<string, BtnEntry>(
  CONTROLLER_BUTTONS.flatMap((b) => [
    [`xbox:${b.xbox}`, b],
    [`ps:${b.ps}`, b],
    [`switch:${b.switch}`, b],
  ]),
);

export const getButtonByIndex = (index: number) => byIndex.get(index);

export const getButtonNames = (type: GamepadType): string[] =>
  CONTROLLER_BUTTONS.map((b) => b[type]);

export const getButtonByName = (type: GamepadType, name: BtnName) =>
  byName.get(`${type}:${name}`);

const getControllerType = (gamepad: Gamepad): GamepadType => {
  const id = gamepad.id.toLowerCase();
  if (id.includes("xbox")) return "xbox";
  if (id.includes("nintendo") || id.includes("switch")) return "switch";
  if (
    id.includes("wireless controller") ||
    id.includes("dualshock") ||
    id.includes("dual")
  )
    return "ps";
  return "xbox"; // default to xbox
};

const WHEEL_PIXELS_PER_LINE = 16;
const WHEEL_PIXELS_PER_PAGE = 100;

/** Browsers report wheel deltas in pixels, lines or pages — normalize to pixels. */
function normalizeWheelDelta(event: WheelEvent): number {
  if (event.deltaMode === 1) {
    return event.deltaY * WHEEL_PIXELS_PER_LINE;
  }
  if (event.deltaMode === 2) {
    return event.deltaY * WHEEL_PIXELS_PER_PAGE;
  }
  return event.deltaY;
}

class GameInputAPI {
  private eventQueue: {
    type: "key" | "mouse";
    code: string | number;
    pressed: boolean;
  }[] = [];
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private wheelDeltaY = 0;

  public gamepads = new Map<string, GamepadData>();
  public pressedKeys = new Set<string>();
  public pressedMouseButtons = new Set<number>();
  public mouseAxis = { x: 0, y: 0 };
  /** Wheel scroll accumulated during the last frame, in pixels (deltaY). */
  public wheelAxis = { y: 0 };

  private loopID: number | null = null;
  private listenersAttached = false;

  private attachListeners() {
    if (this.listenersAttached) return;
    this.listenersAttached = true;
    window.addEventListener("gamepadconnected", (e) => {
      const gp = e.gamepad;
      this.gamepads.set(gp.id, {
        type: getControllerType(gp),
        gamepad: gp,
        pressedButtons: new Set(),
        axes: { leftX: 0, leftY: 0, rightX: 0, rightY: 0 },
        analogTrigger: { left: 0, right: 0 },
      });
    });
    window.addEventListener("gamepaddisconnected", (e) => {
      this.gamepads.delete(e.gamepad.id);
    });
    window.addEventListener(
      "keydown",
      (e) => {
        this.eventQueue.push({ type: "key", code: e.code, pressed: true });
      },
      true,
    );
    window.addEventListener(
      "keyup",
      (e) => {
        this.eventQueue.push({ type: "key", code: e.code, pressed: false });
      },
      true,
    );
    window.addEventListener(
      "mousedown",
      (e) => {
        this.eventQueue.push({ type: "mouse", code: e.button, pressed: true });
      },
      true,
    );
    window.addEventListener(
      "mouseup",
      (e) => {
        this.eventQueue.push({ type: "mouse", code: e.button, pressed: false });
      },
      true,
    );
    window.addEventListener(
      "mousemove",
      (e) => {
        this.mouseDeltaX += e.movementX;
        this.mouseDeltaY += e.movementY;
      },
      true,
    );
    window.addEventListener(
      "wheel",
      (e) => {
        this.wheelDeltaY += normalizeWheelDelta(e);
      },
      { capture: true, passive: true },
    );
  }

  private flushEvents() {
    for (const event of this.eventQueue) {
      if (event.type === "key") {
        if (event.pressed) this.pressedKeys.add(event.code as string);
        else this.pressedKeys.delete(event.code as string);
      } else {
        if (event.pressed) this.pressedMouseButtons.add(event.code as number);
        else this.pressedMouseButtons.delete(event.code as number);
      }
    }
    this.eventQueue.length = 0;

    this.mouseAxis.x = this.mouseDeltaX;
    this.mouseAxis.y = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    this.wheelAxis.y = this.wheelDeltaY;
    this.wheelDeltaY = 0;
  }

  private refreshSnapshots() {
    for (const gp of navigator.getGamepads()) {
      if (!gp) continue;
      const existing = this.gamepads.get(gp.id);
      if (existing) existing.gamepad = gp;
    }
  }

  private poll() {
    for (const [, controller] of this.gamepads) {
      const { buttons } = controller.gamepad;
      for (let i = 0; i < buttons.length; i++) {
        if (buttons[i].pressed) {
          controller.pressedButtons.add(i);
        } else {
          controller.pressedButtons.delete(i);
        }
      }
      controller.axes = {
        leftX: controller.gamepad.axes[0],
        leftY: controller.gamepad.axes[1],
        rightX: controller.gamepad.axes[2],
        rightY: controller.gamepad.axes[3],
      };
      controller.analogTrigger = {
        left: controller.gamepad.axes[4],
        right: controller.gamepad.axes[5],
      };
    }
  }

  public update() {
    this.attachListeners();
    this.refreshSnapshots();
    this.flushEvents();
    this.poll();
  }

  private loop() {
    this.update();
    this.loopID = requestAnimationFrame(() => this.loop());
  }

  /**
   * Starts an internal rAF loop that polls gamepad state every frame.
   * Prefer calling `update()` directly from your own game loop for
   * deterministic ordering of input reads and rendering.
   */
  public startScan() {
    if (this.loopID === null) {
      console.warn(
        "[GamepadAPI] startScan uses its own rAF loop. " +
          "If you have a game loop, call gamepadAPI.update() from it instead.",
      );
      this.loop();
    }
  }

  public stopScan() {
    if (this.loopID !== null) {
      cancelAnimationFrame(this.loopID);
      this.loopID = null;
    }
  }
}

export const gameInputAPI = new GameInputAPI();
