// The rules every article file must pass (run by src/features/articles/__tests__/content.test.ts, which the daily
// publishing job relies on — see docs/ARTICLES.md). Pure: give it the parsed articles and "today".
import { RULES } from '@/core';
import { slugify } from '@/features/website/guide/slug';
import { AUTHOR, FILE_NAME, MAX_WORDS, MIN_WORDS, RESERVED_SLUGS, SLUG, isIsoDate, usedTags } from './article';
import type { Article } from './article';
import { linksOf } from './markdown';

/** Site pages an article may link to. Keep in step with src/app (the content test also checks each exists). */
export const SITE_ROUTES = [
  '/', '/host', '/join', '/how-to-play', '/ways-to-win', '/tambola-number-calls', '/tambola-ticket-generator', '/tambola-number-caller',
  '/about', '/contact', '/privacy', '/terms', '/articles', '/articles/rss.xml',
] as const;

/** Home page sections that can be linked with a #hash. */
const HOME_ANCHORS = ['how', 'features', 'faq', 'app'];

const BANNED: [RegExp, string][] = [
  [/\blorem\b/i, 'placeholder text "lorem"'],
  [/\bTODO\b|\bTBD\b|\bFIXME\b/, 'a TODO/TBD/FIXME note'],
  [/\[insert/i, 'an "[insert …]" placeholder'],
  [/in today['’]s fast[- ]paced world/i, 'AI boilerplate ("In today’s fast-paced world")'],
  [/\bas an ai\b|\blanguage model\b/i, 'AI self-reference'],
  [/\b(?:delve|delving)\b/i, 'the word "delve" (write plainly)'],
  [/\bunlock the (?:secrets|power)\b|\bgame[- ]changer\b|\bultimate guide\b/i, 'hype phrases'],
  [/\b(?:bet|betting|gamble|gambling|casino|jackpot|wager)\b/i, 'gambling words (the site is for fun, not money games)'],
];

/** Raw HTML of any kind: tags, comments, entities. */
const RAW_HTML = /<\/?[a-zA-Z!][^>]*>|<!--|&[a-zA-Z]+;|&#\d+;/;

/** Body or FAQ text that makes a factual / statistical claim — the article must then list its sources. */
const CLAIMS = /\d\s?%|\bper ?cent\b|\baccording to\b|\bstud(?:y|ies)\b|\bsurvey(?:s|ed)?\b|\bresearch(?:ers)? (?:shows?|found|suggests?)\b/i;

/** Problems with one article (an empty list = fine). `all` = every article file, for duplicate and link checks. */
export function validateArticle(a: Article, all: readonly Article[], today: string): string[] {
  const p: string[] = [];
  const m = FILE_NAME.exec(a.file);
  if (!m) p.push('file name must be YYYY-MM-DD-slug.md');

  // front matter
  if (!a.title) p.push('title is missing');
  else if (a.title.length > 70) p.push(`title is ${a.title.length} characters (at most 70)`);
  if (!a.description) p.push('description is missing');
  else if (a.description.length < 120 || a.description.length > 160) p.push(`description is ${a.description.length} characters (120–160)`);
  if (!isIsoDate(a.date)) p.push(`date "${a.date}" is not a real YYYY-MM-DD date`);
  else if (a.date > today) p.push(`date ${a.date} is after today (${today}, India time)`);
  if (m && a.date !== m[1]) p.push(`date ${a.date} does not match the file name (${m[1]})`);
  if (a.updated !== null) {
    if (!isIsoDate(a.updated)) p.push(`updated "${a.updated}" is not a real date`);
    else if (a.updated < a.date) p.push('updated is before date');
    else if (a.updated > today) p.push('updated is after today');
  }
  if (!SLUG.test(a.slug)) p.push(`slug "${a.slug}" must be kebab-case (a-z, 0-9, hyphens)`);
  if (m && a.slug !== m[2]) p.push(`slug "${a.slug}" does not match the file name ("${m[2]}")`);
  if (RESERVED_SLUGS.includes(a.slug)) p.push(`slug "${a.slug}" is reserved`);
  if (a.slug.length > 80) p.push('slug is longer than 80 characters');
  if (all.filter((x) => x.slug === a.slug).length > 1) p.push(`slug "${a.slug}" is used by another file`);
  if (all.filter((x) => x.title.trim().toLowerCase() === a.title.trim().toLowerCase()).length > 1) p.push('another article has the same title');
  if (!a.tags.length) p.push('at least one tag is needed');
  if (a.tags.length > 4) p.push('at most 4 tags');
  if (new Set(a.tags).size !== a.tags.length) p.push('a tag is listed twice');
  if (a.author !== AUTHOR) p.push(`author must be "${AUTHOR}"`);
  for (const s of a.sources) {
    if (!s.title.trim()) p.push('a source has no title');
    if (!/^https:\/\/[^\s]+\.[^\s]+$/.test(s.url)) p.push(`source URL must be https: ${s.url || '(empty)'}`);
  }
  if (a.sources.length > 6) p.push('at most 6 sources');
  if (new Set(a.sources.map((s) => s.url)).size !== a.sources.length) p.push('a source is listed twice');
  if (a.faq.length && (a.faq.length < 2 || a.faq.length > 6)) p.push('faq: 2–6 questions (or none)');
  for (const f of a.faq) {
    if (!f.q.trim() || !f.a.trim()) p.push('an FAQ item needs both q and a');
    if (f.q.length > 120) p.push(`FAQ question too long: ${f.q.slice(0, 40)}…`);
    if (f.a.length > 600) p.push(`FAQ answer too long: ${f.q.slice(0, 40)}…`);
  }

  // body
  if (a.words < MIN_WORDS || a.words > MAX_WORDS) p.push(`body is ${a.words} words (${MIN_WORDS}–${MAX_WORDS})`);
  const h2 = a.blocks.filter((b) => b.t === 'h' && b.level === 2).length;
  if (h2 < 3) p.push(`only ${h2} H2 sections (at least 3)`);
  if (/^#\s/m.test(a.body)) p.push('the body must not have an H1 (# …): the title is the H1');
  if (/^#{5,}\s/m.test(a.body)) p.push('headings go from ## to #### only');
  // Headings in order: no h4 straight after an h2.
  let prev = 2;
  for (const b of a.blocks) if (b.t === 'h') {
    if (b.level > prev + 1) p.push(`heading "${b.text}" skips a level`);
    prev = b.level;
  }
  const text = [a.title, a.description, a.body, ...a.faq.flatMap((f) => [f.q, f.a]), ...a.sources.map((s) => s.title)].join('\n');
  if (RAW_HTML.test(text)) p.push('raw HTML is not allowed (write Markdown only)');
  for (const [re, what] of BANNED) if (re.test(text)) p.push(`contains ${what}`);
  if (CLAIMS.test([a.body, ...a.faq.map((f) => f.a)].join('\n')) && !a.sources.length) {
    p.push('makes a factual claim (a % figure, "according to", "study" or "survey") but lists no sources');
  }
  if (/\]\([^)]*\)/.test(a.body.replace(/\[[^\]]*\]\((?:\/|#|https?:\/\/|mailto:)[^)]*\)/g, ''))) p.push('a link has an unsupported target');

  // links
  const ids = new Set(a.blocks.flatMap((b) => (b.t === 'h' ? [b.id] : [])));
  const slugs = new Set(all.filter((x) => isIsoDate(x.date) && x.date <= today).map((x) => x.slug));
  const tags = new Set(usedTags(all.filter((x) => slugs.has(x.slug))).map((t) => t.tag));
  const ways = new Set(RULES.map((r) => slugify(r.name)));
  let internal = 0;
  for (const l of linksOf(a.blocks)) {
    if (l.external) {
      if (!l.href.startsWith('https://')) p.push(`external link must be https: ${l.href}`);
      continue;
    }
    if (l.href.startsWith('mailto:')) continue;
    if (l.href.startsWith('#')) {
      if (!ids.has(l.href.slice(1))) p.push(`link to a missing heading: ${l.href}`);
      continue;
    }
    internal++;
    const [pathPart, hash] = l.href.split('#');
    const pathOnly = pathPart.split('?')[0];
    if (l.href.includes('?')) p.push(`internal links must not have a ?query: ${l.href}`);
    const ok =
      (SITE_ROUTES as readonly string[]).includes(pathOnly) ||
      (/^\/articles\/tag\/[a-z-]+$/.test(pathOnly) && tags.has(pathOnly.slice('/articles/tag/'.length) as never)) ||
      (/^\/articles\/[a-z0-9-]+$/.test(pathOnly) && slugs.has(pathOnly.slice('/articles/'.length)) && pathOnly.slice('/articles/'.length) !== a.slug);
    if (!ok) p.push(`internal link to a page that does not exist (or is not published yet): ${l.href}`);
    if (hash !== undefined) {
      if (pathOnly === '/ways-to-win' && !ways.has(hash)) p.push(`no pattern "#${hash}" on /ways-to-win`);
      else if (pathOnly === '/' && !HOME_ANCHORS.includes(hash)) p.push(`no section "#${hash}" on the home page`);
      else if (pathOnly === '/tambola-number-calls' && !/^n([1-9]|[1-8]\d|90)$/.test(hash) && !['tradition', 'how-said', 'indian-calls', 'all-calls', 'tips'].includes(hash)) p.push(`no anchor "#${hash}" on /tambola-number-calls`);
    }
  }
  if (internal < 2) p.push(`only ${internal} internal links (at least 2: the tools, guides or other articles)`);
  return p;
}
