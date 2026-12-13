import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-fd-muted-foreground">
        The requested documentation page does not exist.
      </p>
      <Link
        href="/build/overview"
        className="rounded-md border border-fd-border bg-fd-secondary px-4 py-2 text-sm font-medium hover:bg-fd-accent transition-colors"
      >
        Go to Fluence Cloud overview
      </Link>
    </main>
  );
}
