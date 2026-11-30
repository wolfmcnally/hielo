<!--
  A native range input labelled and described by its FormField, with a visible value that can
  use custom text. It submits its numeric value; a form reset restores the value it started
  with. A native range has no read-only state, so a read-only slider stays enabled, focusable
  and submitted. A listener on the range itself, before the binding and before the events
  bubble, puts back the held value and stops each user `input` and `change`: keys, pointer and
  assistive-technology increments alike. The bound value and a form reset still change it.
-->
<script lang="ts">
  import { untrack } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import { useField } from './field.svelte.js';

  let {
    value = $bindable(),
    min = 0,
    max = 100,
    step = 1,
    name,
    disabled = false,
    readonly = false,
    formatValue,
    referenceText,
    referenceValues = [],
    tickMarks = false,
    hideFillLine = false,
    class: className,
    onchange,
  }: {
    /** Starts at `min` when not given; kept within `min` to `max` on a `step`, as the range is. */
    value?: number | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    /** Shows the value without letting the user change it; the range stays focusable and submitted. */
    readonly?: boolean | undefined;
    /** Formats the settled value for display and assistive technology. */
    formatValue?: ((value: number) => string) | undefined;
    /** Static reference guidance shown below the range, such as named example values. */
    referenceText?: string | undefined;
    /** Marks finite in-range values without changing how the slider steps. */
    referenceValues?: readonly { value: number; label?: string | undefined }[] | undefined;
    /** Draws a tick mark at every step from `min` to `max`. */
    tickMarks?: boolean | undefined;
    /** Uses a uniform track while keeping the thumb and any tick marks visible. */
    hideFillLine?: boolean | undefined;
    class?: string | undefined;
    /** Called when the user commits a new value. */
    onchange?: ((value: number) => void) | undefined;
  } = $props();

  const field = useField('Slider', 'single');
  const locale = useHieloLocale();
  const reference = $derived(referenceText?.trim());
  // Like the ticks' id, the field's generated id keeps it apart from every other field's ids.
  const referenceId = $derived(`${field.controlId}-${field.idPrefix}-reference`);
  const marksId = $derived(`${field.controlId}-${field.idPrefix}-marks`);
  const marks = $derived.by(() => {
    const span = max - min;
    if (!Number.isFinite(span) || span <= 0) return [];

    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a temporary index for this calculation
    const byValue = new Map<number, string>();
    for (const { value, label } of referenceValues) {
      if (!Number.isFinite(value) || value < min || value > max || byValue.has(value)) {
        continue;
      }
      const number = locale.format.number(value);
      const name = label?.trim();
      byValue.set(value, name ? `${number} – ${name}` : number);
    }
    const entries = [...byValue]
      .sort(([a], [b]) => a - b)
      .map(([value, text]) => ({ value, text, position: (value - min) / span }));
    let start = 0;
    return entries.map((mark, index) => {
      const next = entries[index + 1];
      // Split the space between adjoining marks, giving each label its own grid cell.
      const end = next ? (mark.position + next.position) / 2 : 1;
      const width = end - start;
      const labelPosition = width > 0 ? (mark.position - start) / width : 0;
      start = end;
      return { ...mark, width, labelPosition };
    });
  });
  const labelColumns = $derived(marks.map(({ width }) => `minmax(0, ${width}fr)`).join(' '));
  const describedBy = $derived(
    [field.describedBy, reference && referenceId, marks.length && marksId]
      .filter(Boolean)
      .join(' ') || undefined,
  );
  // The value the native range holds for `raw`: the nearest step from `min`, within the range,
  // in the decimals of `min` and `step` so that 0.1 steps reach 0.3 exactly.
  const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;
  function settle(raw: number | undefined): number {
    const places = Math.max(decimals(min), decimals(step));
    const exact = (n: number) => Number(n.toFixed(places));
    // A quotient like 0.3 / 0.1 lands just below the whole number it means.
    const steps = Math.floor((max - min) / step + 1e-9);
    const at = Math.min(Math.max(Math.round(((raw ?? min) - min) / step), 0), steps);
    return exact(min + at * step);
  }
  // The browser draws a tick for each option, and an option off the step makes some engines snap
  // the pointer to it. So ticks are listed only on a grid stated exactly in whole numbers of the
  // decimals `min` and `step` are written in, up to `max`, and at most MAX_TICKS of them;
  // otherwise none.
  const MAX_TICKS = 1001;
  // Longer than the control's own id, so never equal to it; the field's generated id keeps
  // fields apart.
  const ticksId = $derived(`${field.controlId}-${field.idPrefix}-ticks`);
  const ticks = $derived.by(() => {
    const grid = [min, max, step].every(Number.isFinite) && step > 0 && min < max;
    if (!tickMarks || !grid || /e/i.test(`${min}${step}`)) {
      return [];
    }
    const scale = 10 ** Math.max(decimals(min), decimals(step));
    const [minI, stepI] = [Math.round(min * scale), Math.round(step * scale)];
    if (minI / scale !== min || stepI / scale !== step) {
      return [];
    }
    const values: number[] = [];
    for (let at = 0; ; at += 1) {
      const tickI = minI + at * stepI;
      if (!Number.isSafeInteger(tickI)) {
        return [];
      }
      if (tickI / scale > max) {
        return values;
      }
      if (values.length === MAX_TICKS) {
        return [];
      }
      values.push(tickI / scale);
    }
  });
  const tickStyle = $derived(
    hideFillLine && ticks.length ? `--_hielo-slider-tick-ratio: ${step / (max - min)}` : undefined,
  );

  value = untrack(() => settle(value));
  const initial = String(value);
  // Capture on the range runs before its own bubbling listeners, the binding's among them.
  function holdWhileReadonly(node: HTMLInputElement) {
    const hold = (event: Event) => {
      if (readonly) {
        event.stopImmediatePropagation();
        node.value = String(value);
      }
    };
    node.addEventListener('input', hold, true);
    node.addEventListener('change', hold, true);
    return () => {
      node.removeEventListener('input', hold, true);
      node.removeEventListener('change', hold, true);
    };
  }
  const displayValue = $derived.by(() => {
    const settled = settle(value);
    return formatValue ? formatValue(settled) : locale.format.number(settled);
  });
  // A value or bounds the caller changes settle the same way, so the output, the thumb and the
  // submitted value agree.
  $effect.pre(() => {
    const settled = settle(value);
    if (settled !== value) {
      value = settled;
    }
  });
