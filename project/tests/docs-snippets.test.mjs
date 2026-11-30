// The manual cannot include playground sources (its publication guard refuses include
// directives), so each Foundations and Table chapter carries excerpts. This keeps them true:
// every fenced block in a section that names its example source ("The complete example is
// ...") must appear, as consecutive lines with the same relative indentation, in that source
// (blank lines aside). A chapter's Example section must name one.
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const project = new URL('../', import.meta.url);

// Second-level sections, each with its heading.
const sections = (text) =>
  text
    .split(/\n(?=## )/)
    .slice(1)
    .map((body) => ({ heading: body.slice(3, body.indexOf('\n')), body }));

const nonBlank = (lines) => lines.filter((line) => line.trim() !== '');
const indent = (line) => line.length - line.trimStart().length;
// Lines without their common indentation.
const dedent = (lines) => {
  const base = Math.min(...lines.map(indent));
  return lines.map((line) => line.slice(base));
};
const SOURCE = /The complete example is `project\/([^`]+)`/;

function sourced(part) {
  const chapters = new URL(`../docs/src/${part}/`, import.meta.url);
  return readdirSync(chapters)
    .filter((name) => name.endsWith('.md'))
    .flatMap((name) =>
      sections(readFileSync(new URL(name, chapters), 'utf8'))
        .filter(({ heading, body }) => heading === 'Example' || SOURCE.test(body))
        .map(({ heading, body }) => ({ name: `${part}/${name} ${heading}`, section: body })),
    );
}

const examples = [
  ...sourced('foundations'),
  ...sourced('forms'),
  ...sourced('table'),
  ...sourced('tree'),
  ...sourced('cards'),
  ...sourced('navigation'),
];

describe('chapter excerpts', () => {
  it('cover the sections that show an example', () => {
    expect(examples.map(({ name }) => name).sort()).toEqual([
      'cards/item_card.md Example',
      'cards/overview.md Example',
      'forms/autosuggest.md Result announcements',
      'forms/choice_controls.md Example',
      'forms/control_group.md Example',
      'forms/date_pickers.md Example',
      'forms/date_time_input.md Example',
      'forms/file_upload.md Example',
      'forms/form.md Page and embedded layouts',
      'forms/form_field.md Example',
      'forms/radio_group.md Naming, required state and id',
      'forms/selection.md Example',
      'forms/slider.md Example',
      'forms/text_entry.md Example',
      'foundations/alert.md Example',
      'foundations/avatar.md Example',
      'foundations/badge.md Example',
      'foundations/box.md Example',
      'foundations/button.md Example',
      'foundations/button.md Inline actions and links',
      'foundations/button_group.md Clipboard actions',
      'foundations/button_group.md Example',
      'foundations/checkbox.md Example',
      'foundations/column_layout.md Example',
      'foundations/container.md Example',
      'foundations/content_layout.md Example',
      'foundations/copy_to_clipboard.md Example',
      'foundations/dialog.md Example',
      'foundations/divider.md Example',
      'foundations/error_boundary.md Example',
      'foundations/flashbar.md Example',
      'foundations/grid.md Example',
      'foundations/header.md Example',
      'foundations/icon.md Example',
      'foundations/link.md Example',
      'foundations/list.md Example',
      'foundations/live_region.md Example',
      'foundations/localization.md Example',
      'foundations/menu.md Example',
      'foundations/menubar.md Example',
      'foundations/navigable_group.md Example',
      'foundations/popover.md Example',
      'foundations/progress_bar.md Example',
      'foundations/segmented_control.md Example',
      'foundations/segmented_control.md Icon segments',
      'foundations/space_between.md Example',
      'foundations/spinner.md Example',
      'foundations/state_views.md Example',
      'foundations/status_indicator.md Example',
      'foundations/text_content.md Example',
      'foundations/theming.md Example',
      'foundations/toggle_button.md Example',
      'foundations/tooltip.md Example',
      'foundations/truncated_text.md Example',
      'navigation/breadcrumb_group.md Example',
      'navigation/drawer.md Example',
      'navigation/expandable_section.md Example',
      'navigation/key_value_pairs.md Example',
      'navigation/split_panel.md Example',
      'navigation/tabs.md Example',
      'navigation/tabs.md Tabs in a container or a stack',
      'table/actions.md Example',
      'table/columns.md A consumer-owned local controller',
      'table/columns.md Example',
      'table/composition.md Author column widths',
      'table/composition.md Example',
      'table/editing.md Example',
      'table/filtering.md Application-authored free-text predicates',
      'table/filtering.md Example',
      'table/filtering.md Standalone parts',
      'table/hierarchy.md Example',
      'table/overview.md Example',
      'table/preferences.md Example',
      'table/sticky_and_groups.md Example',
      'table/table_preferences.md Application-owned choices',
      'table/virtualization.md Example',
      'tree/adapters.md Example',
      'tree/overview.md Authoring a richer row',
      'tree/overview.md Example',
      'tree/rearranging.md Example',
    ]);
  });

  // Explicit names: an interpolated $name would be cut short, and unreachable by name.
  for (const { name, section } of examples) {
    it(`${name} quotes its example source exactly`, () => {
      const source = SOURCE.exec(section)?.[1];
      expect(source, 'the section names its example source').toBeDefined();
      const code = nonBlank(readFileSync(new URL(source, project), 'utf8').split('\n'));
      const blocks = [...section.matchAll(/```\w*\n([\s\S]*?)\n```/g)].map((match) =>
        dedent(nonBlank(match[1].split('\n'))),
      );
      expect(blocks.length).toBeGreaterThan(0);
      for (const block of blocks) {
        const found = code.some((_, i) => {
          const window = code.slice(i, i + block.length);
          return (
            window.length === block.length && dedent(window).every((line, k) => line === block[k])
          );
        });
        expect(found, `excerpt not found in ${source}:\n${block.join('\n')}`).toBe(true);
      }
    });
  }
});
