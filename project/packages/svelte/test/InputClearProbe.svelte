<script lang="ts">
  import type { Snippet } from 'svelte';

  import FormField from '../src/lib/form/FormField.svelte';
  import Input from '../src/lib/form/Input.svelte';

  let {
    clearLabel,
    value = 'logs/',
    leading,
    trailing,
    prefix,
    controlId,
    inlineLabel,
  }: {
    clearLabel?: string;
    value?: string;
    leading?: boolean;
    trailing?: boolean;
    prefix?: string;
    controlId?: string;
    inlineLabel?: boolean;
  } = $props();

  const authoredPrefix: Snippet | undefined = $derived(leading ? before : undefined);
  const authoredSuffix: Snippet | undefined = $derived(trailing ? after : undefined);
</script>

{#snippet before()}<b>Archive</b>{/snippet}
{#snippet after()}<i>readable path</i>{/snippet}

<FormField
  label="Object prefix"
  description="Key prefix."
  error="Too long"
  {controlId}
  {inlineLabel}
>
  <Input
    name="prefix"
    placeholder="logs/"
    autocomplete="off"
    required
    maxlength={20}
    {value}
    {clearLabel}
    {prefix}
    prefixContent={authoredPrefix}
    suffixContent={authoredSuffix}
  />
</FormField>
