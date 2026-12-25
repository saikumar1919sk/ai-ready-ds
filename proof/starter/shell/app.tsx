// The shell: the page title, the theme and density switches, and the page's only <main>. The screen is src/screen.tsx.
import { useEffect, useState } from 'react';
import { Screen } from '../src/screen';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.density = density;
  }, [theme, density]);
  return (
    <>
      <header className="shell-header">
        <h1 className="shell-title">Admin console</h1>
        <button type="button" className="shell-switch" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          Theme: {theme}
        </button>
        <button type="button" className="shell-switch" onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}>
          Density: {density}
        </button>
      </header>
      <main className="shell-main">
        <Screen />
      </main>
    </>
  );
}
