export const DEFAULT_PREFIX = '.';
const MAX_LENGTH = 5;

/** Returns the prefix, or null when it has spaces, is too long or would clash with Discord's own syntax. */
export function parsePrefix(input: string): string | null {
  const prefix = input.trim();
  return prefix.length >= 1 && prefix.length <= MAX_LENGTH && !/[\s/@#<>`*_~|\\]/.test(prefix) ? prefix : null;
}
