import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Block, Inline } from './markdown';
import styles from './articles.module.css';

/** Inline nodes → React. Every string is a React text child, so it is always escaped. */
function inline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return n.v;
      case 'b':
        return <strong key={i}>{inline(n.c)}</strong>;
      case 'i':
        return <em key={i}>{inline(n.c)}</em>;
      case 'code':
        return <code key={i} className={styles.code}>{n.v}</code>;
      case 'a':
        if (n.external) {
          return (
            <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
              {inline(n.c)}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          );
        }
        return n.href.startsWith('/') ? <Link key={i} href={n.href}>{inline(n.c)}</Link> : <a key={i} href={n.href}>{inline(n.c)}</a>;
    }
  });
}

/** An article body (blocks from markdown.ts). The page's h1 is the title, so the body starts at h2. */
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className={styles.prose}>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h': {
            const H = `h${b.level}` as 'h2' | 'h3' | 'h4';
            return <H key={i} id={b.id} className={styles[`h${b.level}`]}>{inline(b.c)}</H>;
          }
          case 'p':
            return <p key={i}>{inline(b.c)}</p>;
          case 'ul':
            return (
              <ul key={i} className={styles.ul}>
                {b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className={styles.ol} start={b.start === 1 ? undefined : b.start}>
                {b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}
              </ol>
            );
          case 'quote':
            return (
              <blockquote key={i} className={styles.quote}>
                {b.c.map((p, j) => <p key={j}>{inline(p)}</p>)}
              </blockquote>
            );
          case 'table':
            return (
              <div key={i} className={styles.tableWrap} role="region" aria-label="Table" tabIndex={0}>
                <table className={styles.table}>
                  <thead>
                    <tr>{b.head.map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'hr':
            return <hr key={i} className={styles.hr} />;
        }
      })}
    </div>
  );
}
