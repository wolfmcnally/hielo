export const touchSpec: string;
export const releaseSpec: string;

export function browserProfile(name?: string): {
  name: 'development' | 'release';
  engines: readonly string[];
  touch: boolean;
};
