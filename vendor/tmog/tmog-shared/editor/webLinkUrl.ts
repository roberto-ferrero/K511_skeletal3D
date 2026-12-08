export function isValidWebLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed);
}

export function normalizeWebLinkUrl(url: string): string {
  return url.trim();
}
