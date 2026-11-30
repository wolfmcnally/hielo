# FileDropzone

<!-- hielo:component FileDropzone -->

<!-- hielo:graph begin one-hop FileDropzone -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="FileDropzone">
<div class="cg-viewport" aria-label="FileDropzone: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="FileDropzone: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-FileDropzone-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="FileUpload" data-to="FileDropzone" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-FileDropzone-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="FileUpload" data-users="" data-uses="FieldMessage FileDropzone FilePicker FileTokenGroup" href="file_upload_component.md" aria-label="FileUpload, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">FileUpload</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="FileDropzone" data-users="FileUpload" data-uses="" role="img" aria-label="This component: FileDropzone, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">FileDropzone</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="FileDropzone: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-FileDropzone-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="FileUpload" data-to="FileDropzone" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-FileDropzone-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="FileUpload" data-users="" data-uses="FieldMessage FileDropzone FilePicker FileTokenGroup" href="file_upload_component.md" aria-label="FileUpload, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">FileUpload</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="FileDropzone" data-users="FileUpload" data-uses="" role="img" aria-label="This component: FileDropzone, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">File</tspan><tspan x="82" dy="20">Dropzone</tspan></text></g></g></svg>
</div>
<figcaption>FileDropzone, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [FileUpload](file_upload_component.md).
- Uses: none.
<!-- hielo:graph end -->

An area that takes files dropped on it, around its content ("Drop files here" when it has none). It answers only drags that carry files and is marked `data-active` while one is over it. Dropping needs a pointer, so always put a visible `FileInput` with it: the same files must be choosable by click, touch and keyboard. The area adds no tab stop.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `ondrop` | `(files: File[]) => void` | required | Called with the files dropped. |
| `disabled` | `boolean` | `false` | Drops are refused (and the browser still does not open the file). |
| `children` | `Snippet` | | The content. |

See [FileUpload, FileInput, FileDropzone and FileTokenGroup](file_upload.md) for the shared examples and guidance.
