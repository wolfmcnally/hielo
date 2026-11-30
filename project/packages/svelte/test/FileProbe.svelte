<script lang="ts">
  import FileInput from '../src/lib/file/FileInput.svelte';
  import FileTokenGroup from '../src/lib/file/FileTokenGroup.svelte';
  import FileUpload from '../src/lib/file/FileUpload.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';

  let {
    probe,
    withFiles = false,
    showSize,
    showLastModified = false,
    locale,
    warnings = false,
    groupWarning,
    fieldError,
    readonly = false,
    disabled = false,
    duplicateNames = false,
  }: {
    probe: 'upload' | 'tokens';
    withFiles?: boolean;
    showSize?: boolean;
    showLastModified?: boolean;
    locale?: string;
    warnings?: boolean;
    groupWarning?: string;
    fieldError?: string;
    readonly?: boolean;
    disabled?: boolean;
    duplicateNames?: boolean;
  } = $props();

  const fileWarning = (file: File) => `Review ${file.name}`;
  const files = [
    new File([new Uint8Array(1500)], 'notes.txt', {
      type: 'text/plain',
      lastModified: Date.UTC(2026, 10, 30, 23, 30),
    }),
    new File([new Uint8Array(10)], 'scan.pdf', { type: 'application/pdf', lastModified: 0 }),
  ];
  const duplicateMessages = {
    choice: {
      removeToken: ({ label }: { label: string }) => `إزالة ${label}`,
      showMore: ({ countText }: { countText: string }) => `عرض ${countText} أخرى`,
      showFewer: 'عرض أقل',
    },
  };
</script>

{#if probe === 'upload'}
  <HieloLocale {locale}>
    <FormField label="Attachments" constraint="Up to 1 MB each" error={fieldError}>
      <FileUpload
        name="attachments"
        multiple
        accept=".txt"
        required
        value={withFiles ? files : undefined}
        {showSize}
        {showLastModified}
        fileWarning={warnings ? fileWarning : undefined}
        warning={groupWarning}
      />
    </FormField>
  </HieloLocale>
  <FormField label="Signature">
    <FileInput name="signature" />
  </FormField>
{:else}
  <HieloLocale {locale} messages={duplicateNames ? duplicateMessages : undefined}>
    <FileTokenGroup
      files={duplicateNames ? [files[0]!, files[0]!] : files}
      limit={duplicateNames ? 1 : undefined}
      {readonly}
      {disabled}
      {showSize}
      {showLastModified}
      fileWarning={warnings ? fileWarning : undefined}
      errors={[undefined, 'Not an accepted type (.txt)']}
      onremove={() => {}}
    />
  </HieloLocale>
{/if}
