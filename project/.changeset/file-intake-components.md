---
'@wolfmcnally/hielo': minor
---

Adds file intake: `FileInput`, `FileDropzone`, `FileTokenGroup` and `FileUpload`. Files stay `File[]` with no network; `FileUpload` checks declared accept, size and count limits per file, shows each problem on its file, announces them and blocks native submission until they are removed, and the form submits exactly the listed files. `Formatters` gain `fileSize` and the catalogue a `files` group.