</script>

<div
  class={[
    'hielo-slider',
    (reference || marks.length > 0) && 'hielo-slider--with-reference',
    hideFillLine && 'hielo-slider--unfilled',
    className,
  ]}
>
  <input
    type="range"
    style={tickStyle}
    id={field.controlId}
    {name}
    {min}
    {max}
    {step}
    {disabled}
    list={ticks.length ? ticksId : undefined}
    aria-describedby={describedBy}
    aria-invalid={field.invalid || undefined}
    aria-readonly={(readonly && !disabled) || undefined}
    aria-valuetext={formatValue ? displayValue : undefined}
    defaultValue={initial}
    bind:value={
      () => value,
      (next) => {
        // Read-only refuses a range moved before hydration but takes the default a reset brings.
        if (!readonly || next === Number(initial)) {
          value = next;
        }
      }
    }
    onchange={() => onchange?.(settle(value))}
    {@attach holdWhileReadonly}
  />
  <output for={field.controlId}>{displayValue}</output>
  {#if reference || ticks.length || marks.length}
    {#if ticks.length}
      <datalist id={ticksId}>
        {#each ticks as tick (tick)}
          <option value={tick}></option>
        {/each}
      </datalist>
    {/if}
    {#if marks.length}
      <div class="hielo-slider__references" id={marksId}>
        <div class="hielo-slider__marks" aria-hidden="true">
          {#each marks as mark (mark.value)}
            <span style={`inset-inline-start: ${mark.position * 100}%; display: block;`}></span>
          {/each}
        </div>
        <div class="hielo-slider__labels" style:--_hielo-slider-label-columns={labelColumns}>
          {#each marks as mark (mark.value)}
            <span
              style:--_hielo-slider-label-position={`${mark.labelPosition * 100}%`}
              title={mark.text}
            >
              {mark.text}
            </span>
          {/each}
        </div>
      </div>
    {/if}
    {#if reference}
      <p class="hielo-slider__reference" id={referenceId}>{reference}</p>
    {/if}
  {/if}
</div>

<style>
  .hielo-slider {
    /* Thumb centers travel between these insets from the input's inline edges. */
    --_hielo-slider-track-inset: 8px;
    --_hielo-slider-thumb-width: calc(2 * var(--_hielo-slider-track-inset));

    display: flex;
    align-items: center;
    gap: var(--hielo-space-3);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
  }

  .hielo-slider--with-reference {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    row-gap: var(--hielo-space-1);
  }

  .hielo-slider--with-reference input {
    inline-size: 100%;
  }

  .hielo-slider__reference {
    grid-column: 1 / -1;
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-slider__references {
    grid-column: 1;
    min-inline-size: 0;
    container-type: inline-size;
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-slider__marks {
    position: relative;
    block-size: 4px;
    margin-inline: var(--_hielo-slider-track-inset);
  }

  .hielo-slider__marks span {
    position: absolute;
    block-size: 100%;
    /* If inline positioning is blocked by a CSP, there is no reliable mark position. */
    display: none;
    border-inline-start: 1px solid currentColor;
  }

  .hielo-slider__labels {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--hielo-space-2);
  }

  .hielo-slider__labels span {
    max-inline-size: 100%;
    min-inline-size: 0;
    overflow: hidden;
    overflow-wrap: anywhere;
  }

  @container (min-width: 16rem) {
    .hielo-slider__labels {
      display: grid;
      grid-template-columns: var(--_hielo-slider-label-columns, minmax(0, 1fr));
      gap: 0;
    }

    .hielo-slider__labels span {
      /* Move by the same fraction of the cell and back by that fraction of the text width. */
      position: relative;
      inset-inline-start: var(--_hielo-slider-label-position, 0%);
      justify-self: start;
      text-overflow: ellipsis;
      translate: calc(-1 * var(--_hielo-slider-label-position, 0%));
      white-space: nowrap;
    }

    .hielo-slider__labels span:dir(rtl) {
      translate: var(--_hielo-slider-label-position, 0%);
    }
  }

  input {
    flex: 1;
    margin: 0;
    accent-color: var(--hielo-color-accent);
  }

  @supports selector(input::-webkit-slider-thumb) {
    input {
      min-inline-size: calc(var(--_hielo-slider-thumb-width) + 1px);
      padding-inline: 0;
      border-inline: 0;
    }

    input::-webkit-slider-thumb {
      /* Clamp the size set by the native theme while keeping native painting and ticks. */
      box-sizing: border-box;
      min-inline-size: var(--_hielo-slider-thumb-width);
      max-inline-size: var(--_hielo-slider-thumb-width);
      margin-inline: 0;
    }
  }

  .hielo-slider--unfilled input {
    --_hielo-slider-track-color: var(--hielo-color-border-control);
    --_hielo-slider-thumb-color: var(--hielo-color-accent);
    --_hielo-slider-thumb-ring: var(--hielo-color-surface);
    --_hielo-slider-tick-direction: to right;

    /* Native track paint includes the fill. Keep the native range for interaction. */
    appearance: none;
    min-inline-size: calc(var(--_hielo-slider-thumb-width) + 1px);
    min-block-size: max(24px, var(--_hielo-slider-thumb-width));
    padding: 0;
    border: 0;
    background: linear-gradient(var(--_hielo-slider-track-color) 0 0) center / 100% 4px no-repeat;
  }

  .hielo-slider--unfilled input[list] {
    /* Repaint ticks with the track. One extra pixel lets the last mark reach max. */
    --_hielo-slider-tick-span: calc(100% - var(--_hielo-slider-thumb-width) + 1px);
    --_hielo-slider-tick-gap: max(1px, calc((100% - 1px) * var(--_hielo-slider-tick-ratio)));

    background:
      repeating-linear-gradient(
          var(--_hielo-slider-tick-direction),
          var(--_hielo-slider-track-color) 0 1px,
          transparent 1px var(--_hielo-slider-tick-gap)
        )
        center calc(50% + 9px) / var(--_hielo-slider-tick-span) 4px no-repeat,
      linear-gradient(var(--_hielo-slider-track-color) 0 0) center / 100% 4px no-repeat;
  }

  .hielo-slider--unfilled input:dir(rtl) {
    --_hielo-slider-tick-direction: to left;
  }

  .hielo-slider--unfilled input:disabled {
    --_hielo-slider-thumb-color: var(--hielo-color-text-secondary);

    opacity: 0.65;
  }

  .hielo-slider--unfilled input::-webkit-slider-thumb {
    appearance: none;
    box-sizing: border-box;
    inline-size: var(--_hielo-slider-thumb-width);
    block-size: var(--_hielo-slider-thumb-width);
    border: 2px solid var(--_hielo-slider-thumb-ring);
    border-radius: 50%;
    background: var(--_hielo-slider-thumb-color);
  }

  .hielo-slider--unfilled input::-moz-range-thumb {
    box-sizing: border-box;
    inline-size: var(--_hielo-slider-thumb-width);
    block-size: var(--_hielo-slider-thumb-width);
    border: 2px solid var(--_hielo-slider-thumb-ring);
    border-radius: 50%;
    background: var(--_hielo-slider-thumb-color);
  }

  @media (forced-colors: active) {
    .hielo-slider--unfilled input {
      --_hielo-slider-thumb-ring: Canvas;

      forced-color-adjust: none;
    }

    .hielo-slider--unfilled input:disabled {
      --_hielo-slider-track-color: GrayText;
      --_hielo-slider-thumb-color: GrayText;

      opacity: 1;
    }
  }

  input:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  output {
    min-width: 3ch;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
</style>
