const desktopEngines = ['chromium', 'firefox', 'webkit'];
export const touchSpec = 'apps/playground/e2e/touch.spec.ts';
export const releaseSpec = 'apps/playground/e2e/release.spec.mjs';

export function browserProfile(name = process.env.HIELO_BROWSER_PROFILE ?? 'development') {
  if (name === 'development') return { name, engines: ['chromium'], touch: false };
  if (name === 'release') return { name, engines: desktopEngines, touch: true };
  throw new Error('HIELO_BROWSER_PROFILE must be development or release');
}
