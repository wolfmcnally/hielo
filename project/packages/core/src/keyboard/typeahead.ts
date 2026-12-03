// Type-to-find for composites: characters typed in quick succession form a prefix, and the
// next item whose label starts with it receives focus. The caller supplies the clock.

export interface Typeahead {
  /**
   * Adds `char` to the typed prefix and returns the index of the next item, after `index` and
   * wrapping, whose label starts with the prefix, or `undefined` when none does.
   */
  match(
    char: string,
    labels: readonly string[],
    index: number,
    isDisabled?: (index: number) => boolean,
  ): number | undefined;
  /**
   * Like `match`, reading labels lazily by index so large virtualized collections do not
   * materialize every label on each keystroke.
   */
  matchAt(
    char: string,
    count: number,
    labelAt: (index: number) => string,
    index: number,
    isDisabled?: (index: number) => boolean,
  ): number | undefined;
}

export interface TypeaheadOptions {
  /** Milliseconds after which the next character starts a new prefix. */
  timeoutMs?: number;
  /** Current time in milliseconds. */
  now: () => number;
}

export function createTypeahead({ timeoutMs = 500, now }: TypeaheadOptions): Typeahead {
  let prefix = '';
  let last = -Infinity;
  function matchAt(
    char: string,
    count: number,
    labelAt: (index: number) => string,
    index: number,
    isDisabled?: (index: number) => boolean,
  ): number | undefined {
    const time = now();
    const typed = char.toLocaleLowerCase();
    prefix = time - last > timeoutMs ? typed : prefix + typed;
    last = time;
    // Repeating one character cycles through the items that start with it.
    const repeated = prefix.length > 1 && [...prefix].every((c) => c === typed);
    const needle = repeated ? typed : prefix;
    // A growing prefix may still match the current item; a new or repeated one moves on.
    const offset = needle.length > 1 ? 0 : 1;
    for (let step = 0; step < count; step += 1) {
      const i = ((((index < 0 ? 0 : index + offset) + step) % count) + count) % count;
      if (isDisabled?.(i)) {
        continue;
      }
      if (labelAt(i).trim().toLocaleLowerCase().startsWith(needle)) {
        return i;
      }
    }
    return undefined;
  }
  return {
    match(char, labels, index, isDisabled) {
      return matchAt(char, labels.length, (i) => labels[i]!, index, isDisabled);
    },
    matchAt,
  };
}
