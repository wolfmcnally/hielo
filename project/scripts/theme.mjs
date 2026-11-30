import { readFileSync, writeFileSync } from 'node:fs';

import { AdaptiveColor, Color } from '@wolfmcnally/color';
import { toPercentFloat } from '@wolfmcnally/numeric';

const templatePath = new URL('./theme.template.css', import.meta.url);
const outputPath = new URL('../packages/svelte/src/lib/theme.css', import.meta.url);

const pair = (light, dark) => new AdaptiveColor(Color.from8Bit(...light), Color.from8Bit(...dark));

// RGB bytes and optional fractional opacity, in CSS declaration order.
const palette = {
  background: pair([244, 247, 250], [14, 22, 32]),
  surface: pair([255, 255, 255], [22, 33, 45]),
  'surface-raised': pair([255, 255, 255], [29, 42, 56]),
  'surface-hover': pair([234, 241, 248], [34, 50, 67]),
  text: pair([14, 26, 39], [231, 238, 245]),
  'text-secondary': pair([75, 91, 108], [166, 180, 194]),
  'text-on-accent': pair([255, 255, 255], [10, 26, 41]),
  border: pair([211, 220, 229], [47, 63, 80]),
  'border-control': pair([122, 138, 155], [127, 144, 162]),
  accent: pair([10, 107, 179], [108, 192, 255]),
  'accent-hover': pair([8, 90, 151], [147, 209, 255]),
  'focus-ring': pair([10, 107, 179], [108, 192, 255]),
  backdrop: pair([14, 26, 39, 0.45], [4, 8, 12, 0.65]),
  'status-success': pair([29, 122, 55], [95, 208, 127]),
  'status-error': pair([192, 38, 45], [255, 123, 123]),
  'status-warning': pair([138, 90, 0], [242, 184, 75]),
  'status-info': pair([10, 107, 179], [108, 192, 255]),
  'status-neutral': pair([91, 104, 118], [166, 180, 194]),
};

const shadowAmbient = pair([14, 26, 39, 0.18], [0, 0, 0, 0.5]);
const shadowContact = pair([14, 26, 39, 0.12], [0, 0, 0, 0.4]);

function cssColor(color) {
  if (color.alpha === 1) return color.toHexRGB();
  const channels = [color.red, color.green, color.blue].map((channel) => Math.round(channel * 255));
  return `rgb(${channels.join(' ')} / ${toPercentFloat(color.alpha, 0)})`;
}

function replaceMarker(css, marker, value) {
  const parts = css.split(marker);
  if (parts.length !== 2) throw new Error(`expected exactly one ${marker} in theme.template.css`);
  return parts.join(value);
}

function renderTheme(css) {
  for (const mode of ['light', 'dark']) {
    const prefix = `__HIELO_${mode.toUpperCase()}`;
    const declarations = Object.entries(palette)
      .map(([role, color]) => `  --hielo-color-${role}: ${cssColor(color[mode])};`)
      .join('\n');
    css = replaceMarker(css, `  /* ${prefix}_PALETTE__ */`, declarations);
    css = replaceMarker(css, `${prefix}_AMBIENT__`, cssColor(shadowAmbient[mode]));
    css = replaceMarker(css, `${prefix}_CONTACT__`, cssColor(shadowContact[mode]));
  }
  if (css.includes('__HIELO_')) throw new Error('unexpected marker in theme.template.css');
  return css;
}

try {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('usage: node scripts/theme.mjs [--check]');
  }
  const css = Buffer.from(renderTheme(readFileSync(templatePath, 'utf8')));
  if (args[0] === '--check') {
    if (!css.equals(readFileSync(outputPath))) {
      throw new Error('theme.css is stale. Run node scripts/theme.mjs from project/.');
    }
  } else {
    writeFileSync(outputPath, css);
  }
} catch (error) {
  console.error(`theme: ${error.message}`);
  process.exitCode = 1;
}
