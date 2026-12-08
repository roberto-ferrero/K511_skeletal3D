import { useEffect, useState } from "react";
import type { Texture } from "three";
import { loadNoCodeSpriteTexture } from "@shared/utils/loadNoCodeSpriteTexture";

export function useNoCodeSpriteTexture(url: string) {
  const [texture, setTexture] = useState<Texture | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setTexture(null);
    setFailed(false);

    if (!url) {
      return;
    }

    void loadNoCodeSpriteTexture(url)
      .then((loaded) => {
        if (!cancelled) setTexture(loaded);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return { texture, failed };
}
