<!--
  The playground's settings, on every page: theme and density for the whole page (set on the
  document as a host would), and the catalogue and locale Hielo's components render with. The
  page address can preset them: ?theme=dark&density=compact&messages=pseudo&locale=de-DE.
-->
<script lang="ts" module>
  import { demoLocale, type DemoLocale } from '../../../docs/examples/locale/locale.js';

  export interface PlaygroundSettings {
    theme: 'light' | 'dark';
    density: 'comfortable' | 'compact';
    messages: 'english' | 'pseudo';
    locale: 'en-US' | 'de-DE';
    pack: DemoLocale | undefined;
  }

  /** The settings the page address asks for, else the defaults. */
  export function initialSettings(search: string): PlaygroundSettings {
    const query = new URLSearchParams(search);
    return {
      theme: query.get('theme') === 'dark' ? 'dark' : 'light',
      density: query.get('density') === 'compact' ? 'compact' : 'comfortable',
      messages: query.get('messages') === 'pseudo' ? 'pseudo' : 'english',
      locale: query.get('locale') === 'de-DE' ? 'de-DE' : 'en-US',
      pack: demoLocale(query.get('pack')),
    };
  }
</script>

<script lang="ts">
  import DemoLanguage from '../../../docs/examples/locale/DemoLanguage.svelte';
  import { demoLabel, englishDemoLocale } from '../../../docs/examples/locale/locale.js';

  let { settings = $bindable() }: { settings: PlaygroundSettings } = $props();

  const selected = $derived(settings.pack ?? englishDemoLocale);
  const copy = (key: string) => demoLabel(selected.tag, `playground.settings.${key}`);

  $effect(() => {
    const root = document.documentElement;
    root.dataset.hieloTheme = settings.theme;
    root.dataset.hieloDensity = settings.density;
  });
</script>

<div
  class="settings"
  role="group"
  aria-label={copy('group')}
  lang={selected.tag}
  dir={settings.pack?.dir}
>
  <fieldset>
    <legend>{copy('theme')}</legend>
    <label><input type="radio" bind:group={settings.theme} value="light" /> {copy('light')}</label>
    <label><input type="radio" bind:group={settings.theme} value="dark" /> {copy('dark')}</label>
  </fieldset>
  <fieldset>
    <legend>{copy('density')}</legend>
    <label>
      <input type="radio" bind:group={settings.density} value="comfortable" />
      {copy('comfortable')}
    </label>
    <label>
      <input type="radio" bind:group={settings.density} value="compact" />
      {copy('compact')}
    </label>
  </fieldset>
  <DemoLanguage locale={selected} onchange={(tag) => (settings.pack = demoLocale(tag))} />
  <label>
    {copy('catalogue')}
    <select bind:value={settings.messages} data-testid="playground-catalogue">
      <option value="english">{settings.pack ? copy('selectedCatalogue') : 'English'}</option>
      <option value="pseudo">{copy('pseudo')}</option>
    </select>
  </label>
  <label>
    {copy('locale')}
    <select
      data-testid="playground-format-locale"
      value={settings.pack ? '' : settings.locale}
      onchange={(event) => {
        settings.locale = event.currentTarget.value === 'de-DE' ? 'de-DE' : 'en-US';
        settings.pack = undefined;
      }}
    >
      <option value="" disabled>{copy('usingLanguage')}</option>
      <option value="en-US">en-US</option>
      <option value="de-DE">de-DE</option>
    </select>
  </label>
</div>

<style>
  .settings {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-4);
    padding: var(--hielo-space-3) var(--hielo-space-5);
    border-bottom: 1px solid var(--hielo-color-border);
    background: var(--hielo-color-surface);
  }

  fieldset {
    display: inline-flex;
    gap: var(--hielo-space-4);
    margin: 0;
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }
</style>
