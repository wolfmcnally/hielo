import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ControlGroupProbe from './ControlGroupProbe.svelte';

const markup = (props: ComponentProps<typeof ControlGroupProbe> = {}) =>
  render(ControlGroupProbe, { props }).body;

it('changes only the group layout class when direction is horizontal', () => {
  const vertical = markup();
  expect(vertical, 'the default group carries the horizontal class').not.toContain(
    'hielo-control-group--horizontal',
  );
  const horizontal = markup({ direction: 'horizontal' });
  expect(horizontal, 'the horizontal group lacks its class').toContain(
    ' hielo-control-group--horizontal',
  );
  expect(horizontal.replace(' hielo-control-group--horizontal', '')).toBe(vertical);
});

// Match the fixture's two checkbox blocks at the start of the group, ignoring hydration markers.
const groupMarkup =
  /(<div role="group"[^>]*>)(<div[^>]*><input[^>]*type="checkbox"[^>]*>\s*<div[^>]*><label[^>]*>[^<]*<\/label>\s*<\/div><\/div>\s*){2}([^]*?)<\/div>/;
const elements = (props?: ComponentProps<typeof ControlGroupProbe>) =>
  markup(props).replace(/<!--[\s\S]*?-->/g, '');

it('renders only the original controls when the action is omitted', () => {
  const html = elements();
  expect(html.match(groupMarkup)?.[3]?.trim(), 'unexpected content in the default group').toBe('');
  expect(html).not.toContain('<button');
});

it('renders one native action directly after the controls in the named group', () => {
  const html = elements({ withAction: true });
  const [, group, , action] = html.match(groupMarkup) ?? [];
  const button = action?.trim() ?? '';
  expect(button, 'missing trailing native action in the group').toMatch(
    /^<button type="button" disabled(?:="")?>Notification help<\/button>$/,
  );
  expect(html.replace(button, '')).toBe(elements());

  const id = group?.match(/ id="([^"]+)-control"/)?.[1];
  expect(id).toBeTruthy();
  expect(group).toContain(`aria-labelledby="${id}-label"`);
  expect(group).toContain(`aria-describedby="${id}-description"`);
  expect(html).toContain(`id="${id}-label">Notifications</span>`);
  expect(html).toContain(`id="${id}-description">Where alerts go</span>`);
});
