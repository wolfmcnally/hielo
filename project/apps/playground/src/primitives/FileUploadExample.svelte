<script module lang="ts">
  export const englishLabels = {
    attachments: 'Attachments',
    constraint: 'Text files or images, up to 1 MB each, at most 3 files.',
    sensitive: 'Check attachments for sensitive information.',
    nearLimit: 'Approaching the 1 MB limit',
    draftError: 'Replace this draft with the final file.',
    attachmentReviewError: 'Review the highlighted attachments.',
    signature: 'Signature',
    optionalImage: 'Optional. One image.',
    disableSignature: 'Disable signature picker',
    reset: 'Reset',
    send: 'Send',
    listed: 'Listed:',
    attachmentPreviews: 'Show attachment previews',
    collapseAttachments: 'Collapse attachment list',
    uploadWarning: 'Show upload warning',
    submitted: 'Submitted:',
    standaloneTokens: 'Standalone file tokens',
    choosePreviewFiles: 'Choose preview files',
    showPreviews: 'Show previews',
    showTokens: 'Show tokens',
    readonlyTokens: 'Read-only tokens',
    disableRemoval: 'Disable removal',
    previewFiles: 'Preview files',
  };
</script>

<script lang="ts">
  import {
    Button,
    FileInput,
    FileTokenGroup,
    FileUpload,
    Form,
    FormField,
  } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  let attachments = $state<File[]>([]);
  let submitted = $state('');
  let reviewAttempted = $state(false);
  let showAttachmentPreviews = $state(false);
  let collapseAttachments = $state(false);
  let showUploadWarning = $state(false);
  let disableSignature = $state(false);
  let previewFiles = $state<File[]>([]);
  let showThumbnail = $state(false);
  let showTokens = $state(true);
  let readonlyTokens = $state(false);
  let disabledTokens = $state(false);

  // This example only accepts final versions. The app owns that rule and its feedback.
  const isDraft = (file: File) => file.name.endsWith('.draft.txt');
  const hasDrafts = $derived(attachments.some(isDraft));

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (hasDrafts) {
      reviewAttempted = true;
      submitted = '';
      return;
    }
    reviewAttempted = false;
    submitted = [...new FormData(event.currentTarget)]
      .map(([name, value]) => `${name}=${value instanceof File ? value.name : value}`)
      .join('&');
  }
</script>

<Form
  method="post"
  enctype="multipart/form-data"
  error={reviewAttempted && hasDrafts ? copy.attachmentReviewError : undefined}
  onsubmit={submit}
  onreset={() => {
    reviewAttempted = false;
    submitted = '';
  }}
>
  <FormField label={copy.attachments} constraint={copy.constraint}>
    <FileUpload
      name="attachments"
      bind:value={attachments}
      showLastModified
      showThumbnail={showAttachmentPreviews}
      tokenAlignment={reviewAttempted && hasDrafts ? 'vertical' : undefined}
      tokenLimit={collapseAttachments ? 1 : undefined}
      warning={showUploadWarning ? copy.sensitive : undefined}
      fileError={(file) => (reviewAttempted && isDraft(file) ? copy.draftError : undefined)}
      fileWarning={(file) => (file.size > 900_000 ? copy.nearLimit : undefined)}
      multiple
      accept=".txt,image/*"
      maxSize={1_000_000}
      maxFiles={3}
      required
    />
  </FormField>
  <FormField label={copy.signature} constraint={copy.optionalImage}>
    <FileInput name="signature" accept="image/*" disabled={disableSignature} />
  </FormField>
  {#snippet actions()}
    <Button type="reset">{copy.reset}</Button>
    <Button type="submit" variant="primary">{copy.send}</Button>
  {/snippet}
</Form>
<p>
  {copy.listed}
  <span data-testid="file-listed">{attachments.map((file) => file.name).join(', ')}</span>
</p>
<label>
  <input type="checkbox" bind:checked={showAttachmentPreviews} />
  {copy.attachmentPreviews}
</label>
<label>
  <input type="checkbox" bind:checked={collapseAttachments} />
  {copy.collapseAttachments}
</label>
<label><input type="checkbox" bind:checked={showUploadWarning} /> {copy.uploadWarning}</label>
<label><input type="checkbox" bind:checked={disableSignature} /> {copy.disableSignature}</label>
<p>{copy.submitted} <span data-testid="file-submitted">{submitted}</span></p>

<details data-testid="standalone-file-tokens">
  <summary>{copy.standaloneTokens}</summary>
  <label>
    {copy.choosePreviewFiles}
    <input
      type="file"
      multiple
      onchange={(event) => {
        previewFiles = [...(event.currentTarget.files ?? [])];
      }}
    />
  </label>
  <label><input type="checkbox" bind:checked={showThumbnail} /> {copy.showPreviews}</label>
  <label><input type="checkbox" bind:checked={showTokens} /> {copy.showTokens}</label>
  <label><input type="checkbox" bind:checked={readonlyTokens} /> {copy.readonlyTokens}</label>
  <label><input type="checkbox" bind:checked={disabledTokens} /> {copy.disableRemoval}</label>
  {#if showTokens}
    <FileTokenGroup
      files={previewFiles}
      label={copy.previewFiles}
      alignment="vertical"
      limit={1}
      {showThumbnail}
      readonly={readonlyTokens}
      disabled={disabledTokens}
      onremove={(index) => (previewFiles = previewFiles.filter((_, at) => at !== index))}
    />
  {/if}
</details>
