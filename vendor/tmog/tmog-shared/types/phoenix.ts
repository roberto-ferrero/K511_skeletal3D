import { Channel, Socket } from "phoenix";

export type ChannelState =
  | "closed"
  | "errored"
  | "joined"
  | "joining"
  | "leaving";

export interface ChannelMessage<T = unknown> {
  event: string;
  payload: T;
}

export interface ChannelErrorPayload {
  reason: string;
}

export interface ChannelJoinPayload {
  [key: string]: unknown;
}

export interface UseSocketOptions {
  url?: string;
  params?: () => Record<string, unknown> | Record<string, unknown>;
  onOpen?: (socket: Socket) => void;
  onClose?: (socket: Socket) => void;
  onError?: (socket: Socket, error: unknown) => void;
}

export interface UseChannelOptions<TJoinPayload = ChannelJoinPayload> {
  socket: Socket | null;
  topic: string;
  params?: TJoinPayload;
  onJoin?: (channel: Channel) => void;
  onError?: (channel: Channel, error: ChannelErrorPayload) => void;
  onClose?: (channel: Channel) => void;
}

export interface UseChannelEventOptions<TPayload = unknown> {
  channel: Channel | null;
  event: string;
  onEvent: (payload: TPayload) => void;
}

export type PushStatus = "ok" | "error" | "timeout";

export interface PushResponse<T = unknown> {
  status: PushStatus;
  response?: T;
}
