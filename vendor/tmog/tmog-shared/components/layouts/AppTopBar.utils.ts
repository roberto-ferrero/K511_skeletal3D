export const PRESENCE_STATUSES = ["online", "away", "busy", "offline"] as const;

export type PresenceStatus = (typeof PRESENCE_STATUSES)[number];

export const PRESENCE_STORAGE_KEY = "tmog.presence.status";

export function isPresenceStatus(
  value: string | null | undefined,
): value is PresenceStatus {
  return (
    value != null && (PRESENCE_STATUSES as readonly string[]).includes(value)
  );
}

export function readPresenceStatus(
  storage: Pick<Storage, "getItem"> = localStorage,
): PresenceStatus {
  try {
    const raw = storage.getItem(PRESENCE_STORAGE_KEY);
    if (isPresenceStatus(raw)) return raw;
  } catch {
    return "online";
  }
  return "online";
}

export function writePresenceStatus(
  status: PresenceStatus,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  storage.setItem(PRESENCE_STORAGE_KEY, status);
}
