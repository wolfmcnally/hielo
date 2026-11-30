// The keyboard model of a focusable separator (WAI-ARIA window splitter), shared by the
// table's column resizer and the split panel: the arrow keys along the separator's axis move it.

/**
 * -1 or 1 when `key` moves a separator back or forward along its axis (Left and Right Arrow for a
 * vertical separator, Up and Down Arrow for a horizontal one); 0 for any other key.
 */
export function separatorDelta(key: string, orientation: 'vertical' | 'horizontal'): -1 | 0 | 1 {
  const [back, forward] =
    orientation === 'vertical' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  return key === back ? -1 : key === forward ? 1 : 0;
}
