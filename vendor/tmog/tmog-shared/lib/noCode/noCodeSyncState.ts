let syncingFromHat = false;
let syncingFromGraph = false;

export function isSyncingFromHat(): boolean {
  return syncingFromHat;
}

export function isSyncingFromGraph(): boolean {
  return syncingFromGraph;
}

export async function runWithHatSync<T>(fn: () => Promise<T>): Promise<T> {
  syncingFromHat = true;
  try {
    return await fn();
  } finally {
    syncingFromHat = false;
  }
}

export async function runWithGraphSync<T>(fn: () => Promise<T>): Promise<T> {
  syncingFromGraph = true;
  try {
    return await fn();
  } finally {
    syncingFromGraph = false;
  }
}
