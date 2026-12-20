// Small drawings of a token. A colour is drawn from the token's own CSS variable, so no value is typed here.

export function Swatch({ variable }: { variable: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-icon shrink-0 rounded-mark border border-border-subtle bg-surface-raised">
      <rect width="16" height="16" fill={`var(${variable})`} />
    </svg>
  );
}

/** A swatch for a colour, a corner for a radius, a bar for a length, letters for a font. Nothing for a number. */
export function TokenPreview({ token }: { token: { name: string; type: string; cssVariable: string; modes: { value: string }[] } }) {
  const value = token.modes[0]?.value ?? '';
  if (token.type === 'color') return <Swatch variable={token.cssVariable} />;
  if (token.type === 'fontFamily') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 16" className="h-icon w-xl shrink-0 fill-current text-text-secondary">
        <text x="0" y="13" fontSize="13" fontFamily={value}>
          Aa
        </text>
      </svg>
    );
  }
  if (token.type !== 'dimension') return null;
  const px = Number.parseFloat(value);
  if (token.name.startsWith('radius.')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-icon shrink-0 fill-none stroke-current text-text-secondary">
        <rect x="1" y="1" width="14" height="14" rx={Math.min(px, 7)} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 16" className="h-icon w-xl shrink-0 fill-current text-text-secondary">
      <rect y="6" width={Math.max(1, Math.min(px, 24))} height="4" rx="1" />
    </svg>
  );
}
