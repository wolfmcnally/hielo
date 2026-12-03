/**
 * Text normalization for matching: Unicode compatibility decomposition, combining marks
 * removed, then locale-independent lower case. So "Café", "CAFE" and "café" all match "cafe".
 */
export function normalizeText(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

/** The normalized whitespace-separated tokens of a search text; empty when there are none. */
export function searchTokens(text: string): string[] {
  return normalizeText(text)
    .split(/\s+/u)
    .filter((token) => token.length > 0);
}

/**
 * True when every token occurs, as a substring, in at least one of the searchable strings.
 * No tokens matches everything.
 */
export function matchesTokens(tokens: readonly string[], searchable: readonly string[]): boolean {
  if (tokens.length === 0) {
    return true;
  }
  const haystack = searchable.map(normalizeText);
  return tokens.every((token) => haystack.some((value) => value.includes(token)));
}
