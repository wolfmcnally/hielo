// Type-level check, not a test: a segment with text is named by that text, so its option type
// refuses an `ariaLabel` beside it, and an icon-only segment must have one. The package's type
// check fails on an unused directive.
import type { SegmentedControlOption } from '../src/lib/index';

export const text: SegmentedControlOption = { id: 'list', text: 'List' };
export const iconText: SegmentedControlOption = { id: 'system', text: 'System', icon: 'settings' };
export const iconOnly: SegmentedControlOption = { id: 'dark', icon: 'moon', ariaLabel: 'Dark' };
// Not a fresh literal, so excess-property checking does not apply: the type itself refuses it.
const withLabel = { id: 'a', text: 'A', ariaLabel: 'B' };
// @ts-expect-error A segment with text is named by its text.
export const labelledText: SegmentedControlOption = withLabel;
// @ts-expect-error An icon-only segment needs an accessible name.
export const unnamedIcon: SegmentedControlOption = { id: 'dark', icon: 'moon' };
