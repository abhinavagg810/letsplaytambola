import { AUTHOR, lastModified, tagLabel } from '@/features/articles/article';
import { getArticles } from '@/features/articles/load';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-29" → "Tue, 29 Dec 2026 09:00:00 +0530" (RFC 822, as RSS wants). */
function rfc822(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAYS[dow]}, ${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y} 09:00:00 +0530`;
}

/** `/articles/rss.xml` — the newest 30 articles as RSS 2.0, prerendered at build time. */
export function GET(): Response {
  const items = getArticles().slice(0, 30);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(`${SITE_NAME} — Tambola articles`)}</title>
<link>${SITE_URL}/articles</link>
<atom:link href="${SITE_URL}/articles/rss.xml" rel="self" type="application/rss+xml"/>
<description>Practical Tambola (Housie) guides for Indian families and kitty groups.</description>
<language>en-IN</language>
${items.length ? `<lastBuildDate>${rfc822(lastModified(items[0]))}</lastBuildDate>\n` : ''}${items
    .map(
      (a) => `<item>
<title>${esc(a.title)}</title>
<link>${SITE_URL}/articles/${a.slug}</link>
<guid isPermaLink="true">${SITE_URL}/articles/${a.slug}</guid>
<pubDate>${rfc822(a.date)}</pubDate>
<description>${esc(a.description)}</description>
<author>${esc(`noreply@${new URL(SITE_URL).hostname} (${AUTHOR})`)}</author>
${a.tags.map((t) => `<category>${esc(tagLabel(t))}</category>`).join('\n')}
</item>`,
    )
    .join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
