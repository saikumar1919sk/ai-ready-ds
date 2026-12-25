// The site's public address, from NEXT_PUBLIC_SITE_URL, with no trailing slash. Empty when it is not set:
// then links are written relative to the site ("/r/button.json"), which works wherever the site is served.
export const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ?? '';

/** A path on this site: absolute once NEXT_PUBLIC_SITE_URL is set, relative before. */
export const siteHref = (path: string) => `${site}${path}`;
