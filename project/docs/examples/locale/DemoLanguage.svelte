<script lang="ts">
  import { demoLabel, demoLocales, type DemoLocale } from './locale.js';

  let { locale, onchange }: { locale: DemoLocale; onchange: (tag: string) => void } = $props();
</script>

<label lang={locale.tag} dir={locale.dir}>
  {demoLabel(locale.tag, 'host.language')}
  <select
    data-hielo-language
    value={locale.tag}
    onchange={(event) => onchange(event.currentTarget.value)}
    onkeydown={(event) => event.stopPropagation()}
  >
    {#each demoLocales as choice (choice.tag)}
      <option value={choice.tag} lang={choice.tag} dir={choice.dir}>{choice.nativeName}</option>
    {/each}
  </select>
</label>
