<script lang="ts">
  import { AdaptiveColor, Color } from '@wolfmcnally/color';
  import { IString } from '@wolfmcnally/istring';
  import {
    Button,
    Dialog,
    FormField,
    HieloLocale,
    Input,
    LoadingState,
    Menu,
    ResourceCount,
    Tooltip,
    TruncatedText,
    createFormatters,
    englishMessages,
    type HieloMessagesInput,
  } from '@wolfmcnally/hielo';
  import hebrewMessages from '@wolfmcnally/hielo/locale/he-IL';

  const pack = { states: { loading: 'در حال بارگیری' } } satisfies HieloMessagesInput;
  const requested = 'fa-IR-u-nu-arabext';
  const instant = '2026-11-27T00:05:00.000Z';
  const unsupported = 'qaa-Qaaa-QM';
  const fallback =
    Intl.NumberFormat.supportedLocalesOf([unsupported]).length === 0 ? 'de-DE' : unsupported;
  let count = $state(1234);
  const records = $derived(
    Array.from({ length: count }, (_, id) => ({ id: String(id), value: id })),
  );

  const title = new IString({
    variants: { 'en-US': 'Revenue <forecast> by region', 'ar-SA': 'توقعات الإيرادات حسب المنطقة' },
  });
  const help = new IString({
    variants: { 'en-US': 'Open the forecast', 'ar-SA': 'افتح التوقعات' },
  });
  const arabic = {
    states: { resources: ({ countText }) => `الموارد: ${countText}` },
  } satisfies HieloMessagesInput;
  const ink = new AdaptiveColor(
    Color.from8Bit(9, 105, 218, 0.45),
    Color.from8Bit(108, 192, 255, 0.65),
  );
  const group = {
    id: 'inks',
    text: 'Inks',
    items: [
      { id: 'adaptive', text: 'Adaptive ink', swatch: ink },
      { id: 'fixed', text: 'Fixed ink', swatch: Color.from8Bit(9, 105, 218, 0.45) },
    ],
  };
  let activeLocale = $state<'en-US' | 'ar-SA'>('en-US');
  let hebrewDialogOpen = $state(false);
  let scheme = $state<'light' | 'dark'>('light');
  const direction = $derived(activeLocale === 'ar-SA' ? 'rtl' : 'ltr');
</script>

<section lang="fa-IR" dir="rtl" aria-label="نمونهٔ زبان فارسی">
  <HieloLocale locale={requested} messages={pack}>
    <div data-testid="packed-locale-loading"><LoadingState /></div>
    <time datetime={instant}>{createFormatters(requested).date(new Date(instant))}</time>
    <FormField label="نام پرونده">
      <Input placeholder="گزارش" />
    </FormField>
    <Button onclick={() => (count += 1)}>افزودن پرونده</Button>
    <div lang="en" dir="ltr" data-testid="packed-locale-direction">
      <div data-testid="packed-locale-count"><ResourceCount {records} /></div>
      <ResourceCount records={[]} />
    </div>
    <HieloLocale messages={{ states: { loading: '' } }}>
      <div data-testid="packed-locale-empty"><LoadingState /></div>
    </HieloLocale>
    <HieloLocale locale={fallback}>
      <div lang="en" data-testid="packed-locale-format-fallback"><ResourceCount {records} /></div>
      <div data-testid="packed-locale-inherited"><LoadingState /></div>
    </HieloLocale>
  </HieloLocale>
</section>

<section lang={activeLocale} dir={direction} aria-label="Public Agua values">
  <Button onclick={() => (activeLocale = activeLocale === 'en-US' ? 'ar-SA' : 'en-US')}>
    Switch host locale
  </Button>
  <HieloLocale locale={activeLocale} messages={activeLocale === 'ar-SA' ? arabic : englishMessages}>
    <div data-testid="packed-authored-title"><TruncatedText text={title} /></div>
    <div data-testid="packed-authored-count"><ResourceCount {records} /></div>
    <Tooltip text={help}>
      {#snippet children(trigger)}<Button {...trigger}>Forecast help</Button>{/snippet}
    </Tooltip>
    <div lang="en-US" dir="ltr" data-testid="packed-authored-nested">
      <HieloLocale locale="en-US" messages={englishMessages}>
        <TruncatedText text={title} />
        <ResourceCount {records} />
      </HieloLocale>
    </div>
  </HieloLocale>
  <div data-hielo-theme="dark" style:--hielo-color-scheme={scheme}>
    <Button onclick={() => (scheme = scheme === 'dark' ? 'light' : 'dark')}>
      Switch ink scheme
    </Button>
    <Menu label="Choose ink" swatch={ink} items={[group]} onItemClick={() => {}} />
    <span hidden data-testid="packed-swatch-light" style:background-color="rgb(9 105 218 / 45%)"
    ></span>
    <span hidden data-testid="packed-swatch-dark" style:background-color="rgb(108 192 255 / 65%)"
    ></span>
  </div>
</section>

<section lang="he-IL" dir="rtl" aria-label="Hebrew message pack">
  <HieloLocale locale="he-IL" messages={hebrewMessages}>
    <Button onclick={() => (hebrewDialogOpen = true)}>הצגת חלון</Button>
    <Dialog bind:open={hebrewDialogOpen} header="דוגמה לחלון">תוכן לדוגמה</Dialog>
  </HieloLocale>
</section>
