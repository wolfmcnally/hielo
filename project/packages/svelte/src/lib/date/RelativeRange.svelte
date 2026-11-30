<!--
  The relative ranges a DateRangePicker offers, as one radio group in its own field: "Last 7
  days" and the like, chosen with the arrow keys. Optional content follows the draft selection.
  Internal: DateRangePicker only.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';

  import FormField from '../form/FormField.svelte';
  import RadioGroup, { type RadioOption } from '../form/RadioGroup.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import type { RelativeDuration } from './date.js';

  let {
    options,
    value = $bindable(),
    error,
    content,
  }: {
    options: readonly (RadioOption & { duration: RelativeDuration })[];
    /** Bindable: the chosen duration's key. */
    value?: string | undefined;
    error?: string | undefined;
    content?: Snippet<[draft: RelativeDuration | undefined]> | undefined;
  } = $props();

  const locale = useHieloLocale();
  const name = $props.id();

  // The radios are a draft, not a value of any form they sit in: native radios need a name to
  // group, so the enclosing form's submission drops it.
  const outOfForm: Attachment<HTMLElement> = (element) => {
    const form = element.closest('form');
    const drop = (event: FormDataEvent) => event.formData.delete(name);
    form?.addEventListener('formdata', drop);
    return () => form?.removeEventListener('formdata', drop);
  };
</script>

<div {@attach outOfForm}>
  <FormField label={locale.messages.dates.relative} group {error}>
    <RadioGroup {options} {name} bind:value />
  </FormField>
  {@render content?.(options.find((option) => option.value === value)?.duration)}
</div>
