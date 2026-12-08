function idFromSegment(raw: string): string | null {
  try {
    const id = decodeURIComponent(raw).trim();
    return id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

export function composerIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/composer\/([^/]+)$/);
  return match ? idFromSegment(match[1]) : null;
}

export function gameProjectIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/projects\/([^/]+)\/editor$/);
  return match ? idFromSegment(match[1]) : null;
}
