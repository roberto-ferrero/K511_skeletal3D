import { Box } from "@mantine/core";
import React from "react";

import styles from "./SpriteThumbnail.module.css";

interface SpriteThumbnailProps {
  imageUrl: string;
  alt: string;
  scale: number;
  left: number;
  top: number;
}

export function SpriteThumbnail({
  imageUrl,
  alt,
  scale,
  left,
  top,
}: SpriteThumbnailProps) {
  return (
    <Box
      className={styles.container}
      style={
        {
          "--scale": scale,
          "--left": `${left}px`,
          "--top": `${top}px`,
        } as React.CSSProperties
      }
    >
      <img src={imageUrl} alt={alt} className={styles.image} />
    </Box>
  );
}
