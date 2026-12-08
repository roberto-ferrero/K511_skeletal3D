import { Socket } from "phoenix";
import {
  useSocketStore,
  connect,
  disconnect,
  joinChannel,
  leaveChannel,
  pushToChannel,
  onChannelEvent,
  getChannelState,
} from ".";
import { apiGet } from "@shared/api/client";

vi.mock("@shared/api/client", () => ({
  apiGet: vi.fn().mockResolvedValue({ token: "api-token" }),
}));

// Mock Phoenix Socket
vi.mock("phoenix", () => {
  const mockChannel = {
    join: vi.fn().mockReturnValue({
      receive: vi.fn(function (this: any, status: string, callback: any) {
        if (status === "ok") {
          setTimeout(() => callback(), 0);
        }
        return this;
      }),
    }),
    leave: vi.fn(),
    push: vi.fn().mockReturnValue({
      receive: vi.fn(function (this: any, status: string, callback: any) {
        if (status === "ok") {
          setTimeout(() => callback({ success: true }), 0);
        }
        return this;
      }),
    }),
    on: vi.fn().mockReturnValue(1),
    off: vi.fn(),
    onError: vi.fn(),
    onClose: vi.fn(),
  };

  return {
    Socket: vi.fn().mockImplementation(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      isConnected: vi.fn().mockReturnValue(false),
      onOpen: vi.fn(),
      onClose: vi.fn(),
      onError: vi.fn(),
      channel: vi.fn().mockReturnValue(mockChannel),
    })),
  };
});

