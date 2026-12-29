import { describe, expect, it } from 'vitest';
import { istDate, parseArticle, published, related, usedTags } from '../article';
import type { Article } from '../article';
import { parseFrontMatter, splitFrontMatter } from '../frontmatter';
import { countWords, headingId, linksOf, parseInline, parseMarkdown, safeHref } from '../markdown';
import { validateArticle } from '../validate';

describe('front matter', () => {
  it('reads scalars, inline lists and lists of maps', () => {
    const fm = parseFrontMatter([
      'title: "Tambola for seniors: \\"easy\\" rules"',
      "description: 'It''s simple'",
      'date: 2026-12-29',
      'tags: [family, tips]',
      'sources:',
      '  - title: "A page"',
      '    url: https://example.org/a',
      '  - title: Another',
      '    url: https://example.org/b',
      'faq:',
      '  - q: "Why?"',
      '    a: "Because."',
    ].join('\n'));
    expect(fm.title).toBe('Tambola for seniors: "easy" rules');
    expect(fm.description).toBe("It's simple");
    expect(fm.tags).toEqual(['family', 'tips']);
    expect(fm.sources).toEqual([{ title: 'A page', url: 'https://example.org/a' }, { title: 'Another', url: 'https://example.org/b' }]);
    expect(fm.faq).toEqual([{ q: 'Why?', a: 'Because.' }]);
  });

  it('refuses what it does not understand', () => {
    expect(() => parseFrontMatter('title: "open')).toThrow(/unclosed/);
    expect(() => parseFrontMatter('title: a\ntitle: b')).toThrow(/twice/);
    expect(() => parseFrontMatter('  title: a')).toThrow(/indentation/);
    expect(() => parseFrontMatter('title: {a: 1}')).toThrow(/unsupported/);
    expect(() => parseFrontMatter('just text')).toThrow(/key: value/);
    expect(() => splitFrontMatter('no front matter')).toThrow(/---/);
    expect(() => splitFrontMatter('---\ntitle: x\n')).toThrow(/closing/);
  });
});

describe('markdown', () => {
  it('never lets HTML through: it stays text', () => {
    const blocks = parseMarkdown('Hello <script>alert(1)</script> and <b>bold</b>');
    expect(blocks).toEqual([{ t: 'p', c: [{ t: 'text', v: 'Hello <script>alert(1)</script> and <b>bold</b>' }] }]);
  });

  it('only safe links become links', () => {
    expect(safeHref('/host')).toEqual({ href: '/host', external: false });
    expect(safeHref('https://example.org/x')).toEqual({ href: 'https://example.org/x', external: true });
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,hi')).toBeNull();
    expect(safeHref('//evil.example')).toBeNull();
    expect(parseInline('[click](javascript:alert(1))')).toEqual([{ t: 'text', v: 'click' }, { t: 'text', v: ')' }]);
    expect(parseInline('see [the guide](/how-to-play) now')).toEqual([
      { t: 'text', v: 'see ' }, { t: 'a', href: '/how-to-play', external: false, c: [{ t: 'text', v: 'the guide' }] }, { t: 'text', v: ' now' },
    ]);
  });

  it('bold, italic, code, escapes', () => {
    expect(parseInline('**Full House** and *Early Five* or _Laddoo_ `x` \\*not\\*')).toEqual([
      { t: 'b', c: [{ t: 'text', v: 'Full House' }] }, { t: 'text', v: ' and ' }, { t: 'i', c: [{ t: 'text', v: 'Early Five' }] },
      { t: 'text', v: ' or ' }, { t: 'i', c: [{ t: 'text', v: 'Laddoo' }] }, { t: 'text', v: ' ' }, { t: 'code', v: 'x' }, { t: 'text', v: ' *not*' },
    ]);
    expect(parseInline('snake_case_word')).toEqual([{ t: 'text', v: 'snake_case_word' }]);
    expect(parseInline('2 * 3 = 6')).toEqual([{ t: 'text', v: '2 * 3 = 6' }]);
  });

  it('blocks: headings, lists, quote, table, rule', () => {
    const b = parseMarkdown([
      '## Prize ideas (no money!)', '', 'One', 'two.', '', '- a', '- b', '  wrapped', '', '1. x', '2. y', '', '> said', '', '| A | B |', '|---|---|', '| 1 | 2 |', '', '---', '### Sub',
    ].join('\n'));
    expect(b.map((x) => x.t)).toEqual(['h', 'p', 'ul', 'ol', 'quote', 'table', 'hr', 'h']);
    expect(b[0]).toMatchObject({ level: 2, id: 'prize-ideas-no-money' });
    expect(b[1]).toEqual({ t: 'p', c: [{ t: 'text', v: 'One two.' }] });
    expect(b[2]).toEqual({ t: 'ul', items: [[{ t: 'text', v: 'a' }], [{ t: 'text', v: 'b wrapped' }]] });
    expect(b[5]).toMatchObject({ t: 'table', head: [[{ t: 'text', v: 'A' }], [{ t: 'text', v: 'B' }]], rows: [[[{ t: 'text', v: '1' }], [{ t: 'text', v: '2' }]]] });
    expect(headingId('Tambola vs Housie & Bingo')).toBe('tambola-vs-housie-and-bingo');
    expect(linksOf(parseMarkdown('- [a](/host)\n\n| [b](https://x.org) |\n|---|'))).toHaveLength(2);
    expect(countWords('## Two words\n\nAnd [three more](/host) here.')).toBe(6);
  });
});

