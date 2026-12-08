export type VirtualWindowParams = {
  count: number;
  itemHeight: number;
  scrollTop: number;
  viewportHeight: number;
  overscan: number;
};

export type VirtualWindow = {
  start: number;
  end: number;
  offsetY: number;
  totalHeight: number;
};

export function virtualWindow({
  count,
  itemHeight,
  scrollTop,
  viewportHeight,
  overscan,
}: VirtualWindowParams): VirtualWindow {
  const totalHeight = Math.max(0, count * itemHeight);
  if (count === 0 || itemHeight <= 0) {
    return { start: 0, end: 0, offsetY: 0, totalHeight };
  }
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visible = Math.max(1, Math.ceil(viewportHeight / itemHeight));
  const end = Math.min(count, start + visible + overscan * 2);
  return { start, end, offsetY: start * itemHeight, totalHeight };
}
