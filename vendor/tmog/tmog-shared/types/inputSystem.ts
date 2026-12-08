// prettier-ignore
export type BtnLocation = 'Bottom right' | 'Right right' | 'Left right' | 'Top right' | 'Left bumper' | 'Right bumper' | 'Left trigger' | 'Right trigger' | 'Left center' | 'Right center' | 'Left stick press' | 'Right stick press' | 'D-pad up' | 'D-pad down' | 'D-pad left' | 'D-pad right';
// prettier-ignore
export type XboxBtn     = 'A'            | 'B'           | 'X'          | 'Y'         | 'LB'          | 'RB'           | 'LT'           | 'RT'            | 'View'        | 'Menu'         | 'L3'               | 'R3'                | 'Up'       | 'Down'       | 'Left'       | 'Right';
// prettier-ignore
export type PsBtn       = 'Cross'        | 'Circle'      | 'Square'     | 'Triangle'  | 'L1'          | 'R1'           | 'L2'           | 'R2'            | 'Share'       | 'Options'      | 'L Thumb'          | 'R Thumb'           | 'Up'       | 'Down'       | 'Left'       | 'Right';
// prettier-ignore
export type SwitchBtn   = 'B'            | 'A'           | 'Y'          | 'X'         | 'L'           | 'R'            | 'ZL'           | 'ZR'            | '-'           | '+'            | 'L Stick'          | 'R Stick'           | 'Up'       | 'Down'       | 'Left'       | 'Right';

export type BtnName = XboxBtn | PsBtn | SwitchBtn;

export interface BtnEntry {
  index: number;
  xbox: XboxBtn;
  ps: PsBtn;
  switch: SwitchBtn;
  location: BtnLocation;
}

export type GamepadType = "xbox" | "ps" | "switch";

export interface GamepadData {
  type: GamepadType;
  gamepad: Gamepad;
  pressedButtons: Set<number>;
  axes: {
    leftX: number;
    leftY: number;
    rightX: number;
    rightY: number;
  };
  analogTrigger: {
    left: number;
    right: number;
  };
}
