import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col gap-sm">
      <h1 className="text-heading-page font-semibold text-text-primary">Page not found</h1>
      <p className="max-w-prose text-text-secondary">
        Nothing is published at this address. Use the navigation above, or go back to{' '}
        <Link href="/" className="font-medium text-text-accent underline">
          Home
        </Link>
        .
      </p>
    </div>
  );
}
