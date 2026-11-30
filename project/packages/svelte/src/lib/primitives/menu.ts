import type { AdaptiveColor, Color } from '@wolfmcnally/color';
import type { Snippet } from 'svelte';

/** A decorative icon or colour swatch before an item's text, never both. */
type MenuItemLead =
  | {
      /** A decorative glyph before the text: a name as `Icon` takes it. */
      icon?: string;
      swatch?: never;
    }
  | {
      /** A decorative colour square before the text: a CSS colour or an Agua colour. */
      swatch?: string | Color | AdaptiveColor;
      icon?: never;
    };

/**
 * A command, link, checkbox or radio item in a Menu. A checkbox or radio item (`kind`) shows
 * the caller's `checked` state and is never a link. Any item may show a decorative icon or
 * colour swatch before its text and shortcut text after it; neither is part of its name.
 */
export type MenuItem = {
  id: string;
  text: string;
  /** Noninteractive markup for the visible label. Keep its wording in `text` for naming and typeahead. */
  content?: Snippet;
  /** A fuller accessible name beginning with the visible text. */
  ariaLabel?: string;
  /** Secondary text shown under the item. */
  description?: string;
  disabled?: boolean;
  /** Why the item is unavailable, shown in the item. */
  disabledReason?: string;
  /** Display-only shortcut text after the text, such as "Ctrl+Z"; the application binds the key. */
  shortcut?: string;
} & (
  | {
      kind?: undefined;
      checked?: never;
      /** A destination to follow instead of running a command. */
      href?: string;
      target?: string;
      rel?: string;
    }
  | {
      /** Each group, headed or not, is one set of radio items; the caller keeps one checked. */
      kind: 'checkbox' | 'radio';
      checked?: boolean;
      href?: never;
      target?: never;
      rel?: never;
    }
) &
  MenuItemLead;

/** Menu items under a static or expandable heading, or set off by separators without a heading. */
export type MenuGroup = {
  id: string;
  items: readonly MenuItem[];
} & (
  | { text?: string; disclosure?: undefined }
  | {
      text: string;
      disclosure: {
        /** Whether the group's items are visible, supplied by the caller. */
        expanded: boolean;
        /** Requests the next expanded state when the heading is activated. */
        onToggle: (expanded: boolean) => void;
      };
    }
);

export function isMenuGroup(entry: MenuItem | MenuGroup): entry is MenuGroup {
  return 'items' in entry;
}
