import Link from 'next/link';
import { PageShell } from '@/components/PageShell';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import guide from '../website/guide/guide.module.css';
import { Breadcrumbs } from '../website/guide/Breadcrumbs';
import { CtaBand } from '../website/guide/GuideShell';
import { JsonLd } from '../website/guide/JsonLd';
import { AUTHOR, formatDate, lastModified, tagLabel } from './article';
import type { Article } from './article';
import { ArticleBody } from './ArticleBody';
import { ArticleCard } from './ArticleList';
import styles from './articles.module.css';

const TOOLS: [href: string, title: string, sub: string][] = [
  ['/host', 'Host a game online', 'One WhatsApp link, a voice caller, claims checked for you'],
  ['/tambola-ticket-generator', 'Printable tickets', 'Up to 120 valid tickets, ready to print'],
  ['/tambola-number-caller', 'Number caller', 'Call numbers on one screen, offline-friendly'],
];

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** /articles/[slug]: breadcrumbs, title, dates, reading time, tags, body, FAQ, sources, related articles. */
export function ArticleView({ a, related }: { a: Article; related: Article[] }) {
  const url = `${SITE_URL}/articles/${a.slug}`;
  const modified = lastModified(a);
  return (
    <PageShell gradient={false}>
      <header className={styles.head}>
        <Breadcrumbs trail={[{ href: '/articles', label: 'Articles' }, { href: `/articles/${a.slug}`, label: a.title }]} />
        <div className={styles.meta}>
          {a.tags.map((t) => (
            <Link key={t} href={`/articles/tag/${t}`} className={styles.metaLink}>
              {tagLabel(t)}
            </Link>
          ))}
        </div>
        <h1 className={styles.h1}>{a.title}</h1>
        <p className={styles.lede}>{a.description}</p>
        <p className={styles.byline}>
          By <Link href="/about">{AUTHOR}</Link> · <time dateTime={a.date}>{formatDate(a.date)}</time>
          {modified !== a.date ? <> · Updated <time dateTime={modified}>{formatDate(modified)}</time></> : null} · {a.minutes} min read
        </p>
      </header>

      <div className={styles.article}>
        <ArticleBody blocks={a.blocks} />

        {a.faq.length ? (
          <section className={styles.box} aria-labelledby="faq-h">
            <h2 id="faq-h" className={styles.boxTitle}>Questions people ask</h2>
            <div className={guide.faqList}>
              {a.faq.map((f, i) => (
                <details key={f.q} className={guide.faqItem} open={i === 0}>
                  <summary className={guide.faqQ}>{f.q}</summary>
                  <div className={guide.faqA}>{f.a}</div>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section className={styles.box} aria-labelledby="tools-h">
          <h2 id="tools-h" className={styles.boxTitle}>Play it with Letsplaytambola</h2>
          <div className={guide.linkList}>
            {TOOLS.map(([href, title, sub]) => (
              <Link key={href} href={href} className={guide.linkCard}>
                <span className={guide.linkTitle}>{title}</span>
                <span className={guide.linkSub}>{sub}</span>
              </Link>
            ))}
          </div>
        </section>

        {a.sources.length ? (
          <section className={styles.box} aria-labelledby="sources-h">
            <h2 id="sources-h" className={styles.boxTitle}>Sources</h2>
            <ol className={styles.sources}>
              {a.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> <span className={styles.sourceHost}>({hostOf(s.url)})</span>
                </li>
              ))}
            </ol>
            <p className={styles.note}>We check facts against these pages; the advice and the words are our own.</p>
          </section>
        ) : null}

        {related.length ? (
          <section className={styles.box} aria-labelledby="related-h">
            <h2 id="related-h" className={styles.boxTitle}>More to read</h2>
            <div className={styles.list}>
              {related.map((r) => <ArticleCard key={r.slug} a={r} headingLevel={3} />)}
            </div>
          </section>
        ) : null}

        <CtaBand title="Ready to play?" body="Host a free game, share one link on WhatsApp, and every number is called out on every phone. Nobody needs to sign up." />
      </div>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: a.title,
          description: a.description,
          datePublished: `${a.date}T09:00:00+05:30`,
          dateModified: `${modified}T09:00:00+05:30`,
          inLanguage: 'en-IN',
          wordCount: a.words,
          keywords: a.tags.map(tagLabel).join(', '),
          image: `${SITE_URL}/opengraph-image.png`,
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
          url,
          author: { '@type': 'Organization', name: AUTHOR, url: `${SITE_URL}/about` },
          publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.png`, width: 96, height: 96 } },
          ...(a.sources.length ? { citation: a.sources.map((s) => ({ '@type': 'CreativeWork', name: s.title, url: s.url })) } : {}),
        }}
      />
      {a.faq.length ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }}
        />
      ) : null}
    </PageShell>
  );
}
