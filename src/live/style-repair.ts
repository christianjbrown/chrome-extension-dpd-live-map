// Repairs a map style before it is drawn. Some compare a road's details with a
// number even on roads that have none, which hides the road sign as it should
// but also logs a warning for every batch of map. Asking whether the detail is
// there first gives the same map without the warnings.
const COMPARISONS = new Set<unknown>(["<", "<=", ">", ">="]);
const GET = "get";

function propertyCompared(expression: unknown[]): string | undefined {
  const [operator, compared] = expression;
  if (!COMPARISONS.has(operator) || !Array.isArray(compared)) return undefined;
  const [get, property] = compared as unknown[];
  return get === GET && typeof property === "string" ? property : undefined;
}

function guarded(expression: unknown): unknown {
  if (!Array.isArray(expression)) return expression;
  const property = propertyCompared(expression);
  return property === undefined
    ? expression.map(guarded)
    : ["all", ["has", property], expression];
}

export function repairedStyle<Style extends { layers: object[] }>(
  style: Style,
): Style {
  return {
    ...style,
    layers: style.layers.map((layer) =>
      "filter" in layer ? { ...layer, filter: guarded(layer.filter) } : layer,
    ),
  };
}
