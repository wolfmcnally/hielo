// The next item of a one-dimensional composite (a menu, a toolbar, a list) for one key press,
// as a pure function of the key and the composite's shape. The DOM side lives in the UI layer.

export interface RovingKeyOptions {
  /** `KeyboardEvent.key` of the press. */
  key: string;
  /** The item that has focus now, or -1 when none has. */
  index: number;
  count: number;
  orientation: 'vertical' | 'horizontal';
  /** Arrow keys past either end continue from the other end instead of stopping. */
  wrap: boolean;
  isDisabled?: (index: number) => boolean;
  /** Pass over disabled items. Menus keep them focusable; other composites skip them. */
  skipDisabled?: boolean;
}

/**
 * The index the key moves focus to, or `undefined` when the composite does not handle the key
 * or no eligible item exists. Returning the current index means the key is handled without
 * moving, for example Down Arrow on the last item of a composite that does not wrap.
 */
export function nextRovingIndex(options: RovingKeyOptions): number | undefined {
  const { key, index, count, orientation, wrap, isDisabled, skipDisabled = false } = options;
  const forward = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  const backward = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
  const eligible = (i: number) => !(skipDisabled && isDisabled?.(i));
  const scan = (from: number, step: 1 | -1, wrapping: boolean): number | undefined => {
    let i = from;
    for (let visited = 0; visited < count; visited += 1) {
      if (i < 0 || i >= count) {
        if (!wrapping) {
          return undefined;
        }
        i = (i + count) % count;
      }
      if (eligible(i)) {
        return i;
      }
      i += step;
    }
    return undefined;
  };
  if (count <= 0) {
    return undefined;
  }
  switch (key) {
    case 'Home':
      return scan(0, 1, false);
    case 'End':
      return scan(count - 1, -1, false);
    case forward:
    case backward: {
      const step = key === forward ? 1 : -1;
      const start = index < 0 ? (step === 1 ? 0 : count - 1) : index + step;
      const found = scan(start, step, wrap);
      if (found !== undefined) {
        return found;
      }
      return index >= 0 && eligible(index) ? index : undefined;
    }
    default:
      return undefined;
  }
}
