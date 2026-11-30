<script lang="ts">
  import { Button, LiveRegion, SpaceBetween } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.live');

  const draftMessage = (number: number) =>
    copy('draftSaved', 'Draft {draft} saved').replace('{draft}', String(number));

  let draft = $state(0);
  let draftSpeech = $state('');
  const draftStatus = $derived(draft > 0 ? draftMessage(draft) : '');
  const showTranslatedDraft = $derived(draftSpeech !== draftStatus);

  let files = $state(0);
  let filesSpeech = $state('');

  let uploadSpeech = $state<readonly string[]>();
  const uploadStatus = $derived([
    copy('complete', 'Upload complete'),
    copy('uploadedFiles', '3 files'),
  ]);
  const showTranslatedUpload = $derived(
    uploadSpeech?.some((line, index) => line !== uploadStatus[index]) ?? false,
  );
</script>

<SpaceBetween size={2}>
  <SpaceBetween direction="horizontal" size={2}>
    <Button onclick={() => (draftSpeech = draftMessage(++draft))}>
      {copy('saveDraft', 'Save draft')}
    </Button>
    <Button
      onclick={() => {
        draft = 0;
        draftSpeech = '';
      }}
    >
      {copy('discard', 'Discard')}
    </Button>
    <p>
      <!-- Keep the action's words stable for the live region while updating the visible status. -->
      <LiveRegion tag="span" visuallyHidden={showTranslatedDraft}>{draftSpeech}</LiveRegion>
      {#if showTranslatedDraft}<span>{draftStatus}</span>{/if}
    </p>
  </SpaceBetween>
  <SpaceBetween direction="horizontal" size={2}>
    <Button
      onclick={() => {
        files += 1;
        filesSpeech = copy('queued', 'Files queued: {count}').replace('{count}', String(files));
      }}
    >
      {copy('addFile', 'Add file')}
    </Button>
    <span data-testid="file-count">{files}</span>
    <LiveRegion visuallyHidden>{filesSpeech}</LiveRegion>
  </SpaceBetween>
  <SpaceBetween direction="horizontal" size={2}>
    <Button onclick={() => (uploadSpeech = uploadSpeech ? undefined : uploadStatus)}>
      {uploadSpeech ? copy('hide', 'Hide upload status') : copy('show', 'Show upload status')}
    </Button>
    {#if uploadSpeech}
      <LiveRegion visuallyHidden={showTranslatedUpload}>
        {#each uploadSpeech as line, index (index)}<div>{line}</div>{/each}
      </LiveRegion>
      {#if showTranslatedUpload}
        <div>
          {#each uploadStatus as line, index (index)}<div>{line}</div>{/each}
        </div>
      {/if}
    {/if}
  </SpaceBetween>
</SpaceBetween>
