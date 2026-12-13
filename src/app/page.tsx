import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fluence Cloud Docs',
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: 'https://fluence.ai/docs/build/overview',
  },
};

export default function DocsRootPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-sm text-fd-muted-foreground">
      <meta httpEquiv="refresh" content="0;url=/docs/build/overview" />
      <p>
        Redirecting to{' '}
        <a href="/docs/build/overview" className="underline text-fd-foreground">
          Fluence Cloud overview
        </a>
        ...
      </p>
      <script
        dangerouslySetInnerHTML={{
          __html: 'window.location.replace("/docs/build/overview");',
        }}
      />
    </main>
  );
}
