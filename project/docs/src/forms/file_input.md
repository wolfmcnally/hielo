# FileInput

<!-- hielo:component FileInput -->

<!-- hielo:graph begin one-hop FileInput -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="FileInput">
<div class="cg-viewport" aria-label="FileInput: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="FileInput: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-FileInput-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="FileInput" data-to="FilePicker" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-FileInput-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="FileInput" data-users="" data-uses="FilePicker" role="img" aria-label="This component: FileInput, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">FileInput</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="FilePicker" data-users="FileInput FileUpload" data-uses="" href="../architecture/internal_components.md#filepicker" aria-label="FilePicker, internal component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42"/><rect class="cg-inner" x="286" y="149" width="164" height="36"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">FilePicker</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 192" width="272" height="192" role="group" aria-label="FileInput: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-FileInput-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="FileInput" data-to="FilePicker" d="M136,70 L136,146" marker-end="url(#cg-arrow-one-hop-FileInput-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="FileInput" data-users="" data-uses="FilePicker" role="img" aria-label="This component: FileInput, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">FileInput</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="FilePicker" data-users="FileInput FileUpload" data-uses="" href="../architecture/internal_components.md#filepicker" aria-label="FilePicker, internal component, implemented"><rect class="cg-box" x="90" y="146" width="92" height="42"/><rect class="cg-inner" x="93" y="149" width="86" height="36"/><circle class="cg-glyph" cx="102" cy="157" r="4"/><text class="cg-name" x="136" y="175"><tspan x="136">FilePicker</tspan></text></a></g></svg>
</div>
<figcaption>FileInput, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [FilePicker](../architecture/internal_components.md#filepicker).
<!-- hielo:graph end -->

A native file input, labelled and described by its [FormField](form_field.md), drawn as a button reading "Choose file" or "Choose files", with the names of the files it holds beside it. A click, Space, Enter or the field's label opens the platform's picker, with or without scripts; without scripts the names are not shown. Picking replaces the files it holds, as the platform does.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `files` | `File[]` | `[]` | Bindable. The files the input holds; writing it replaces them. |
| `triggerText` | `string` | Localized Choose file or Choose files | Visible picker text. Custom text is included after the FormField label in the input’s accessible name. Blank text uses the default. |
| `name`, `accept`, `multiple`, `required`, `disabled` | | | As the native attributes. |
| `onchange` | `(files: File[]) => void` | | Called once per pick, with the files picked. |

For a smaller trigger, set `data-hielo-density="compact"` on an ancestor. The picker follows the surrounding [theme density](../foundations/theming.md#theme-and-density) and keeps its native keyboard behavior. A disabled picker drops out of the tab order and its files are omitted from form submission.

See [FileUpload, FileInput, FileDropzone and FileTokenGroup](file_upload.md) for the shared examples and guidance.
