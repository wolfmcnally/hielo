import { mount, unmount } from 'svelte';

import DemoLanguage from './locale/DemoLanguage.svelte';
import DemoPreview from './locale/DemoPreview.svelte';
import { demoLabel, demoLocale, englishDemoLocale } from './locale/locale.ts';
import { createDemoSelection } from './locale/selection.svelte.ts';
import './preview.css';

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

export function start(examples) {
  const initial = demoLocale(new URLSearchParams(location.search).get('pack'));
  const selection = createDemoSelection(initial ?? englishDemoLocale);
  const updateChrome = [];

  function language(target, scope = target) {
    const updateLanguage = () => {
      target.lang = selection.current.tag;
      scope.dir = selection.current.dir;
    };
    updateChrome.push(updateLanguage);
    updateLanguage();
    mount(DemoLanguage, {
      target,
      props: {
        get locale() {
          return selection.current;
        },
        onchange(tag) {
          const locale = demoLocale(tag);
          if (!locale) return;
          selection.current = locale;
          for (const update of updateChrome) update();
        },
      },
    });
  }

  function preview(target, variant) {
    target.classList.add('hielo-preview');
    return mount(DemoPreview, {
      target,
      props: {
        get locale() {
          return selection.current;
        },
        variant,
      },
    });
  }

  for (const gallery of document.querySelectorAll('.hielo-gallery')) {
    const controls = element('div');
    controls.className = 'hielo-gallery-tools';
    gallery.before(controls);
    language(controls);
  }

  for (const panel of document.querySelectorAll('[data-hielo-example]')) {
    const variants = examples[panel.dataset.hieloExample];
    const toolbar = element('div');
    toolbar.className = 'hielo-example-tools';
    const pre = panel.querySelector('pre');
    pre.dir = 'ltr';
    pre.lang = 'en-US';
    const code = pre.querySelector('code');
    const surface = element('div');
    const panes = element('div');
    panes.className = 'hielo-example-panes';
    // Stop the book's shortcuts after the demo's delegated handlers on the surface.
    panes.addEventListener('keydown', (event) => {
      if (surface.contains(event.target)) event.stopPropagation();
    });
    const source = element('div');
    source.className = 'hielo-example-source';
    const sourceHeader = element('div');
    sourceHeader.className = 'hielo-example-copy';
    const copy = element('button');
    copy.type = 'button';
    const status = element('span');
    status.setAttribute('role', 'status');
    sourceHeader.append(copy, status);
    source.append(sourceHeader, pre);
    panes.append(surface, source);
    panel.append(toolbar, panes);

    let selected;
    let instance;
    let copyStatus;
    const copyChrome = () => {
      const { tag } = selection.current;
      const name = demoLabel(tag, 'manual.example').replace(
        '{component}',
        panel.dataset.hieloExample,
      );
      panel.setAttribute('aria-label', name);
      panel.lang = tag;
      sourceHeader.lang = tag;
      copy.textContent = demoLabel(tag, 'manual.copy');
      status.textContent = copyStatus ? demoLabel(tag, copyStatus) : '';
    };
    updateChrome.push(copyChrome);
    function show(index) {
      selected = variants[index];
      if (instance) void unmount(instance);
      code.textContent = selected.source;
      copyStatus = undefined;
      copyChrome();
      instance = preview(surface, selected);
    }

    language(toolbar, panel);
    if (variants.length > 1) {
      // Every variant name stays visible: one pressed button per variant, never a menu.
      const group = element('div');
      group.setAttribute('role', 'group');
      group.className = 'hielo-example-variants';
      const buttons = variants.map(({ id }, index) => {
        const button = element('button');
        button.dataset.hieloVariant = id;
        button.type = 'button';
        button.setAttribute('aria-pressed', String(index === 0));
        button.addEventListener('click', () => {
          if (selected === variants[index]) return;
          for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
          show(index);
        });
        return button;
      });
      group.append(...buttons);
      toolbar.append(group);
      const variantChrome = () => {
        const { tag } = selection.current;
        group.setAttribute(
          'aria-label',
          demoLabel(tag, 'manual.variants').replace('{component}', panel.dataset.hieloExample),
        );
        for (const [index, { variantLabel }] of variants.entries()) {
          buttons[index].textContent = demoLabel(tag, variantLabel);
        }
      };
      updateChrome.push(variantChrome);
      variantChrome();
    }
    function copyUnavailable() {
      copyStatus = 'manual.copyUnavailable';
      copyChrome();
    }
    function copied() {
      copyStatus = 'manual.copied';
      copyChrome();
    }

    if (!window.isSecureContext && window.ClipboardJS) {
      // mdBook already loads ClipboardJS for its code blocks on plain HTTP.
      const clipboard = new window.ClipboardJS(copy, { text: () => selected.source });
      clipboard.on('success', (event) => {
        event.clearSelection();
        copied();
      });
      clipboard.on('error', copyUnavailable);
    } else {
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(selected.source);
          copied();
        } catch {
          copyUnavailable();
        }
      });
    }
    show(0);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target: host, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(host);
        preview(host, examples[host.dataset.hieloThumbnail][0]);
      }
    },
    { rootMargin: '200px' },
  );
  for (const host of document.querySelectorAll('[data-hielo-thumbnail]')) observer.observe(host);
}
