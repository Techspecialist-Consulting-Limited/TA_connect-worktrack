/**
 * One colour for each programme, fixed by its place in the programme list so a filter never
 * repaints it. Checked for contrast and colour-vision separation; names are always shown too.
 */
const COLOURS = ["#625bcc", "#0f8f83", "#c07a0a", "#c2467e", "#2a7fd0", "#5a8f29"];
const OPERATIONS = "#7c8091";

export function programmeColours(programmes: { id: string; kind: "programme" | "operations" }[]): Record<string, string> {
  let next = 0;
  return Object.fromEntries(programmes.map((p) => [p.id, p.kind === "operations" ? OPERATIONS : COLOURS[next++ % COLOURS.length]]));
}
