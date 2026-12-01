/** Reading and writing the filters kept in a page's address. */
export type Query = Record<string, string | string[] | undefined>;

export const one = (query: Query, key: string): string => {
  const value = query[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
};

/** The named entries of an address as plain values, for the filter controls. */
export const queryValues = (query: Query, keys: string[]): Record<string, string> =>
  Object.fromEntries(keys.map((key) => [key, one(query, key)] as const).filter(([, value]) => value));

/** A link to `path` with the current filters, changed or removed (empty) as given. */
export function withQuery(path: string, query: Query, changes: Record<string, string | number | null | undefined> = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const text = Array.isArray(value) ? value[0] : value;
    if (text) params.set(key, text);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined || value === "") params.delete(key);
    else params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