describe("socketStore", () => {
  beforeEach(() => {
    disconnect();
    vi.clearAllMocks();

    // Set window.userToken without replacing the window object — replacing window
    // corrupts window.addEventListener for subsequent test files (Mantine's
    // localStorageColorSchemeManager calls window.addEventListener on mount).
    (window as any).userToken = "test-token";
  });

  afterEach(() => {
    delete (window as any).userToken;
  });

  describe("connect", () => {
    it("should create and connect a new socket", async () => {
      const connectPromise = connect();
      await Promise.resolve(); // let resolveSocketToken microtask run
      const state = useSocketStore.getState();
      const onOpenCallback = (state.socket?.onOpen as any).mock.calls[0][0];
      onOpenCallback();
      await connectPromise;

      expect(state.socket).not.toBeNull();
      expect(state.socket?.connect).toHaveBeenCalled();
    });

    it("fetches socket token with skipAuthRedirect: true when window.userToken is absent", async () => {
      delete (window as any).userToken;

      const connectPromise = connect();

      // apiGet is async — flush microtasks + one event loop tick so both
      // resolveSocketToken and the socket construction complete before asserting.
      await new Promise((r) => setTimeout(r, 0));

      expect(vi.mocked(apiGet)).toHaveBeenCalledWith(
        "/api/v1/socket-token",
        expect.objectContaining({ skipAuthRedirect: true }),
      );

      const state = useSocketStore.getState();
      const onOpenCallback = (state.socket?.onOpen as any).mock.calls[0][0];
      onOpenCallback();
      await connectPromise;
    });

    it("should not create a new socket if already connected", async () => {
      const mockSocket = new Socket("/socket");
      mockSocket.isConnected = vi.fn().mockReturnValue(true);

      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      await connect();

      const state = useSocketStore.getState();
      expect(state.socket).toBe(mockSocket);
    });

    it("should update isConnected state when socket opens", async () => {
      const connectPromise = connect();
      await Promise.resolve(); // let resolveSocketToken microtask run

      const state = useSocketStore.getState();
      const onOpenCallback = (state.socket?.onOpen as any).mock.calls[0][0];

      onOpenCallback();
      await connectPromise;

      expect(useSocketStore.getState().isConnected).toBe(true);
    });
  });

  describe("disconnect", () => {
    it("should disconnect socket and clear all channels", () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            {
              channel: mockChannel,
              state: "joined",
              listeners: new Map([[1, vi.fn()]]),
            },
          ],
        ]),
      });

      disconnect();

      const state = useSocketStore.getState();
      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(mockChannel.leave).toHaveBeenCalled();
      expect(state.socket).toBeNull();
      expect(state.isConnected).toBe(false);
      expect(state.channels.size).toBe(0);
    });
  });

  describe("joinChannel", () => {
    it("should connect and join a channel when socket is missing", async () => {
      const connectPromise = connect();
      await Promise.resolve(); // let resolveSocketToken microtask run
      const state = useSocketStore.getState();
      const onOpenCallback = (state.socket?.onOpen as any).mock.calls[0][0];
      onOpenCallback();
      await connectPromise;

      await joinChannel("test:1");

      expect(useSocketStore.getState().channels.get("test:1")?.state).toBe(
        "joined",
      );
    });

    it("should join a channel and update state", async () => {
      const mockSocket = new Socket("/socket");
      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      await joinChannel("test:1");

      const state = useSocketStore.getState();
      expect(state.channels.has("test:1")).toBe(true);
      expect(state.channels.get("test:1")?.state).toBe("joined");
    });

    it("should not rejoin if already joined", async () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            { channel: mockChannel, state: "joined", listeners: new Map() },
          ],
        ]),
      });

      await joinChannel("test:1");

      // Should still only have one channel
      expect(useSocketStore.getState().channels.size).toBe(1);
    });
  });

  describe("leaveChannel", () => {
    it("should leave channel and cleanup listeners", async () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");
      const mockCleanup = vi.fn();

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            {
              channel: mockChannel,
              state: "joined",
              listeners: new Map([[1, mockCleanup]]),
            },
          ],
        ]),
      });

      await leaveChannel("test:1");

      expect(mockCleanup).toHaveBeenCalled();
      expect(mockChannel.leave).toHaveBeenCalled();
      expect(useSocketStore.getState().channels.has("test:1")).toBe(false);
    });

    it("should be no-op if channel not joined", async () => {
      const mockSocket = new Socket("/socket");
      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      await leaveChannel("test:1");

      // Should not throw
      expect(useSocketStore.getState().channels.size).toBe(0);
    });
  });

  describe("pushToChannel", () => {
    it("should push message to channel and return ok response", async () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            { channel: mockChannel, state: "joined", listeners: new Map() },
          ],
        ]),
      });

      const result = await pushToChannel("test:1", "event", { data: "test" });

      expect(mockChannel.push).toHaveBeenCalledWith("event", { data: "test" });
      expect(result.status).toBe("ok");
    });

    it("should throw if channel not joined", async () => {
      const mockSocket = new Socket("/socket");
      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      await expect(
        pushToChannel("test:1", "event", { data: "test" }),
      ).rejects.toThrow("Channel test:1 not joined");
    });
  });

  describe("onChannelEvent", () => {
    it("should register event handler and return cleanup function", async () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");
      const handler = vi.fn();

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            { channel: mockChannel, state: "joined", listeners: new Map() },
          ],
        ]),
      });

      const cleanup = await onChannelEvent("test:1", "update", handler);

      expect(mockChannel.on).toHaveBeenCalledWith("update", handler);
      expect(typeof cleanup).toBe("function");

      // Test cleanup
      cleanup();
      expect(mockChannel.off).toHaveBeenCalled();
    });

    it("should throw if channel not joined", async () => {
      const mockSocket = new Socket("/socket");
      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      await expect(onChannelEvent("test:1", "update", vi.fn())).rejects.toThrow(
        "Channel test:1 not joined",
      );
    });
  });

  describe("getChannelState", () => {
    it("should return channel state", async () => {
      const mockSocket = new Socket("/socket");
      const mockChannel = mockSocket.channel("test:1");

      useSocketStore.setState({
        socket: mockSocket,
        isConnected: true,
        channels: new Map([
          [
            "test:1",
            { channel: mockChannel, state: "joined", listeners: new Map() },
          ],
        ]),
      });

      const state = await getChannelState("test:1");
      expect(state).toBe("joined");
    });

    it("should return undefined if channel not found", async () => {
      const mockSocket = new Socket("/socket");
      useSocketStore.setState({ socket: mockSocket, isConnected: true });

      const state = await getChannelState("test:1");
      expect(state).toBeUndefined();
    });
  });
});
