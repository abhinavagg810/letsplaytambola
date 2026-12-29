import Link from 'next/link';
import { PageShell } from '@/components/PageShell';
import { Pill } from '@/components/Pill';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import legal from '../website/legal.module.css';
import guide from '../website/guide/guide.module.css';
import { Breadcrumbs } from '../website/guide/Breadcrumbs';
import type { Crumb } from '../website/guide/Breadcrumbs';
import { CtaBand } from '../website/guide/GuideShell';
import { JsonLd } from '../website/guide/JsonLd';
import { ARTICLES_PER_PAGE, formatDate, tagLabel, usedTags } from './article';
import type { Article, Tag } from './article';
import styles from './articles.module.css';

export function ArticleCard({ a, headingLevel = 2 }: { a: Article; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className={styles.card}>
      <div className={styles.meta}>
        <time dateTime={a.date}>{formatDate(a.date)}</time>
        <span>{a.minutes} min read</span>
      </div>
      <H className={styles.cardTitle}>
        <Link href={`/articles/${a.slug}`} className={styles.cardLink}>
          {a.title}
        </Link>
      </H>
      <p className={styles.cardDesc}>{a.description}</p>
      <div className={styles.cardTags}>
        {a.tags.map((t) => (
          <span key={t} className={styles.tag}>{tagLabel(t)}</span>
        ))}
      </div>
    </article>
  );
}

export const pageHref = (n: number): string => (n <= 1 ? '/articles' : `/articles/page/${n}`);

/**
 * The list of articles: /articles (page 1), /articles/page/N, and /articles/tag/TAG (`tag` set, never paged).
 * `all` = every published article (for the tag chips); `items` = the ones on this page.
 */
export function ArticleList({ all, items, tag, page = 1, pages = 1 }: { all: Article[]; items: Article[]; tag?: Tag; page?: number; pages?: number }) {
  const tags = usedTags(all);
  const trail: Crumb[] = [{ href: '/articles', label: 'Articles' }];
  if (tag) trail.push({ href: `/articles/tag/${tag}`, label: tagLabel(tag) });
  else if (page > 1) trail.push({ href: pageHref(page), label: `Page ${page}` });
  const title = tag ? `Articles: ${tagLabel(tag)}` : 'Tambola articles and ideas';
  const url = tag ? `/articles/tag/${tag}` : pageHref(page);
  return (
    <PageShell gradient={false}>
      <div className={`${legal.head} ${guide.head}`}>
        <Breadcrumbs trail={trail} />
        <span className={guide.kicker}>{tag ? `ARTICLES · ${tagLabel(tag).toUpperCase()}` : 'ARTICLES · NEW IDEAS OFTEN'}</span>
        <h1 className={legal.h1}>{title}</h1>
        <div className={legal.intro}>
          <p>
            {tag
              ? `Everything we have written about ${tagLabel(tag).toLowerCase()} — practical ideas for your next Tambola game.`
              : 'Practical guides for hosts and players: festival game nights, kitty party ideas, rules explained simply, and ways to make Tambola easy for everyone from Nani to the grandchildren.'}
          </p>
        </div>
      </div>
      <div className={styles.wrap}>
        {tags.length ? (
          <nav aria-label="Topics" className={styles.chips}>
            <Link href="/articles" className={`${styles.chip} ${!tag ? styles.chipOn : ''}`} aria-current={!tag ? 'page' : undefined}>
              All <span className={styles.chipCount}>{all.length}</span>
            </Link>
            {tags.map(({ tag: t, count }) => (
              <Link key={t} href={`/articles/tag/${t}`} className={`${styles.chip} ${t === tag ? styles.chipOn : ''}`} aria-current={t === tag ? 'page' : undefined}>
                {tagLabel(t)} <span className={styles.chipCount}>{count}</span>
              </Link>
            ))}
          </nav>
        ) : null}
        {items.length ? (
          <div className={styles.list}>
            {items.map((a) => <ArticleCard key={a.slug} a={a} />)}
          </div>
        ) : (
          <p className={styles.empty}>No articles here yet. New ones are added often — have a look again soon.</p>
        )}
        {pages > 1 ? (
          <nav aria-label="Pages" className={styles.pager}>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Pill key={n} href={pageHref(n)} variant={n === page ? 'filled' : 'outline'} aria-current={n === page ? 'page' : undefined}>
                {n === 1 ? 'Page 1' : String(n)}
              </Pill>
            ))}
          </nav>
        ) : null}
        <p className={styles.feed}>
          Follow new articles with the <a href="/articles/rss.xml">RSS feed</a>.
        </p>
        <CtaBand title="Ideas are good. A game is better." body="Host a free game in a minute: share one link on WhatsApp and the caller does the rest." />
      </div>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${title} — ${SITE_NAME}`,
          url: `${SITE_URL}${url}`,
          inLanguage: 'en-IN',
          isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: items.map((a, i) => ({ '@type': 'ListItem', position: (page - 1) * ARTICLES_PER_PAGE + i + 1, url: `${SITE_URL}/articles/${a.slug}`, name: a.title })),
          },
        }}
      />
    </PageShell>
  );
}
