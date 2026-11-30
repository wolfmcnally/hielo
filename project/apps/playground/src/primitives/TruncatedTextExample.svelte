<script lang="ts" module>
  import { parseIStringLiteral } from '@wolfmcnally/istring';

  const reportTitle = parseIStringLiteral(`
    "Temperature readings along the northern ridge"~en-US
    "Temperaturwerte"~de-DE
  `);
  const germanTitle = reportTitle.get('de-DE');

  export const englishLabels = {
    changeFilename: 'Change the file name',
    changeOwner: 'Change the owner',
    owner: 'Owner:',
    reportLocale: 'Report title locale',
    currentLocale: 'Current locale',
    reliability: 'Platform reliability engineering',
  };
</script>

<script lang="ts">
  import { Button, HieloLocale, TruncatedText, useHieloLocale } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  const locale = useHieloLocale();
  const long = 'observations/2026/northern-ridge/frost/daily-temperature-and-frost-readings.csv';
  let reportLocale = $state<string>();
  const reportLanguage = $derived(
    reportTitle.get(reportLocale ?? locale.locale) === germanTitle ? 'de-DE' : 'en-US',
  );
  let text = $state('notes.txt');
  let showTeam = $state(false);
</script>

<div class="truncated-box" data-testid="truncated-long"><TruncatedText text={long} /></div>
<div class="truncated-box truncated-box--changing" data-testid="truncated-changing">
  <TruncatedText tooltipText={reportTitle} class="truncated-fixed">
    <Button onclick={() => (text = text === 'notes.txt' ? long : 'notes.txt')}>
      {copy.changeFilename}
    </Button>
    {text}
  </TruncatedText>
</div>
<div class="truncated-box" data-testid="truncated-authored">
  <TruncatedText class="truncated-fixed">
    {copy.owner} <strong>{showTeam ? copy.reliability : 'Ana'}</strong>
  </TruncatedText>
</div>
<Button onclick={() => (showTeam = !showTeam)}>
  {copy.changeOwner}
</Button>

<div class="truncated-box" data-testid="truncated-report">
  <label>
    <span lang={labels?.reportLocale === undefined ? 'en-US' : undefined}>
      {labels?.reportLocale ?? englishLabels.reportLocale}
    </span>
    <select bind:value={reportLocale}>
      <option value={undefined} lang={labels?.currentLocale === undefined ? 'en-US' : undefined}>
        {labels?.currentLocale ?? englishLabels.currentLocale}
      </option>
      <option value="de-DE">de-DE</option>
      <option value="fr-FR">fr-FR</option>
    </select>
  </label>
  <div lang={reportLanguage}>
    <HieloLocale locale={reportLocale}>
      <TruncatedText text={reportTitle} class="truncated-fixed" />
    </HieloLocale>
  </div>
</div>

<style>
  /* The measured text keeps one width whatever its text, so only a text change remeasures it. */
  :global(.truncated-fixed) {
    width: 100%;
  }

  .truncated-box {
    width: 12rem;
    margin-bottom: var(--hielo-space-3);
  }

  .truncated-box--changing {
    width: 20rem;
    max-width: 100%;
  }
</style>
