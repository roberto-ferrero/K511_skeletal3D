export const root: string;
export function external(name: string): string;
export const aliases: { find: string | RegExp; replacement: string }[];
export const dedupe: string[];
export function sourceRoots(): string[];
