<script lang="ts">
  import { createAnnouncer, LiveRegion } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import ButtonExample from './ButtonExample.svelte';
  import CheckboxExample, { englishLabels as checkboxEnglish } from './CheckboxExample.svelte';
  import ChoiceExample from './ChoiceExample.svelte';
  import DialogExample, { englishLabels as dialogEnglish } from './DialogExample.svelte';
  import FeedbackExample from './FeedbackExample.svelte';
  import FileUploadExample, {
    englishLabels as fileUploadEnglish,
  } from './FileUploadExample.svelte';
  import FormExample from './FormExample.svelte';
  import FormLayoutExample from './FormLayoutExample.svelte';
  import DateExample from './DateExample.svelte';
  import IconSpinnerExample, { englishLabels as iconsEnglish } from './IconSpinnerExample.svelte';
  import LayoutExample from './LayoutExample.svelte';
  import LayoutFoundationsExample from './LayoutFoundationsExample.svelte';
  import LiveRegionExample from './LiveRegionExample.svelte';
  import TextFoundationsExample from './TextFoundationsExample.svelte';
  import MenuExample from './MenuExample.svelte';
  import PopoverExample, { englishLabels as popoverEnglish } from './PopoverExample.svelte';
  import StatusExample from './StatusExample.svelte';
  import ThemingExample from './ThemingExample.svelte';
  // Tooltip and compact controls.
  import MenubarExample from './MenubarExample.svelte';
  import SegmentedControlExample, {
    englishLabels as segmentedEnglish,
  } from './SegmentedControlExample.svelte';
  import SegmentedControlIconsExample, {
    englishLabels as segmentedIconsEnglish,
  } from './SegmentedControlIconsExample.svelte';
  import SelectionExample from './SelectionExample.svelte';
  import ToolbarExample from './ToolbarExample.svelte';
  import TruncatedTextExample, {
    englishLabels as truncatedTextEnglish,
  } from './TruncatedTextExample.svelte';

  let { example, theme }: { example: string | undefined; theme: 'light' | 'dark' } = $props();
  const announcer = createAnnouncer();
  const copy = useDemoCopy('primitives');

  function localizedLabels<T extends Record<string, string>>(scope: string, defaults: T) {
    return Object.fromEntries(
      Object.entries(defaults).map(([key, english]) => [key, copy(`${scope}.${key}`, english)]),
    ) as { [Key in keyof T]: string };
  }

  const examples = [
    { id: 'button', title: 'Button' },
    { id: 'checkbox', title: 'Checkbox' },
    { id: 'menu', title: 'Menu' },
    { id: 'dialog', title: 'Dialog' },
    { id: 'popover', title: 'Popover' },
    { id: 'status', title: 'Status and state views' },
    { id: 'icons', title: 'Icons and spinner' },
    { id: 'theming', title: 'Theming' },
    { id: 'layout', title: 'Layout' },
    { id: 'layout-foundations', title: 'Layout foundations' },
    { id: 'text-foundations', title: 'Text and identity' },
    { id: 'feedback', title: 'Feedback and copy' },
    { id: 'live-region', title: 'Live region' },
    { id: 'toolbars', title: 'Toolbars and tooltips' },
    { id: 'segmented', title: 'Segmented control' },
    { id: 'truncated', title: 'Truncated text' },
    { id: 'menubar', title: 'Menubar' },
    { id: 'forms', title: 'Forms' },
    { id: 'dates', title: 'Dates and times' },
    { id: 'choice', title: 'Choice controls' },
    { id: 'files', title: 'File upload' },
  ];

  $effect(() => () => announcer.dispose());

  $effect(() => {
    if (example) {
      document.getElementById(`example-${example}`)?.scrollIntoView();
    }
  });
</script>

