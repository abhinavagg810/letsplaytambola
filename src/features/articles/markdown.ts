// A small Markdown reader for the articles. Output is a plain tree (no HTML strings): React renders every piece of text
// as text, so nothing in a file can ever become markup — "<script>" in an article is shown as the characters <script>.
//
// Supported (and nothing else):
//   ## h2, ### h3, #### h4        paragraphs (lines joined)        > blockquote        --- horizontal rule
//   - / * unordered list          1. ordered list                  | simple | tables |  (header row, then |---|---|)
//   inline: **bold**, *italic* or _italic_, `code`, [text](/internal or https://external), \* escapes
// Pure (no Node or DOM APIs).

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b'; c: Inline[] }
  | { t: 'i'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'a'; href: string; external: boolean; c: Inline[] };

export type Block =
  | { t: 'h'; level: 2 | 3 | 4; id: string; c: Inline[]; text: string }
  | { t: 'p'; c: Inline[] }
  | { t: 'ul'; items: Inline[][] }
  | { t: 'ol'; items: Inline[][]; start: number }
  | { t: 'quote'; c: Inline[][] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'hr' };

/** "Prize ideas (no money!)" → "prize-ideas-no-money". */
export const headingId = (s: string): string =>
  s.toLowerCase().replace(/[’'"]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

/** A link target we are willing to render as a link; anything else (javascript:, data:, relative paths…) stays text. */
export function safeHref(raw: string): { href: string; external: boolean } | null {
  const h = raw.trim();
  if (/^\/(?!\/)[A-Za-z0-9\-._~/%#?=&]*$/.test(h)) return { href: h, external: false };
  if (/^#[A-Za-z0-9\-_]+$/.test(h)) return { href: h, external: false };
  if (/^https?:\/\/[^\s<>"]+$/i.test(h)) {
    try {
      const u = new URL(h);
      if (u.protocol === 'https:' || u.protocol === 'http:') return { href: u.toString(), external: true };
    } catch {
      return null;
    }
  }
  if (/^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(h)) return { href: h, external: false };
  return null;
}

/** Inline Markdown → nodes. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push({ t: 'text', v: buf });
    buf = '';
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '\\' && i + 1 < src.length && /[\\`*_[\]()#+\-.!|>]/.test(src[i + 1])) {
      buf += src[i + 1];
      i += 2;
      continue;
    }
    if (c === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: 'code', v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (c === '*' && src[i + 1] === '*') {
      const end = src.indexOf('**', i + 2);
      if (end > i + 2) {
        flush();
        out.push({ t: 'b', c: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if ((c === '*' || c === '_') && src[i + 1] !== c && src[i + 1] !== ' ') {
      // _italic_ only at word edges, so snake_case words stay as they are.
      const okStart = c === '*' || i === 0 || /[\s(“"'‘]/.test(src[i - 1]);
      let end = src.indexOf(c, i + 1);
      while (end > 0 && c === '_' && end + 1 < src.length && /[A-Za-z0-9]/.test(src[end + 1])) end = src.indexOf(c, end + 1);
      if (okStart && end > i + 1 && src[end - 1] !== ' ') {
        flush();
        out.push({ t: 'i', c: parseInline(src.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    if (c === '[') {
      const close = findClose(src, i);
      if (close > 0 && src[close + 1] === '(') {
        const paren = src.indexOf(')', close + 2);
        if (paren > 0) {
          const link = safeHref(src.slice(close + 2, paren));
          flush();
          const label = parseInline(src.slice(i + 1, close));
          if (link) out.push({ t: 'a', href: link.href, external: link.external, c: label });
          else out.push(...label);
          i = paren + 1;
          continue;
        }
      }
    }
    buf += c;
    i++;
  }
  flush();
  return out;
}

function findClose(src: string, open: number): number {
  let depth = 0;
  for (let j = open; j < src.length; j++) {
    if (src[j] === '\\') {
      j++;
      continue;
    }
    if (src[j] === '[') depth++;
    else if (src[j] === ']' && --depth === 0) return j;
  }
  return -1;
}

const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isTableSep = (l: string) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(l);
const cells = (l: string) => l.trim().slice(1, -1).split(/(?<!\\)\|/).map((x) => parseInline(x.trim()));
const UL = /^\s*[-*]\s+(.*)$/;
const OL = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const H = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;

/** The plain text of some nodes (headings, word counts, JSON-LD). */
export function plainText(nodes: Inline[]): string {
  return nodes.map((n) => (n.t === 'text' || n.t === 'code' ? n.v : plainText(n.c))).join('');
}

/** Body Markdown → blocks. A level-1 heading or a level 5–6 one is kept as an h2 / h4 (the content test refuses both). */
export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  const ids = new Map<string, number>();
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    const h = H.exec(l);
    if (h) {
      const level = Math.min(4, Math.max(2, h[1].length)) as 2 | 3 | 4;
      const c = parseInline(h[2]);
      const text = plainText(c);
      let id = headingId(text);
      const n = ids.get(id) ?? 0;
      ids.set(id, n + 1);
      if (n) id = `${id}-${n + 1}`;
      blocks.push({ t: 'h', level, id, c, text });
      i++;
      continue;
    }
    if (HR.test(l)) {
      blocks.push({ t: 'hr' });
      i++;
      continue;
    }
    if (isTableRow(l) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = cells(l);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) rows.push(cells(lines[i++]));
      blocks.push({ t: 'table', head, rows });
      continue;
    }
    if (/^\s*>/.test(l)) {
      const paras: string[][] = [[]];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        const t = lines[i].replace(/^\s*>\s?/, '');
        if (!t.trim()) paras.push([]);
        else paras[paras.length - 1].push(t.trim());
        i++;
      }
      blocks.push({ t: 'quote', c: paras.filter((p) => p.length).map((p) => parseInline(p.join(' '))) });
      continue;
    }
    if (UL.test(l) || OL.test(l)) {
      const ordered = !UL.test(l);
      const re = ordered ? OL : UL;
      const start = ordered ? Number(OL.exec(l)![1]) : 1;
      const items: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        const m = re.exec(lines[i]);
        if (m) items.push((ordered ? m[2] : m[1]).trim());
        else if (/^\s+\S/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i].trim(); // a wrapped item
        else break;
        i++;
      }
      const parsed = items.map(parseInline);
      blocks.push(ordered ? { t: 'ol', items: parsed, start } : { t: 'ul', items: parsed });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !H.test(lines[i]) && !HR.test(lines[i]) && !UL.test(lines[i]) && !OL.test(lines[i]) && !/^\s*>/.test(lines[i]) && !(isTableRow(lines[i]) && isTableSep(lines[i + 1] ?? ''))) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ t: 'p', c: parseInline(para.join(' ')) });
  }
  return blocks;
}

