import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import SliderGuidanceProbe from './SliderGuidanceProbe.svelte';
import SliderReferencePairProbe from './SliderReferencePairProbe.svelte';

type Props = {
  referenceText?: string;
  referenceValues?: readonly { value: number; label?: string }[];
  readonly?: boolean;
  disabled?: boolean;
  tickMarks?: boolean;
  min?: number;
  max?: number;
  step?: number;
  controlId?: string;
};
const html = (referenceText?: string, props: Omit<Props, 'referenceText'> = {}) =>
  render(SliderGuidanceProbe, { props: { referenceText, ...props } }).body;
const range = (body: string) => body.match(/<input type="range"[^>]*>/)?.[0] ?? '';

it('adds guidance after the native range and appends its id to the field descriptions', () => {
  const body = html('  Seven days is short-term.  ');
  const input = body.match(/<input type="range"[^>]*>/)?.[0] ?? '';
  const id = input.match(/\sid="([^"]+)"/)?.[1];
  expect(id).toBeDefined();
  expect(input).toMatch(/aria-describedby="[^"]+-description [^"]+-constraint [^"]+-reference"/);
  expect(input).toContain('name="retention"');
  expect(input).toContain('value="10"');
  expect(input).not.toContain('list=');
  const guidance = body.match(/<p[^>]*-reference"[^>]*>Seven days is short-term\.<\/p>/)?.[0];
  expect(guidance).toContain(`id="${id}-s1-reference"`);
  expect(body.indexOf(guidance ?? '')).toBeGreaterThan(body.indexOf('</output>'));
});

it("keeps each field's guidance id unique when one control id is another's plus -reference", () => {
  const body = render(SliderReferencePairProbe).body;
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [control, text] of [
    ['volume', 'Fifty is half.'],
    ['volume-reference', 'Ten is quiet.'],
  ]) {
    const input = body.match(new RegExp(`<input type="range" id="${control}"[^>]*>`))?.[0] ?? '';
    const describedBy = input.match(/aria-describedby="([^"]+)"/)?.[1] ?? '';
    const own = body.match(new RegExp(`<p[^>]*id="(${control}-[^"]+)"[^>]*>${text}</p>`))?.[1];
    expect(describedBy.split(' ')).toContain(own);
  }
});

it('describes ordered reference values without supplying native snap points', () => {
  const props = {
    referenceValues: [
      { value: 30, label: ' Long-term ' },
      { value: 2.5, label: 'Short-term' },
      { value: 2.5, label: 'Ignored duplicate' },
      { value: 1 },
      { value: 100, label: 'Out of range' },
      { value: Number.NaN, label: 'Invalid' },
    ],
  };
  const body = html('These are examples.', props);
  const input = range(body);
  expect(input).toContain(
    'aria-describedby="s1-description s1-constraint s1-control-s1-reference s1-control-s1-marks"',
  );
  expect(input).not.toContain('list=');
  const labels = ['1', '2.5 – Short-term', '30 – Long-term'];
  expect([...body.matchAll(/title="([^"]+)"/g)].map((match) => match[1])).toEqual(labels);
  expect(body).not.toMatch(/tabindex=|Ignored duplicate|Out of range|Invalid/);
  expect(ticks(html(undefined, { ...props, tickMarks: true }))).toEqual(ticks(marked({})));
  expect(html(undefined, { referenceValues: [{ value: 100 }] })).toBe(html());
});

it('omits blank guidance without altering the default range markup', () => {
  expect(html(' ')).toBe(html());
  expect(html()).not.toContain('hielo-slider__reference');
});

it('keeps a read-only range enabled and submitted while exposing that it is read-only', () => {
  const input = range(html(undefined, { readonly: true }));
  expect(input).toContain('aria-readonly="true"');
  expect(input).toContain('name="retention"');
  expect(input).toContain('value="10"');
  expect(input).not.toMatch(/\sdisabled/);
});

it('does not announce a disabled range as read-only, and adds nothing by default', () => {
  const both = range(html(undefined, { readonly: true, disabled: true }));
  expect(both).toMatch(/\sdisabled/);
  expect(both).not.toContain('aria-readonly');
  expect(html(undefined, { readonly: false })).toBe(html());
  expect(html()).not.toContain('aria-readonly');
});

/** The `list` id on the range, the datalist's id and its option values, in order. */
function ticks(body: string) {
  const list = range(body).match(/\slist="([^"]+)"/)?.[1];
  const datalist = body.match(/<datalist id="([^"]+)">([\s\S]*?)<\/datalist>/);
  const values = [...(datalist?.[2] ?? '').matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]);
  return { list, id: datalist?.[1], values };
}
const marked = (props: Omit<Props, 'referenceText' | 'tickMarks'>) =>
  html(undefined, { tickMarks: true, ...props });