<LiveRegion {announcer} />
<h1>{copy('page.heading', 'Hielo primitives')}</h1>
<nav aria-label={copy('page.examples', 'Examples')}>
  <a href="#/">{copy('page.home', 'Home')}</a>
  {#each examples as entry (entry.id)}
    <a href="#/primitives/{entry.id}">{copy(`page.${entry.id}`, entry.title)}</a>
  {/each}
</nav>

<section id="example-button" aria-labelledby="title-button">
  <h2 id="title-button">{copy('page.button', 'Button')}</h2>
  <ButtonExample {announcer} />
</section>
<section id="example-checkbox" aria-labelledby="title-checkbox">
  <h2 id="title-checkbox">{copy('page.checkbox', 'Checkbox')}</h2>
  <CheckboxExample labels={localizedLabels('checkbox', checkboxEnglish)} />
</section>
<section id="example-menu" aria-labelledby="title-menu">
  <h2 id="title-menu">{copy('page.menu', 'Menu')}</h2>
  <MenuExample {announcer} />
</section>
<section id="example-dialog" aria-labelledby="title-dialog">
  <h2 id="title-dialog">{copy('page.dialog', 'Dialog')}</h2>
  <DialogExample labels={localizedLabels('dialog', dialogEnglish)} />
</section>
<section id="example-popover" aria-labelledby="title-popover">
  <h2 id="title-popover">{copy('page.popover', 'Popover')}</h2>
  <PopoverExample labels={localizedLabels('popover', popoverEnglish)} />
</section>
<section id="example-status" aria-labelledby="title-status">
  <h2 id="title-status">{copy('page.status', 'Status and state views')}</h2>
  <StatusExample {announcer} />
</section>
<section id="example-icons" aria-labelledby="title-icons">
  <h2 id="title-icons">{copy('page.icons', 'Icons and spinner')}</h2>
  <IconSpinnerExample labels={localizedLabels('icons', iconsEnglish)} />
</section>
<section id="example-theming" aria-labelledby="title-theming">
  <h2 id="title-theming">{copy('page.theming', 'Theming')}</h2>
  <ThemingExample {theme} />
</section>
<section id="example-layout" aria-labelledby="title-layout">
  <h2 id="title-layout">{copy('page.layout', 'Layout')}</h2>
  <LayoutExample />
</section>
<section id="example-layout-foundations" aria-labelledby="title-layout-foundations">
  <h2 id="title-layout-foundations">{copy('page.layout-foundations', 'Layout foundations')}</h2>
  <LayoutFoundationsExample />
</section>
<section id="example-text-foundations" aria-labelledby="title-text-foundations">
  <h2 id="title-text-foundations">{copy('page.text-foundations', 'Text and identity')}</h2>
  <TextFoundationsExample />
</section>

<section id="example-feedback" aria-labelledby="title-feedback">
  <h2 id="title-feedback">{copy('page.feedback', 'Feedback and copy')}</h2>
  <FeedbackExample />
</section>

<section id="example-live-region" aria-labelledby="title-live-region">
  <h2 id="title-live-region">{copy('page.live-region', 'Live region')}</h2>
  <LiveRegionExample />
</section>

<section id="example-toolbars" aria-labelledby="title-toolbars">
  <h2 id="title-toolbars">{copy('page.toolbars', 'Toolbars and tooltips')}</h2>
  <ToolbarExample {announcer} />
</section>
<section id="example-segmented" aria-labelledby="title-segmented">
  <h2 id="title-segmented">{copy('page.segmented', 'Segmented control')}</h2>
  <SegmentedControlExample labels={localizedLabels('segmented', segmentedEnglish)} />
  <SegmentedControlIconsExample labels={localizedLabels('segmentedIcons', segmentedIconsEnglish)} />
</section>
<section id="example-truncated" aria-labelledby="title-truncated">
  <h2 id="title-truncated">{copy('page.truncated', 'Truncated text')}</h2>
  <TruncatedTextExample labels={localizedLabels('truncatedText', truncatedTextEnglish)} />
</section>
<section id="example-menubar" aria-labelledby="title-menubar">
  <h2 id="title-menubar">{copy('page.menubar', 'Menubar')}</h2>
  <MenubarExample {announcer} />
</section>

<section id="example-forms" aria-labelledby="title-forms">
  <h2 id="title-forms">{copy('page.forms', 'Forms')}</h2>
  <FormLayoutExample />
  <FormExample hideReplicaFill showReplicaReferences />
</section>

<section id="example-dates" aria-labelledby="title-dates">
  <h2 id="title-dates">{copy('page.dates', 'Dates and times')}</h2>
  <DateExample />
</section>

<section id="example-choice" aria-labelledby="title-choice">
  <h2 id="title-choice">{copy('page.choice', 'Choice controls')}</h2>
  <ChoiceExample />
</section>

<section id="example-files" aria-labelledby="title-files">
  <h2 id="title-files">{copy('page.files', 'File upload')}</h2>
  <FileUploadExample labels={localizedLabels('fileUpload', fileUploadEnglish)} />
</section>

<section id="example-selection" aria-labelledby="title-selection">
  <h2 id="title-selection">{copy('page.selection', 'Control text selection')}</h2>
  <SelectionExample />
</section>
