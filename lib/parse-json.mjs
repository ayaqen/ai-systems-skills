// JSON.parse discards earlier values for duplicate names before a reviver
// sees them. After validating syntax, scan whole string tokens so quoted
// braces and colons in a passage or rationale cannot masquerade as keys.
export function parseJson(source) {
  let value;
  try {
    value = JSON.parse(source);
  } catch {
    throw new SyntaxError('Expected valid JSON');
  }
  const scopes = [];
  for (const [token] of source.matchAll(/[{}]|"(?:[^"\\]|\\.)*"\s*:?/g)) {
    if (token === '{') scopes.push(new Set());
    else if (token === '}') scopes.pop();
    else if (token.endsWith(':')) {
      const name = JSON.parse(token.slice(0, -1));
      const keys = scopes.at(-1);
      if (keys.has(name)) throw new SyntaxError('Duplicate JSON field');
      keys.add(name);
    }
  }
  return value;
}
