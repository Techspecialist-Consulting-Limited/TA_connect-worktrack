/** A link to analytics that keeps the current filters, changing only those given. */
export type LinkTo = (changes: Record<string, string | number | null>) => string;
