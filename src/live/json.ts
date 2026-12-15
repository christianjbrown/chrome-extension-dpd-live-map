// Picks values out of an answer nobody promised the shape of. Anything missing
// or of the wrong type is undefined rather than an error.
export function valueAt(source: unknown, ...path: string[]): unknown {
  let value = source;
  for (const key of path) {
    if (typeof value !== "object" || value === null) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

export function textAt(source: unknown, ...path: string[]): string | undefined {
  const value = valueAt(source, ...path);
  return typeof value === "string" && value !== "" ? value : undefined;
}

export function numberAt(
  source: unknown,
  ...path: string[]
): number | undefined {
  const value = valueAt(source, ...path);
  return typeof value === "number" ? value : undefined;
}
