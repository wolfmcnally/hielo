# Get Started

Install the components in a Svelte 5 application:

```bash
npm install @wolfmcnally/hielo
```

Import `@wolfmcnally/hielo/theme.css` once, then the components. Each component's page in this manual shows working Svelte source to copy. Version 0.1.0 is a preview: the API may change before 1.0.

## Work on Hielo

To work on Hielo itself, clone the repository and, from its root, run:

```bash
./bin/setup
```

That installs the locked packages. Then:

```bash
./bin/test
```

runs every test, and

```bash
./bin/pnpm run dev
```

starts the playground, a small Vite application that shows the components working in a browser. It always listens over plain HTTP on port 4791 on every interface, so another device on your network can open it at `http://<machine>:4791/`.

## Browsers

Hielo targets the browsers with the `popover` attribute and `<dialog>`: Chrome and Edge 114, Firefox 125 and Safari 17 and later. Local development tests use desktop Chromium from the locked Playwright release. Before release, qualification also runs the locked Firefox and WebKit engines and the playground's touch project. See the [Accessibility Report](architecture/accessibility_report.md) for what each engine covers and which checks still need a person with a real browser or device.
