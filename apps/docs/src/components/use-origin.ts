'use client';

// The site's address for text a person copies (an install command, a prompt). With NEXT_PUBLIC_SITE_URL set it is that
// address. Without it the page is first rendered with relative paths, then uses the address it was opened at.
import { useEffect, useState } from 'react';

export function useOrigin(site: string) {
  const [origin, setOrigin] = useState(site);
  useEffect(() => {
    if (!site) setOrigin(window.location.origin);
  }, [site]);
  return origin;
}
