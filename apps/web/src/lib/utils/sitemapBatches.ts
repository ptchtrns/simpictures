// Most URLs a sitemap may have
export const SITEMAP_SIZE = 50000;

/* IDs of the sitemaps needed for a number of URLs. */
export const sitemapIds = (urlCount: number) =>
  Array.from({ length: Math.ceil(urlCount / SITEMAP_SIZE) }, (_, id) => ({
    id,
  }));
