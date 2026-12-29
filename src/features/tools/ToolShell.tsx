import type { ReactNode } from 'react';
import { PageShell } from '@/components/PageShell';
import legal from '../website/legal.module.css';
import { Breadcrumbs } from '../website/guide/Breadcrumbs';
import guide from '../website/guide/guide.module.css';
import { JsonLd } from '../website/guide/JsonLd';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import styles from './tools.module.css';

/**
 * Frame of a free tool page: the guides' head (breadcrumbs, kicker, h1, intro), the tool, then server-rendered
 * explanations. Only the tool's own print area reaches paper. No ads on these pages.
 */
export function ToolShell({ path, label, kicker, title, intro, tool, children, appName, appDescription }: {
  path: string;
  label: string;
  kicker: string;
  title: string;
  intro: ReactNode;
  tool: ReactNode;
  children: ReactNode;
  appName: string;
  appDescription: string;
}) {
  return (
    <PageShell gradient={false}>
      <div className={`${legal.head} ${guide.head} ${styles.noPrint}`}>
        <Breadcrumbs trail={[{ href: path, label }]} />
        <span className={guide.kicker}>{kicker}</span>
        <h1 className={legal.h1}>{title}</h1>
        <div className={legal.intro}>{intro}</div>
      </div>
      <div className={styles.page}>
        {tool}
        <div className={`${styles.explainWrap} ${guide.wideBody}`} style={{ padding: 0 }}>{children}</div>
      </div>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: appName,
          description: appDescription,
          url: `${SITE_URL}${path}`,
          applicationCategory: 'GameApplication',
          operatingSystem: 'Any (works in a web browser)',
          browserRequirements: 'Requires JavaScript. Works in any modern browser.',
          isAccessibleForFree: true,
          inLanguage: 'en-IN',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
          publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
        }}
      />
    </PageShell>
  );
}
