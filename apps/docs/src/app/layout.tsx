import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '../components/shell';
import { version } from '../lib/registry';
import { productName, site, tagline } from '../lib/site';
import './globals.css';

export const metadata: Metadata = {
  // Absolute URLs in metadata use the site's address once NEXT_PUBLIC_SITE_URL is set; without it Next uses the request's.
  metadataBase: site ? new URL(site) : undefined,
  title: { default: `${productName}: ${tagline}`, template: `%s · ${productName}` },
  applicationName: productName,
  description: `${tagline}. Design system rules that agents can read and builds can enforce.`,
};

// Light is the default theme and dark is its peer; the shell switches data-theme and data-density on <html>.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" data-density="comfortable">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Shell version={version}>{children}</Shell>
      </body>
    </html>
  );
}
