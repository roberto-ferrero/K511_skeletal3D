import { Channel, Socket } from "phoenix";

import type { ChannelState } from "../../types/phoenix";

export interface ChannelInfo {
  channel: Channel;
  state: ChannelState;
  listeners: Map<number, () => void>;
}
export interface State {
  socket: Socket | null;
  isConnected: boolean;
  channels: Map<string, ChannelInfo>;
}
export interface PushResponse {
  status: "ok" | "error" | "timeout";
  response?: unknown;
}
