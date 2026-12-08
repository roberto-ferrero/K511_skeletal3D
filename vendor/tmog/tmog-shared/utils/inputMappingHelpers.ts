import type {
  AxisBinding,
  AxisMapping,
  CommandBinding,
  CommandMapping,
  GamepadPlatform,
  InputDeviceType,
  InputSource,
} from "../types/inputMappings";

import {
  AXIS_CODES,
  KEY_CODES,
  MOUSE_CODES,
  getButtonNames,
} from "./gameInputAPI";

const MOUSE_BUTTON_LABELS: Record<string, string> = {
  left: "Mouse Left Button",
  right: "Mouse Right Button",
  middle: "Mouse Mid Button",
};

const MOUSE_AXIS_LABELS: Record<string, string> = {
  x: "Mouse X",
  y: "Mouse Y",
};

const STICK_LABELS: Record<string, string> = {
  left: "Left Stick",
  right: "Right Stick",
};

const TRIGGER_LABELS: Record<string, string> = {
  left: "Left Trigger",
  right: "Right Trigger",
};

export function getSourceDisplayName(source: InputSource): string {
  switch (source.kind) {
    case "keyboard":
      return source.key || "None";
    case "mouse_button":
      return MOUSE_BUTTON_LABELS[source.button] ?? source.button;
    case "mouse_axis":
      return MOUSE_AXIS_LABELS[source.axis] ?? source.axis;
    case "gamepad_button":
      return source.button || "None";
    case "gamepad_stick":
      return STICK_LABELS[source.stick] ?? source.stick;
    case "gamepad_trigger":
      return TRIGGER_LABELS[source.trigger] ?? source.trigger;
  }
}

export function getDeviceType(source: InputSource): InputDeviceType {
  switch (source.kind) {
    case "keyboard":
      return "keyboard";
    case "mouse_button":
    case "mouse_axis":
      return "mouse";
    case "gamepad_button":
    case "gamepad_stick":
    case "gamepad_trigger":
      return `gamepad-${source.platform}` as InputDeviceType;
  }
}

export function createEmptySource(device: InputDeviceType): InputSource {
  switch (device) {
    case "keyboard":
      return { kind: "keyboard", key: "" };
    case "mouse":
      return { kind: "mouse_button", button: "left" };
    case "gamepad-xbox":
      return { kind: "gamepad_button", platform: "xbox", button: "" };
    case "gamepad-ps":
      return { kind: "gamepad_button", platform: "ps", button: "" };
    case "gamepad-switch":
      return { kind: "gamepad_button", platform: "switch", button: "" };
  }
}

export function isAnalogSource(source: InputSource): boolean {
  return (
    source.kind === "mouse_axis" ||
    source.kind === "gamepad_stick" ||
    source.kind === "gamepad_trigger"
  );
}

export function getPlatformFromDevice(
  device: InputDeviceType,
): GamepadPlatform | null {
  switch (device) {
    case "gamepad-xbox":
      return "xbox";
    case "gamepad-ps":
      return "ps";
    case "gamepad-switch":
      return "switch";
    default:
      return null;
  }
}

export interface SourceOption {
  value: string;
  label: string;
}

export const getSourceOptions = (device: InputDeviceType): SourceOption[] => {
  switch (device) {
    case "keyboard":
      return KEY_CODES.map((code) => ({ value: code, label: code }));
    case "mouse":
      return MOUSE_CODES.map((code) => ({ value: code, label: code }));
    case "gamepad-xbox":
      return [
        ...getButtonNames("xbox").map((name) => ({ value: name, label: name })),
        ...AXIS_CODES.map((code) => ({ value: code, label: code })),
      ];
    case "gamepad-ps":
      return [
        ...getButtonNames("ps").map((name) => ({ value: name, label: name })),
        ...AXIS_CODES.map((code) => ({ value: code, label: code })),
      ];
    case "gamepad-switch":
      return [
        ...getButtonNames("switch").map((name) => ({
          value: name,
          label: name,
        })),
        ...AXIS_CODES.map((code) => ({ value: code, label: code })),
      ];
  }
};

export const parseSourceFromCapture = (
  device: InputDeviceType,
  capturedKey: string,
): InputSource => {
  switch (device) {
    case "keyboard":
      return { kind: "keyboard", key: capturedKey };
    case "mouse":
      if (capturedKey === "Mouse X") {
        return { kind: "mouse_axis", axis: "x" };
      } else if (capturedKey === "Mouse Y") {
        return { kind: "mouse_axis", axis: "y" };
      } else if (capturedKey === "Mouse Left Button") {
        return { kind: "mouse_button", button: "left" };
      } else if (capturedKey === "Mouse Right Button") {
        return { kind: "mouse_button", button: "right" };
      } else if (capturedKey === "Mouse Mid Button") {
        return { kind: "mouse_button", button: "middle" };
      }
      return { kind: "mouse_button", button: "left" };
    case "gamepad-xbox":
    case "gamepad-ps":
    case "gamepad-switch": {
      const platform = getPlatformFromDevice(device)!;
      if (AXIS_CODES.includes(capturedKey)) {
        const stick = capturedKey.startsWith("Left") ? "left" : "right";
        return {
          kind: "gamepad_stick",
          platform,
          stick: stick as "left" | "right",
        };
      }
      return { kind: "gamepad_button", platform, button: capturedKey };
    }
  }
};

