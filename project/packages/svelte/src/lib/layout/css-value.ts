// CSS values an application passes as props and Hielo writes into a style declaration.

/**
 * Whether `value` can be the whole value of one declaration. It is declaration text on the
 * server and on first render, so a value that is empty, could end the declaration, quote,
 * escape, use brackets or leave parentheses unbalanced is refused.
 */
function safeDeclarationValue(value: string): boolean {
  if (value.trim() === '' || /[;{}[\]!'"\\]|\/\*/.test(value)) return false;
  let depth = 0;
  for (const character of value) {
    depth += character === '(' ? 1 : character === ')' ? -1 : 0;
    if (depth < 0) return false;
  }
  return depth === 0;
}

/** The value when it is safe to declare, otherwise `undefined`, which declares nothing. */
export function declarationValue(value: string | undefined): string | undefined {
  return value !== undefined && safeDeclarationValue(value) ? value : undefined;
}
