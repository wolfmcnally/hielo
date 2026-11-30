# FileUpload, FileInput, FileDropzone and FileTokenGroup

File intake for a native form: a file input, an area to drop files on, the chosen files as removable tokens with an error on each file that breaks a declared limit, and `FileUpload`, which composes the three. They deal in `File[]` and never use the network: sending the files is the application's, from the bound `value` or from the form's data.

Live example: the playground page `#/primitives/files` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { FileDropzone, FileInput, FileTokenGroup, FileUpload } from '@wolfmcnally/hielo';
```

## FileUpload

See [FileUpload](file_upload_component.md).

## FileInput

See [FileInput](file_input.md).

## FileDropzone

See [FileDropzone](file_dropzone.md).

## FileTokenGroup

See [FileTokenGroup](file_token_group.md).

## Example

Excerpts of the playground example, checked against it by the test suite:

Choose `final.txt` and `budget.draft.txt`, then press **Send**. Both pass the file limits. The example app accepts only final versions, so it announces the refusal above the actions and shows how to fix it on the draft's token. During review, the tokens stack one per row while a draft is listed. Remove the draft and press **Send** again to see the remaining file from the form data.

```svelte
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
```

In the playground, switch the language to French and turn on **Afficher l’avertissement de téléversement**. Choose a final text file of 950,000 bytes. Its token shows the file size and its last-modified date and time, formatted in French and displayed in UTC. The token warns that the file is close to the 1 MB limit, and the upload warns about sensitive information. Press **Envoyer** to see the file listed in the submitted form data. Add a text file larger than 1 MB to see the limit error take precedence, then remove the oversized file to restore the upload warning.

```svelte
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
```

Choose two text files and turn on **Collapse attachment list**. With focus on **Show 1 more**, press Enter to show both tokens. Press Space on **Show fewer** to collapse the list again. Press **Send** to submit both files.

```svelte
<label>
  <input type="checkbox" bind:checked={collapseAttachments} />
  {copy.collapseAttachments}
</label>
```

In the playground, choose **Compact** in the appearance settings. Tab to **Signature**, then press Space or Enter to choose an image. Add a valid attachment, then turn on **Disable signature picker**. Tab past **Signature** and press **Send**. The submitted list includes the attachment and omits the signature.

```svelte
<FormField label={copy.signature} constraint={copy.optionalImage}>
  <FileInput name="signature" accept="image/*" disabled={disableSignature} />
</FormField>
```

```svelte
<label><input type="checkbox" bind:checked={disableSignature} /> {copy.disableSignature}</label>
```

The complete example is `project/apps/playground/src/primitives/FileUploadExample.svelte`.

## Edge cases

- `accept` takes extensions (`.pdf`), `audio/*`, `video/*`, `image/*` and media types without parameters; any other token is ignored, and a list with no valid token accepts every file. A file with no declared type matches only by extension. The platform's picker filters by the same list in its own way; Hielo's check is what decides.
- A form reset empties the list and the input, as the platform does for a file input; it cannot restore files chosen earlier.
- A named picker with no file still contributes an entry: an empty file with no name. The file contents are sent only by a `method="post"` form with `enctype="multipart/form-data"`; a `get` form sends file names.
- The same file can be listed twice; each listing is its own token. A platform may treat choosing the files already chosen as a cancelled pick, which adds nothing.
- A picker dismissed without a choice leaves the list as it was, even where the platform empties the input.
- A size error says by how much the file is over (Larger than 1 MB by 1 byte), since rounded sizes alone can look equal.
