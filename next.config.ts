import type { NextConfig } from "next";

/** Sent with every response: no framing by other sites (clickjacking), no content-type guessing, short referrers. */
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // A game link (/g/CODE) is an invitation: never pass the full address on to another site.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/** Today's date in India (UTC+5:30) when the build starts: an article dated later is not published by this build. */
const BUILD_DATE_IST = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

const nextConfig: NextConfig = {
  /* config options here */
  env: { LPT_BUILD_DATE: process.env.LPT_BUILD_DATE || BUILD_DATE_IST },
  // The articles are read from content/articles at build time; ship them with the article routes too, in case a page is
  // ever rendered on request (an unknown slug → 404).
  outputFileTracingIncludes: { '/articles/**': ['./content/articles/**/*.md'], '/sitemap.xml': ['./content/articles/**/*.md'] },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Game pages and the API are private to the people in a game: keep them out of search results.
      { source: "/g/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
