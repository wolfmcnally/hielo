/** One entry of a numbered page control: a page, or a gap standing for two or more pages. */
export type PageControl =
  { readonly kind: 'page'; readonly index: number } | { readonly kind: 'gap' };

const ENTRIES = 7;

/**
 * The numbered page controls for a known page count, current page one-based. Every page is
 * listed when there are at most seven; otherwise seven entries that always include the first,
 * the current and the last page, with a gap only where it stands for two or more pages.
 */
export function pageWindow(current: number, count: number): PageControl[] {
  const page = (index: number): PageControl => ({ kind: 'page', index });
  if (count <= ENTRIES) {
    return Array.from({ length: Math.max(count, 1) }, (_, at) => page(at + 1));
  }
  const at = Math.min(Math.max(current, 1), count);
  // Near either end, five consecutive pages sit against that end; otherwise three are centred.
  if (at <= ENTRIES - 3) {
    return [...[1, 2, 3, 4, 5].map(page), { kind: 'gap' }, page(count)];
  }
  if (at >= count - (ENTRIES - 4)) {
    return [page(1), { kind: 'gap' }, ...[4, 3, 2, 1, 0].map((back) => page(count - back))];
  }
  return [
    page(1),
    { kind: 'gap' },
    page(at - 1),
    page(at),
    page(at + 1),
    { kind: 'gap' },
    page(count),
  ];
}
