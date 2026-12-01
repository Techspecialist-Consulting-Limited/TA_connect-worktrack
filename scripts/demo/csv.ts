/** A small reader for comma-separated files with quoted fields. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^﻿/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new Error("A quoted field is not closed.");
  if (field !== "" || row.length) rows.push([...row, field]);
  return rows;
}

/** Rows as records keyed by the header, which must hold exactly the expected columns. */
export function readTable<const Column extends string>(text: string, columns: readonly Column[], name: string): Record<Column, string>[] {
  const [header, ...rows] = parseCsv(text);
  if (!header || header.join(",") !== columns.join(",")) throw new Error(`${name}: the columns must be ${columns.join(", ")}.`);
  return rows.map((cells, index) => {
    if (cells.length !== columns.length) throw new Error(`${name} line ${index + 2}: expected ${columns.length} columns, found ${cells.length}.`);
    return Object.fromEntries(columns.map((column, i) => [column, cells[i].trim()])) as Record<Column, string>;
  });
}
