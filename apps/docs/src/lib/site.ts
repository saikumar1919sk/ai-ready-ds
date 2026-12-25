import root from '../../../../package.json';

/** The product's name and tagline, as shown in the header, the page titles and the files agents read. */
export const productName = 'Groundwork';
export const tagline = 'An AI-ready design system';

/** The address the site is published at, from "homepage" in the root package.json. It does not depend on the build:
 * use it to check or write a link to the live site. Links the site makes to itself use `site`, below. */
export const homepage = root.homepage.replace(/\/+$/, '');

// The site's public address, from NEXT_PUBLIC_SITE_URL, with no trailing slash. Empty when it is not set:
// then links are written relative to the site ("/r/button.json"), which works wherever the site is served.
export const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ?? '';

/** A path on this site: absolute once NEXT_PUBLIC_SITE_URL is set, relative before. */
export const siteHref = (path: string) => `${site}${path}`;