/** Every link in the blocks (for the content test). */
export function linksOf(blocks: Block[]): { href: string; external: boolean }[] {
  const out: { href: string; external: boolean }[] = [];
  const walk = (ns: Inline[]) => {
    for (const n of ns) {
      if (n.t === 'a') out.push({ href: n.href, external: n.external });
      if (n.t === 'a' || n.t === 'b' || n.t === 'i') walk(n.c);
    }
  };
  for (const b of blocks) {
    if (b.t === 'h' || b.t === 'p') walk(b.c);
    else if (b.t === 'ul' || b.t === 'ol') b.items.forEach(walk);
    else if (b.t === 'quote') b.c.forEach(walk);
    else if (b.t === 'table') [b.head, ...b.rows].forEach((r) => r.forEach(walk));
  }
  return out;
}

/** Words in a Markdown text (markup characters and link targets ignored). */
export function countWords(md: string): number {
  const text = md.replace(/\]\([^)]*\)/g, ']').replace(/[#>*_`|[\]\\-]+/g, ' ');
  return (text.match(/[A-Za-z0-9\u00C0-\u024F\u0900-\u097F’']+/g) ?? []).length;
}

/** Minutes to read at about 200 words a minute (people reading carefully on a phone). At least 1. */
export const readingMinutes = (words: number): number => Math.max(1, Math.round(words / 200));
