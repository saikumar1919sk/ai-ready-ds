// Small readers for the Markdown files in docs/ and README.md. Each throws when what it looks for is missing, so a
// document whose structure changes breaks the build instead of putting a wrong number on the site.

/** The text under a heading, up to the next heading of the same or a higher level. `heading` is matched exactly. */
export function section(markdown: string, heading: string, file = 'markdown'): string {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => /^#{1,6} /.test(line) && line.replace(/^#+ /, '').trim() === heading);
  if (start < 0) throw new Error(`${file}: no heading "${heading}"`);
  const level = /^#+/.exec(lines[start] ?? '')?.[0].length ?? 1;
  let fenced = false;
  const body: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    const match = !fenced && /^(#+) /.exec(line);
    if (match && (match[1]?.length ?? 7) <= level) break;
    body.push(line);
  }
  return body.join('\n').trim();
}

export type Table = { headers: string[]; rows: Record<string, string>[] };

/** Every pipe table in the text, in order. Cells keep their Markdown marks. */
export function tables(markdown: string): Table[] {
  const found: Table[] = [];
  const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
  const lines = markdown.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i] ?? '') || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) continue;
    const headers = cells(lines[i] ?? '');
    const rows: Record<string, string>[] = [];
    let j = i + 2;
    for (; j < lines.length && /^\s*\|/.test(lines[j] ?? ''); j++) {
      const row = cells(lines[j] ?? '');
      rows.push(Object.fromEntries(headers.map((header, k) => [header, row[k] ?? ''])));
    }
    found.push({ headers, rows });
    i = j;
  }
  return found;
}

/** The first table in the text, or an error naming where it was expected. */
export function firstTable(markdown: string, where: string): Table {
  const table = tables(markdown)[0];
  if (!table) throw new Error(`${where}: no table`);
  return table;
}

/** Top-level "- " bullets, with their continuation lines joined. */
export function bullets(markdown: string): string[] {
  const items: string[] = [];
  for (const line of markdown.split('\n')) {
    if (/^- /.test(line)) items.push(line.slice(2).trim());
    else if (/^\s+\S/.test(line) && items.length && !/^\s+(- |\d+\. )/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
  }
  return items;
}

/** "1. " numbered items. */
export const numbered = (markdown: string) => markdown.split('\n').filter((line) => /^\d+\. /.test(line)).map((line) => line.replace(/^\d+\. /, '').trim());

/** Plain words: bold, italics and links removed; `code` kept as `code` for InlineCode. */
export const plain = (text: string) => text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();

/** The first sentence of a text: up to the first full stop followed by a space or the end. */
export const firstSentence = (text: string) => /^(.+?\.)(\s|$)/.exec(text.trim())?.[1] ?? text.trim();

/** The text before the first full stop of a cell such as "**Pass.** `pnpm check` exited 0", without marks: "Pass". */
export const lead = (cell: string) => plain(cell).split('.')[0]?.trim() ?? '';
