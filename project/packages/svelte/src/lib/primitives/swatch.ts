// Converts CSS or Agua colors into swatch style properties for `MenuCore`. Internal.
import type { AdaptiveColor, Color } from '@wolfmcnally/color';

export interface SwatchPaint {
  readonly background?: string;
  readonly light?: string;
  readonly dark?: string;
}

function cssColor({ red, green, blue, alpha }: Color): string {
  return `rgb(${red * 255} ${green * 255} ${blue * 255} / ${alpha})`;
}

export function swatchPaint(colour: string | Color | AdaptiveColor): SwatchPaint {
  if (typeof colour === 'string') return { background: colour };
  if ('red' in colour) return { background: cssColor(colour) };
  return { light: cssColor(colour.light), dark: cssColor(colour.dark) };
}
