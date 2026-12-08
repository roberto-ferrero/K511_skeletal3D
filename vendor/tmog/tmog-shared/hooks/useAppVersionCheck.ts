import { useEffect, useState } from "react";

export const APP_VERSION_POLL_MS = 5 * 60 * 1000;

export function currentAppBuildId(): string {
  return import.meta.env.VITE_APP_BUILD_ID || "dev";
}

/** Local `dev` builds never prompt. A missing remote id is not an update. */
export function isNewerBuild(
  current: string,
  remote: string | undefined,
): boolean {
  if (!current || current === "dev" || !remote) return false;
  return remote !== current;
}

export async function fetchRemoteBuildId(): Promise<string | undefined> {
  const response = await fetch("/version.json", { cache: "no-store" });
  if (!response.ok) return undefined;
  const data = (await response.json()) as { buildId?: unknown };
  return typeof data.buildId === "string" ? data.buildId : undefined;
}

export function useAppVersionCheck(): boolean {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const current = currentAppBuildId();
    if (current === "dev") return;

    let cancelled = false;

    const check = async () => {
      try {
        const remote = await fetchRemoteBuildId();
        if (!cancelled && isNewerBuild(current, remote)) {
          setUpdateAvailable(true);
        }
      } catch {
        // A failed check must not look like a new deploy.
      }
    };

    void check();
    const intervalId = window.setInterval(() => {
      void check();
    }, APP_VERSION_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return updateAvailable;
}