it('lists a tick at every reachable step, ending on the last step rather than an off-step maximum', () => {
  // The list's id extends the control's id with the field's generated id.
  expect(ticks(marked({ min: 1, max: 30, step: 7 }))).toEqual({
    list: 's1-control-s1-ticks',
    id: 's1-control-s1-ticks',
    values: ['1', '8', '15', '22', '29'],
  });
});

it("never gives the list the range's own id, even when the control id looks generated", () => {
  const body = marked({ controlId: 's1-ticks' });
  expect(range(body)).toContain('id="s1-ticks"');
  expect(ticks(body).list).toBe('s1-ticks-s1-ticks');
  expect(body.match(/\sid="s1-ticks"/g)).toHaveLength(1);
});

it('lists decimal steps exactly, up to and including the maximum they reach', () => {
  expect(ticks(marked({ min: 0, max: 0.3, step: 0.1 })).values).toEqual(['0', '0.1', '0.2', '0.3']);
});

it('draws no ticks on a grid it cannot list exactly, densely enough to draw, or at all', () => {
  for (const props of [
    { min: 0, max: 3e-7, step: 1e-7 }, // its steps would round to repeated values
    { min: -1e-7, max: 1, step: 0.5 }, // its steps would round to 0, 0.5 and 1, off the grid
    { min: 1e16, max: 1e16 + 4, step: 3 }, // its second step cannot be written exactly
    { min: 1, max: 30, step: 0 },
    { min: 0, max: 10, step: -1e12 },
    { min: 30, max: 1, step: 1 },
    { min: 2, max: 2, step: 1 },
    { min: 0, max: 1, step: 1e-10 }, // far more ticks than can be drawn
    { min: 0, max: 1001, step: 1 }, // 1002 ticks, one over the ceiling
  ]) {
    expect(marked(props), JSON.stringify(props)).toBe(html(undefined, props));
  }
  expect(ticks(marked({ min: 0, max: 1000, step: 1 })).values).toHaveLength(1001);
  // A step settle could round to just above the maximum is not listed.
  expect(ticks(marked({ min: 0, max: 0.9999999995, step: 1 })).values).toEqual(['0']);
});

// The slider's markup before tick marks existed, scoped style hash aside.
const PRE_TICK_MARKS =
  '<div class="hielo-slider"><input type="range" id="s1-control" name="retention" min="1" max="30" step="1" aria-describedby="s1-description s1-constraint" value="10"/> <output for="s1-control">10</output> <!--[-1--><!--]--></div>';

it('renders the same markup as before tick marks unless they are asked for', () => {
  const slider = (body: string) =>
    body
      .match(/<div class="hielo-slider[\s\S]*?<\/div>/)?.[0]
      .replace(/ ?class="svelte-[a-z0-9]+"| svelte-[a-z0-9]+/g, '');
  expect(slider(html())).toBe(PRE_TICK_MARKS);
  expect(html(undefined, { tickMarks: false })).toBe(html());
});
