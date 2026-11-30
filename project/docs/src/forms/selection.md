# Select, Multiselect, Autosuggest, OptionList and TokenGroup

Controls for choosing values from a list of options: one value, several values, a suggested value while typing, and a list for an application's own picker. Each option has an exact identity, its `value`; labels may repeat and are told apart by their descriptions. These choose values; an action menu is [Menu](../foundations/menu.md).

Live example: the playground page `#/primitives/choice` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import {
  Autosuggest,
  Multiselect,
  OptionList,
  Select,
  TokenGroup,
  type ChoiceEntry,
  type ChoiceOption,
} from '@wolfmcnally/hielo';
```

## Options

An option is `{ value, label, description?, disabled?, disabledReason? }`. Options can sit under a heading as a group, `{ label, options }`, such as "Recently used". Two options may share a label but never a value: a repeated value throws, because the choice would be ambiguous. A disabled option can still be reached by the keyboard, so its reason, shown in place of its description, is read.

Use `status="loading"` while the first page loads. Select, Multiselect and Autosuggest also accept `status="loading-more"` for an additional page. Keep passing the accepted options so users can navigate and choose them while the popup says “Loading more options.” The same text appears in the popup and its polite live region. An initial error can show a Retry button when you pass `onretry`. With no options shown and no status, the list says there are no matches.

If a background update removes a focused Retry button in Select, Multiselect or Autosuggest, focus returns to the combobox and the list stays open. The chosen values and any typed text are preserved.

Disabling an open Select or Multiselect closes its list, including when Retry has focus. The selection is preserved and returns to the form when the control is enabled again.

When you compose text with an input method (IME), Select and Multiselect keep the draft in the field. Automatic filtering and the manual `onfilter` callback use the text once you commit it. Cancelling composition leaves the filter as it was.

## Select

See [Select](select.md).

## Multiselect

See [Multiselect](multiselect.md). In the playground’s **Sites with inline tokens** field, Tab from the combobox to the first remove button. Press Enter to remove a token and move focus to the next one. Removing the final token returns focus to the combobox.

### Choose tags from a catalog

Use a filterable Multiselect to choose several tags from a catalog. Multiselect renders its selection with [TokenGroup](token_group.md). Set `inlineTokens` to show the tokens inside the control. For a separate review area, bind `selected` and set `hideTokens`. Render a TokenGroup from that same selection, use each option's `value` as the token ID, and remove that value from the selection in `ondismiss`.

With `filtering="auto"`, Multiselect searches the supplied options. With `filtering="manual"`, send `onfilter` text to your search and pass the accepted results with their `settledQuery`. A selection keeps its label and value even after it leaves the results. With a `name`, the form submits one field per selected value.

In the playground's **Tags** field, `env:prod` starts selected. Type `team`, then use Arrow Down and Enter to choose `team:storage`. Both tokens remain visible. Choose **Launch** to see both values in **Submitted**. Activate **Remove env:prod**, then choose **Launch** again to see only `team:storage` among the tag values.

Typed text filters the catalog. Only choosing an available option adds a token. For a workflow that accepts new values, [Autosuggest](autosuggest.md) can offer the typed text as a single suggestion via `enteredTextLabel`. The application owns validation and how accepted values accumulate in its TokenGroup.

## Autosuggest

See [Autosuggest](autosuggest.md).

## OptionList

See [OptionList](option_list.md).

In the Owner picker, enter a query and use **Fail owner lookup** to simulate a directory failure. From the search field, Tab to the listbox, then Tab to **Retry** and press Enter. Focus returns to the listbox while results load. The query and chosen owner stay in place, and you can choose from the recovered results with the keyboard.

## TokenGroup

See [TokenGroup](token_group.md).

## Dropdown header

Use the same `dropdownHeader` snippet with Select or Multiselect. In the playground’s **Primary sampling site** and **Backup sampling sites** fields, open the dropdown and Tab to **Reverse site order**. Enter or Space reverses the options and keeps their values. Shift+Tab returns to the combobox with the dropdown open. Escape from the action closes it and returns focus to the combobox.

## Example

Excerpts of the playground example, checked against it by the test suite. The complete example is `project/apps/playground/src/primitives/ChoiceExample.svelte`.

```svelte
<FormField label={copy('closeOnSelectSites', 'Sampling sites with immediate close')}>
  <Multiselect options={sites} filtering="auto" closeOnSelect />
</FormField>
```

```svelte
<div class="choice-inline-sites">
  <FormField label={copy('labelInline', 'Sites with inline tokens')}>
    <Multiselect options={inlineSites} selected={inlineSites} inlineTokens />
  </FormField>
</div>
```

```svelte
<FormField
  label={copy('sensorModel', 'Sensor model')}
  description={copy('pick', 'Pick by keyboard or pointer.')}
>
  <Select
    name="sensor"
    options={sensorModels}
    bind:selected={sensor}
    status={sensorStatus}
    disabled={sensorDisabled}
    onretry={() => (sensorStatus = undefined)}
  >
    {#snippet dropdownHeader()}<small>
        {copy('sensorCatalog', 'Sensor catalog')}
      </small>{/snippet}
    {#snippet dropdownFooter()}<small>{copy('varies', 'Models vary by region.')}</small>{/snippet}
    {#snippet optionContent(option: ChoiceOption)}
      {#if option.disabled}<small>{copy('unavailable', 'Unavailable')}</small>{/if}
    {/snippet}
  </Select>
</FormField>
<FormField
  label={copy('tags', 'Tags')}
  description={copy('serverResults', 'Results come from the server as you type.')}
>
  <Multiselect
    name="tags"
    options={tagResults}
    settledQuery={tagState.status === 'ready' ? tagState.text : null}
    bind:selected={tags}
    filtering="manual"
    enableSelectAll
    status={tagStatus}
    onfilter={filterTags}
    onchange={continueOnTagChange}
    tokenLimit={3}
  >
    {#snippet dropdownHeader()}<small>
        {copy('environmentTags', 'Environment tags')}
      </small>{/snippet}
    {#snippet dropdownFooter()}<small>
        {copy('chooseTags', 'Choose any number of tags.')}
      </small>{/snippet}
    {#snippet optionContent(option: ChoiceOption)}
      {#if option.value === 'cost:shared'}<small>{copy('common', 'Common')}</small>{/if}
    {/snippet}
  </Multiselect>
</FormField>
```

```svelte
{#snippet sitePickerHeader()}
  <h3>{copy('sites', 'Sampling sites')}</h3>
  <Button
    type="button"
    aria-pressed={headerSitesReversed}
    onclick={() => (headerSitesReversed = !headerSitesReversed)}
  >
    {copy('reverseSiteOrder', 'Reverse site order')}
  </Button>
{/snippet}

<FormField label={copy('primarySite', 'Primary sampling site')}>
  <Select
    options={headerSites}
    virtualization={{ height: '176px' }}
    dropdownHeader={sitePickerHeader}
  />
</FormField>
<FormField label={copy('backupSites', 'Backup sampling sites')}>
  <Multiselect
    options={headerSites}
    filtering="auto"
    virtualization={{ height: '176px' }}
    dropdownHeader={sitePickerHeader}
  />
</FormField>
```

```svelte
<OptionList
  ariaLabelledby="choice-owner-title"
  entries={ownerEntries}
  bind:value={owner}
  status={ownerStatus}
  onretry={() => (ownerStatus = 'loading')}
/>
```
