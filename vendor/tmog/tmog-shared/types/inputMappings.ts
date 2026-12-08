export type GamepadPlatform = "xbox" | "ps" | "switch";

export type MouseButton = "left" | "right" | "middle";
export type MouseAxis = "x" | "y";
export type GamepadStick = "left" | "right";
export type GamepadTrigger = "left" | "right";
export type TargetAxis = "x" | "y";

export type InputSource =
  | { kind: "keyboard"; key: string }
  | { kind: "mouse_button"; button: MouseButton }
  | { kind: "mouse_axis"; axis: MouseAxis }
  | { kind: "gamepad_button"; platform: GamepadPlatform; button: string }
  | { kind: "gamepad_stick"; platform: GamepadPlatform; stick: GamepadStick }
  | {
      kind: "gamepad_trigger";
      platform: GamepadPlatform;
      trigger: GamepadTrigger;
    };

export type InputDeviceType =
  | "keyboard"
  | "mouse"
  | "gamepad-xbox"
  | "gamepad-ps"
  | "gamepad-switch";

export interface CommandBinding {
  id: string;
  source: InputSource;
  threshold?: number;
}

export interface AxisBinding {
  id: string;
  source: InputSource;
  targetAxis: TargetAxis;
  pressValue?: number;
  invert?: boolean;
  deadzone?: number;
}

export interface CommandMapping {
  id: string;
  name: string;
  description?: string;
  bindings: CommandBinding[];
}

export interface AxisMapping {
  id: string;
  name: string;
  description?: string;
  bindings: AxisBinding[];
}

export interface CaptureTarget {
  mappingType: "command" | "axis";
  mappingId: string;
  bindingId: string;
}
