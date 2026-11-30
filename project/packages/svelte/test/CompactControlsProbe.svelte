<script lang="ts">
  import { IString } from '@wolfmcnally/istring';
  import {
    Button,
    ButtonGroup,
    HieloLocale,
    Menubar,
    SegmentedControl,
    Tooltip,
    TruncatedText,
  } from '../src/lib/index';
  import ColumnResizer from '../src/lib/table/ColumnResizer.svelte';

  const title = new IString({
    variants: {
      'en-US': 'Quarterly report',
      'de-DE': 'Quartalsbericht',
      'de-DE-u-nu-latn': 'Bericht mit lateinischen Ziffern',
      he: 'דוח רבעוני',
    },
  });
  const baseOnly = new IString({ variants: { 'en-US': 'English fallback', 'de-DE': 'Deutsch' } });
  const cases = [
    { name: 'alias', locale: 'iw', text: title },
    { name: 'exact extension', locale: 'de-DE-u-nu-latn', text: title },
    { name: 'missing extension', locale: 'de-DE-u-nu-latn', text: baseOnly },
    {
      name: 'missing',
      locale: 'fr-FR',
      text: new IString({ variants: { de: 'Deutsch', he: 'עברית' } }),
    },
    {
      name: 'sole variant',
      locale: 'fr-FR',
      text: new IString({ variants: { de: 'Einziger Text' } }),
    },
    {
      name: 'empty variant',
      locale: 'de-DE',
      text: new IString({ variants: { 'de-DE': '', 'en-US': 'Nonempty fallback' } }),
    },
    { name: 'empty string', locale: 'de-DE', text: '' },
  ];
</script>

<Tooltip text="Copies the selection">
  {#snippet children(trigger)}<Button {...trigger}>Copy</Button>{/snippet}
</Tooltip>
<ButtonGroup
  ariaLabel="Resource actions"
  items={[
    { id: 'action', text: 'Edit', icon: 'edit' },
    { id: 'unpressed', text: 'Pin', icon: 'edit', pressed: false, pressedIcon: 'check' },
    { id: 'pressed', text: 'Follow', icon: 'edit', pressed: true, pressedIcon: 'check' },
    { id: 'fallback', text: 'Wrap', icon: 'edit', pressed: true },
  ]}
  onItemClick={() => {}}
/>
<SegmentedControl
  ariaLabel="View"
  options={[
    { id: 'list', text: 'List' },
    { id: 'grid', text: 'Grid' },
  ]}
  selectedId="grid"
/>
<SegmentedControl
  ariaLabel="Size"
  options={[
    { id: 'small', text: 'Small', disabled: true },
    { id: 'large', text: 'Large' },
  ]}
/>
<SegmentedControl
  ariaLabel="Theme"
  options={[
    { id: 'dark', icon: 'check', ariaLabel: 'Dark' },
    { id: 'system', icon: 'settings', text: 'System' },
  ]}
  selectedId="dark"
/>
<Menubar
  ariaLabel="Editor"
  menus={[
    { id: 'file', text: 'File', items: [{ id: 'new', text: 'New' }] },
    { id: 'edit', text: 'Edit', items: [{ id: 'undo', text: 'Undo' }] },
  ]}
  onItemClick={() => {}}
/>

<div data-case="no provider"><TruncatedText text={title} /></div>
{#each cases as { name, locale, text } (name)}
  <div data-case={name}><HieloLocale {locale}><TruncatedText {text} /></HieloLocale></div>
{/each}

<HieloLocale
  locale="en-US"
  messages={{ table: { width: ({ widthText }) => `Width ${widthText}` } }}
>
  <HieloLocale locale="de-DE">
    <div data-case="nested locale"><TruncatedText text={title} /></div>
    <ColumnResizer
      label="Name"
      minWidth={1234}
      maxWidth={2000}
      onResize={() => {}}
      onCancel={() => {}}
    />
    <HieloLocale messages={{ states: { noMatches: 'Nothing matches' } }}>
      <div data-case="nested messages"><TruncatedText text={title} /></div>
      <div data-case="raw filename"><TruncatedText text="Bericht <final> & notes.csv" /></div>
      <div data-case="raw description">
        <Tooltip text="Review <draft> & notes">
          {#snippet children(trigger)}<Button {...trigger}>Review</Button>{/snippet}
        </Tooltip>
      </div>
      <div data-case="snippet description">
        <Tooltip>
          {#snippet children(trigger)}<Button {...trigger}>Publish</Button>{/snippet}
          {#snippet content()}<strong>Publishes the report</strong>{/snippet}
        </Tooltip>
      </div>
    </HieloLocale>
  </HieloLocale>
</HieloLocale>
