import { describe, expect, it } from "vitest";

import {
  PRESENCE_STORAGE_KEY,
  isPresenceStatus,
  readPresenceStatus,
  writePresenceStatus,
  type PresenceStatus,
} from "./AppTopBar.utils";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
    data,
  };
}

describe("readPresenceStatus", () => {
  it("defaults to online when nothing is stored", () => {
    expect(readPresenceStatus(memoryStorage())).toBe("online");
  });

  it.each(["online", "away", "busy", "offline"] as const)(
    "returns the stored status %s",
    (status: PresenceStatus) => {
      const storage = memoryStorage({ [PRESENCE_STORAGE_KEY]: status });
      expect(readPresenceStatus(storage)).toBe(status);
    },
  );

  it("falls back to online for an unknown value", () => {
    const storage = memoryStorage({ [PRESENCE_STORAGE_KEY]: "connected" });
    expect(readPresenceStatus(storage)).toBe("online");
  });

  it("falls back to online when storage throws", () => {
    expect(
      readPresenceStatus({
        getItem: () => {
          throw new Error("storage unavailable");
        },
      }),
    ).toBe("online");
  });
});

describe("writePresenceStatus", () => {
  it("persists the choice under the presence key", () => {
    const storage = memoryStorage();
    writePresenceStatus("busy", storage);
    expect(storage.data[PRESENCE_STORAGE_KEY]).toBe("busy");
    expect(readPresenceStatus(storage)).toBe("busy");
  });
});

describe("isPresenceStatus", () => {
  it("rejects empty and unrelated strings", () => {
    expect(isPresenceStatus(null)).toBe(false);
    expect(isPresenceStatus(undefined)).toBe(false);
    expect(isPresenceStatus("")).toBe(false);
    expect(isPresenceStatus("Online")).toBe(false);
  });
});