export const getSourceValue = (source: InputSource): string => {
  switch (source.kind) {
    case "keyboard":
      return source.key;
    case "mouse_button":
      return MOUSE_BUTTON_LABELS[source.button] ?? "";
    case "mouse_axis":
      return MOUSE_AXIS_LABELS[source.axis] ?? "";
    case "gamepad_button":
      return source.button;
    case "gamepad_stick":
      return source.stick === "left" ? "Left X" : "Right X";
    case "gamepad_trigger":
      return source.trigger === "left" ? "Left Trigger" : "Right Trigger";
  }
};

export const isSourceEmpty = (source: InputSource): boolean => {
  switch (source.kind) {
    case "keyboard":
      return source.key === "";
    case "mouse_button":
    case "mouse_axis":
      return false;
    case "gamepad_button":
      return source.button === "";
    case "gamepad_stick":
    case "gamepad_trigger":
      return false;
  }
};

export const newCommandBinding = (): CommandBinding => ({
  id: crypto.randomUUID(),
  source: { kind: "keyboard", key: "" },
});

export const newAxisBinding = (): AxisBinding => ({
  id: crypto.randomUUID(),
  source: { kind: "keyboard", key: "" },
  targetAxis: "x",
  pressValue: 1,
});

const updateCommandMappingBindings = (
  commands: CommandMapping[],
  mappingId: string,
  transform: (bindings: CommandBinding[]) => CommandBinding[],
): CommandMapping[] =>
  commands.map((c) =>
    c.id === mappingId ? { ...c, bindings: transform(c.bindings) } : c,
  );

const updateAxisMappingBindings = (
  axes: AxisMapping[],
  mappingId: string,
  transform: (bindings: AxisBinding[]) => AxisBinding[],
): AxisMapping[] =>
  axes.map((a) =>
    a.id === mappingId ? { ...a, bindings: transform(a.bindings) } : a,
  );

export const updateCommandBindingSource = (
  commands: CommandMapping[],
  mappingId: string,
  bindingId: string,
  source: InputSource,
): CommandMapping[] =>
  updateCommandMappingBindings(commands, mappingId, (bindings) =>
    bindings.map((b) => (b.id === bindingId ? { ...b, source } : b)),
  );

export const updateCommandBinding = (
  commands: CommandMapping[],
  mappingId: string,
  bindingId: string,
  patch: Partial<CommandBinding>,
): CommandMapping[] =>
  updateCommandMappingBindings(commands, mappingId, (bindings) =>
    bindings.map((b) => (b.id === bindingId ? { ...b, ...patch } : b)),
  );

export const updateAxisBindingSource = (
  axes: AxisMapping[],
  mappingId: string,
  bindingId: string,
  source: InputSource,
): AxisMapping[] =>
  updateAxisMappingBindings(axes, mappingId, (bindings) =>
    bindings.map((b) => (b.id === bindingId ? { ...b, source } : b)),
  );

export const updateAxisBinding = (
  axes: AxisMapping[],
  mappingId: string,
  bindingId: string,
  patch: Partial<AxisBinding>,
): AxisMapping[] =>
  updateAxisMappingBindings(axes, mappingId, (bindings) =>
    bindings.map((b) => (b.id === bindingId ? { ...b, ...patch } : b)),
  );

export const addCommandBinding = (
  commands: CommandMapping[],
  mappingId: string,
): CommandMapping[] =>
  updateCommandMappingBindings(commands, mappingId, (bindings) => [
    ...bindings,
    newCommandBinding(),
  ]);

export const addAxisBinding = (
  axes: AxisMapping[],
  mappingId: string,
): AxisMapping[] =>
  updateAxisMappingBindings(axes, mappingId, (bindings) => [
    ...bindings,
    newAxisBinding(),
  ]);

export const removeCommandBinding = (
  commands: CommandMapping[],
  mappingId: string,
  bindingId: string,
): CommandMapping[] =>
  updateCommandMappingBindings(commands, mappingId, (bindings) =>
    bindings.filter((b) => b.id !== bindingId),
  );

export const removeAxisBinding = (
  axes: AxisMapping[],
  mappingId: string,
  bindingId: string,
): AxisMapping[] =>
  updateAxisMappingBindings(axes, mappingId, (bindings) =>
    bindings.filter((b) => b.id !== bindingId),
  );
