<!--
  A text Input for a typed value with one exact form, such as a date or a time. On commit, text
  that parses is normalized and reported; empty text reports ''; anything else reports
  null, for the application to explain through its FormField. Internal: DateInput and TimeInput.
-->
<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import Input from '../form/Input.svelte';

  let {
    value = $bindable(''),
    parse,
    display,
    placeholder,
    name,
    disabled = false,
    readonly = false,
    autocomplete = 'off',
    onchange,
  }: {
    value?: string | undefined;
    parse: (text: string) => string | null;
    /** Format a settled value for display. Named submission still uses the parsed value. */
    display?: ((value: string, editing: boolean) => string) | undefined;
    placeholder: string;
    name?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    autocomplete?: 'on' | 'off' | undefined;
    onchange?: ((value: string | null) => void) | undefined;
  } = $props();

  const initial = untrack(() => value);
  const initialText = untrack(() => display?.(initial, false) ?? initial);
  let editing = $state(false);
  let draft = $state<string>();
  const text = $derived(display && draft !== value ? display(value, editing && !readonly) : value);
  const submitted = $derived(display ? (parse(value) ?? value) : value);

  function setText(next: string) {
    // The Input binding gets its initial visible text on a native reset. A real edit also
    // dispatches input, which records the user's exact text after the binding updates.
    draft = undefined;
    value = next === initialText ? initial : next;
  }

  function recordDraft(event: Event & { currentTarget: HTMLInputElement }) {
    draft = event.currentTarget.value;
    value = draft;
  }

  function commit() {
    const trimmed = value.trim();
    const parsed = trimmed === '' ? '' : parse(trimmed);
    if (parsed) {
      value = parsed;
      draft = undefined;
    }
    if (parsed || display) {
      // Firefox builds the implicit Enter submission before the next microtask.
      flushSync();
    }
    onchange?.(parsed);
  }
</script>

<Input
  bind:value={() => text, setText}
  name={display ? undefined : name}
  {disabled}
  {readonly}
  {placeholder}
  {autocomplete}
  spellcheck="false"
  onfocus={display ? () => (editing = true) : undefined}
  onblur={display ? () => (editing = false) : undefined}
  oninput={display || initialText !== initial ? recordDraft : undefined}
  onchange={commit}
/>
{#if display && name}
  <input type="hidden" {name} {disabled} value={submitted} />
{/if}
