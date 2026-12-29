// A small, strict reader for the front matter of content/articles/*.md — a YAML-like subset, nothing more:
//
//   ---
//   title: "Tambola for seniors: making the game easy"   ← scalar: bare, "double" (\" \\ escapes) or 'single' quoted
//   tags: [family, tips]                                 ← inline list of bare words
//   sources:                                             ← block list of scalars or of small maps
//     - title: "Some page"
//       url: https://example.org/page
//   ---
//
// Pure (no Node APIs). Throws FrontMatterError with a line number on anything it does not understand, so a broken file
// fails the content test instead of silently publishing half an article.

export class FrontMatterError extends Error {}

export type FmScalar = string;
export type FmMap = Record<string, FmScalar>;
export type FmValue = FmScalar | FmScalar[] | FmMap[];
export type FrontMatter = Record<string, FmValue>;

const KEY = /^([a-z][a-zA-Z0-9_]*):(?:\s+(.*))?$/;

function scalar(raw: string, line: number): string {
  const v = raw.trim();
  if (v.startsWith('"')) {
    if (!v.endsWith('"') || v.length < 2) throw new FrontMatterError(`line ${line}: unclosed "quote"`);
    const body = v.slice(1, -1);
    let out = '';
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '\\') {
        const n = body[++i];
        if (n === '"' || n === '\\') out += n;
        else throw new FrontMatterError(`line ${line}: unknown escape \\${n ?? ''}`);
      } else if (c === '"') throw new FrontMatterError(`line ${line}: a " inside a "quoted" value must be written \\"`);
      else out += c;
    }
    return out;
  }
  if (v.startsWith("'")) {
    if (!v.endsWith("'") || v.length < 2) throw new FrontMatterError(`line ${line}: unclosed 'quote'`);
    return v.slice(1, -1).replace(/''/g, "'");
  }
  if (/^[[{|>&*!%@`]/.test(v)) throw new FrontMatterError(`line ${line}: unsupported value "${v.slice(0, 20)}" (quote it)`);
  if (/\s#/.test(v)) throw new FrontMatterError(`line ${line}: comments after a value are not supported (quote the value)`);
  return v;
}

function inlineList(raw: string, line: number): string[] {
  const v = raw.trim();
  if (!v.endsWith(']')) throw new FrontMatterError(`line ${line}: unclosed [list]`);
  const inner = v.slice(1, -1).trim();
  if (!inner) return [];
  return inner.split(',').map((x) => {
    const s = scalar(x, line);
    if (!s) throw new FrontMatterError(`line ${line}: empty item in [list]`);
    return s;
  });
}

/** Split a file into its front matter text and body. The file must start with a `---` line. */
export function splitFrontMatter(file: string): { fm: string; body: string; bodyLine: number } {
  const text = file.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.startsWith('---\n')) throw new FrontMatterError('the file must start with a --- line');
  const end = text.indexOf('\n---\n', 3);
  const endAtEof = text.endsWith('\n---') ? text.length - 4 : -1;
  const stop = end >= 0 ? end : endAtEof;
  if (stop < 0) throw new FrontMatterError('no closing --- line after the front matter');
  const fm = text.slice(4, stop);
  const body = text.slice(stop + 5);
  return { fm, body, bodyLine: fm.split('\n').length + 3 };
}

export function parseFrontMatter(fm: string): FrontMatter {
  const out: FrontMatter = {};
  const lines = fm.split('\n');
  let i = 0;
  while (i < lines.length) {
    const ln = i + 2; // line 1 is the opening ---
    const raw = lines[i];
    if (!raw.trim() || raw.trimStart().startsWith('#')) {
      i++;
      continue;
    }
    if (/^\s/.test(raw)) throw new FrontMatterError(`line ${ln}: unexpected indentation`);
    const m = KEY.exec(raw.trimEnd());
    if (!m) throw new FrontMatterError(`line ${ln}: expected "key: value"`);
    const [, key, rest] = m;
    if (Object.prototype.hasOwnProperty.call(out, key)) throw new FrontMatterError(`line ${ln}: "${key}" appears twice`);
    i++;
    if (rest !== undefined && rest.trim() !== '') {
      out[key] = rest.trim().startsWith('[') ? inlineList(rest, ln) : scalar(rest, ln);
      continue;
    }
    // A block list: "  - value" or "  - k: v" followed by "    k: v" lines.
    const items: (string | FmMap)[] = [];
    while (i < lines.length && (/^\s+-\s/.test(lines[i]) || /^\s+-$/.test(lines[i]) || (!lines[i].trim() && i + 1 < lines.length && /^\s/.test(lines[i + 1])))) {
      const l = lines[i];
      const iln = i + 2;
      if (!l.trim()) {
        i++;
        continue;
      }
      const after = l.replace(/^\s+-\s?/, '');
      const km = KEY.exec(after.trimEnd());
      if (km && !after.startsWith('"') && !after.startsWith("'")) {
        const map: FmMap = {};
        map[km[1]] = scalar(km[2] ?? '', iln);
        const indent = l.indexOf('-') + 2;
        i++;
        while (i < lines.length && lines[i].trim() && !/^\s*-\s/.test(lines[i]) && /^\s/.test(lines[i])) {
          const cl = lines[i];
          const lead = cl.length - cl.trimStart().length;
          if (lead !== indent) throw new FrontMatterError(`line ${i + 2}: indent the keys of a list item to line up (${indent} spaces)`);
          const cm = KEY.exec(cl.trim());
          if (!cm) throw new FrontMatterError(`line ${i + 2}: expected "key: value"`);
          if (Object.prototype.hasOwnProperty.call(map, cm[1])) throw new FrontMatterError(`line ${i + 2}: "${cm[1]}" appears twice`);
          map[cm[1]] = scalar(cm[2] ?? '', i + 2);
          i++;
        }
        items.push(map);
      } else {
        items.push(scalar(after, iln));
        i++;
      }
    }
    if (!items.length) throw new FrontMatterError(`line ${ln}: "${key}" has no value`);
    const maps = items.filter((x) => typeof x !== 'string');
    if (maps.length && maps.length !== items.length) throw new FrontMatterError(`line ${ln}: "${key}" mixes plain items and key: value items`);
    out[key] = maps.length ? (maps as FmMap[]) : (items as string[]);
  }
  return out;
}