const make = (over: Partial<Article> & { body?: string } = {}): Article => {
  const body = over.body ?? ['## One', 'x '.repeat(300), '## Two', 'y '.repeat(300), '## Three', 'z '.repeat(200), 'See [how to play](/how-to-play) and [host](/host).'].join('\n\n');
  const fm = [
    '---', `title: "${over.title ?? 'A test article'}"`, `description: "${over.description ?? 'd'.repeat(130)}"`, `date: ${over.date ?? '2026-12-29'}`,
    `slug: ${over.slug ?? 'a-test-article'}`, `tags: [${(over.tags ?? ['tips']).join(', ')}]`, 'author: Letsplaytambola team', '---', '',
  ].join('\n');
  return parseArticle(over.file ?? `${over.date ?? '2026-12-29'}-${over.slug ?? 'a-test-article'}.md`, fm + body);
};

describe('validation', () => {
  it('a good article passes', () => {
    const a = make();
    expect(validateArticle(a, [a], '2026-12-29')).toEqual([]);
  });

  it('catches the common mistakes', () => {
    const a = make({ date: '2026-12-30', slug: 'x', file: '2026-12-29-y.md', body: '# H1\n\n<b>hi</b> lorem TODO 40% of people [bad](/nope) [ext](http://x.org)' });
    const p = validateArticle(a, [a], '2026-12-29').join('\n');
    for (const s of ['after today', 'does not match the file name', 'words', 'H2', 'H1', 'raw HTML', 'lorem', 'TODO', 'lists no sources', 'does not exist', 'https']) expect(p).toContain(s);
  });

  it('future files are not published; related and tags', () => {
    const a = make({ slug: 'a', tags: ['tips', 'family'] });
    const b = make({ slug: 'b', date: '2026-12-28', tags: ['family'] });
    const c = make({ slug: 'c', date: '2027-01-05', tags: ['family'] });
    expect(published([a, b, c], '2026-12-29').map((x) => x.slug)).toEqual(['a', 'b']);
    expect(related([a, b], a).map((x) => x.slug)).toEqual(['b']);
    expect(usedTags([a, b])).toEqual([{ tag: 'family', count: 2 }, { tag: 'tips', count: 1 }]);
    expect(() => make({ tags: ['money' as never] })).toThrow(/unknown tag/);
  });

  it('India date', () => {
    expect(istDate(Date.UTC(2026, 11, 28, 18, 29))).toBe('2026-12-28');
    expect(istDate(Date.UTC(2026, 11, 28, 18, 31))).toBe('2026-12-29');
  });
});
