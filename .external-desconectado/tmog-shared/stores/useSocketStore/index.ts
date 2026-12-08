import { create } from "zustand";
import { Socket } from "phoenix";
import type { AxiosRequestConfig } from "axios";
import { apiGet } from "@shared/api/client";

import { State, ChannelInfo, PushResponse } from "./types";

let listenerIdCounter = 0;
let connectPromise: Promise<void> | null = null;
const joinPromises = new Map<string, Promise<void>>();

export const useSocketStore = create<State>()(() => ({
  socket: null,
  isConnected: false,
  channels: new Map(),
}));

function resolveSocketEndpoint(): string {
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "");
  if (base) {
    return `${base}/socket`;
  }
  return "/socket";
}

async function resolveSocketToken(): Promise<string> {
  const existing = window.userToken?.trim();
  if (existing) return existing;

  const { token } = await apiGet<{ token: string }>("/api/v1/socket-token", {
    skipAuthRedirect: true,
  } as AxiosRequestConfig & { skipAuthRedirect: boolean });
  window.userToken = token;
  return token;
}

async function connectInternal(): Promise<void> {
  const { getState: get, setState: set } = useSocketStore;
  const { socket: existingSocket, isConnected } = get();

  if (existingSocket?.isConnected() || (existingSocket && isConnected)) {
    return;
  }

  if (existingSocket) {
    existingSocket.disconnect();
  }

  const socketEndpoint = resolveSocketEndpoint();
  const token = await resolveSocketToken();

  const newSocket = new Socket(socketEndpoint, {
    params: { token },
  });

  await new Promise<void>((resolve, reject) => {
    newSocket.onOpen(() => {
      set({ isConnected: true });
      resolve();
    });
    newSocket.onClose(() => set({ isConnected: false }));
    newSocket.onError(() => {
      set({ isConnected: false });
      reject(new Error("Socket connection error"));
    });
    newSocket.connect();
    set({ socket: newSocket });
  });
}

/**
 * Opens a connection to the Phoenix socket.
 * Fetches a socket token when running as a standalone SPA and resolves once open.
 */
export function connect(): Promise<void> {
  const { socket, isConnected } = useSocketStore.getState();
  if (socket?.isConnected() || (socket && isConnected)) {
    return Promise.resolve();
  }

  if (!connectPromise) {
    connectPromise = connectInternal().catch((error) => {
      connectPromise = null;
      throw error;
    });
  }

  return connectPromise;
}

/**
 * Disconnects the socket
 * no-op if the socket is not connected
 */
export function disconnect() {
  connectPromise = null;
  joinPromises.clear();
  const { getState: get, setState: set } = useSocketStore;
  const { socket, channels } = get();
  channels.forEach((info) => {
    info.listeners.forEach((cleanup) => cleanup());
    info.channel.leave();
  });
  socket?.disconnect();
  set({ socket: null, isConnected: false, channels: new Map() });
}

/**
 * Joins the channel identified by 'topic'.
 * Ensures the socket is connected before joining.
 *
 * @param topic Channel name
 * @returns Promise<void>
 */
export async function joinChannel(topic: string) {
  await connect();

  const { channels } = useSocketStore.getState();
  const existing = channels.get(topic);
  if (existing?.state === "joined") return;

  const inFlight = joinPromises.get(topic);
  if (inFlight) {
    await inFlight;
    return;
  }

  const promise = joinChannelInternal(topic);
  joinPromises.set(topic, promise);

  try {
    await promise;
  } finally {
    joinPromises.delete(topic);
  }
}

async function joinChannelInternal(topic: string) {
  const { getState: get, setState: set } = useSocketStore;
  const { socket, channels } = get();

  if (!socket) throw new Error("Socket not connected");

  const stale = channels.get(topic);
  if (stale && stale.state !== "joined") {
    stale.listeners.forEach((cleanup) => cleanup());
    stale.channel.leave();
    set((state) => {
      const next = new Map(state.channels);
      next.delete(topic);
      return { channels: next };
    });
  }

  const channel = socket.channel(topic);

  const channelInfo: ChannelInfo = {
    channel,
    state: "joining",
    listeners: new Map(),
  };

  const updateChannelState =
    (newState: ChannelInfo["state"]) => (storeState: State) => {
      const newChannels = new Map(storeState.channels);
      const info = newChannels.get(topic);
      if (info) {
        info.state = newState;
        newChannels.set(topic, info);
      }
      return { channels: newChannels };
    };

  set((state) => ({
    channels: new Map(state.channels).set(topic, channelInfo),
  }));

  channel.onError(() => {
    set(updateChannelState("errored"));
  });

  channel.onClose(() => {
    set(updateChannelState("closed"));
  });

  await new Promise<void>((resolve, reject) => {
    channel
      .join()
      .receive("ok", () => {
        set(updateChannelState("joined"));
        resolve();
      })
      .receive("error", (err) => {
        set(updateChannelState("errored"));
        reject(err);
      });
  });
}

/**
 * Leaves the channel and cleans up any listeners on this channel.
 * no-op if the channel is not joined
 *
 * @param topic Channel name
 * @returns void
 */
export async function leaveChannel(topic: string) {
  const { getState: get, setState: set } = useSocketStore;
  const { channels } = get();
  const channelInfo = channels.get(topic);
  if (!channelInfo) return;

  channelInfo.listeners.forEach((cleanup) => cleanup());
  channelInfo.channel.leave();

  set((state) => {
    const newChannels = new Map(state.channels);
    newChannels.delete(topic);
    return { channels: newChannels };
  });
}

/**
 * Pushes a message to a channel
 * @param topic Channel name to push
 * @param event Name of the event to push
 * @param payload The payload of the message
 * @returns Promise<PushResponse>
 */
export async function pushToChannel(
  topic: string,
  event: string,
  payload: object,
): Promise<PushResponse> {
  const { getState: get } = useSocketStore;
  const { channels } = get();
  const channelInfo = channels.get(topic);

  if (!channelInfo) {
    throw new Error(`Channel ${topic} not joined`);
  }

  return new Promise((resolve) => {
    channelInfo.channel
      .push(event, payload as object)
      .receive("ok", (response) => {
        resolve({ status: "ok", response });
      })
      .receive("error", (response) => {
        resolve({ status: "error", response });
      })
      .receive("timeout", () => {
        resolve({ status: "timeout", response: undefined });
      });
  });
}

/**
 * Calls 'handler' when 'event' received on channel 'topic'.
 * Throws if not joined to channel.
 * @param topic Channel name to listen to
 * @param event Event name to listen to
 * @param handler Callback when the event happens
 * @returns void
 */
export async function onChannelEvent<T extends object>(
  topic: string,
  event: string,
  handler: (payload: T) => void,
) {
  const { getState: get } = useSocketStore;
  const { channels } = get();
  const channelInfo = channels.get(topic);

  if (!channelInfo) {
    throw new Error(`Channel ${topic} not joined`);
  }

  const ref = channelInfo.channel.on(event, handler);
  const listenerId = listenerIdCounter++;

  const cleanup = () => {
    channelInfo.channel.off(event, ref);
    channelInfo.listeners.delete(listenerId);
  };

  channelInfo.listeners.set(listenerId, cleanup);

  return cleanup;
}

/**
 * Gets the state of a channel. Undefined if not joined
 * @param topic Channel name to get the state
 * @returns State of the channel
 */
export async function getChannelState(topic: string) {
  const { getState: get } = useSocketStore;
  return get().channels.get(topic)?.state;
}
