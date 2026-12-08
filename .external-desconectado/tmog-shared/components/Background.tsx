import { memo } from "react";

function BackgroundImpl() {
  return <div className="absolute inset-0 bg-background" aria-hidden />;
}

export const Background = memo(BackgroundImpl);

export default memo(BackgroundImpl);
