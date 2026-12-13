export function FluenceFooter() {
  return (
    <footer className="order-last mt-6 border-t border-fd-border pt-5 pb-6 text-xs text-fd-muted-foreground not-prose flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span>© {new Date().getFullYear()} Cloudless Labs</span>
      <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <a
          href="https://x.com/fluence_project"
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-fd-foreground transition-colors"
        >
          X
        </a>
        <a
          href="https://t.me/fluence_official"
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-fd-foreground transition-colors"
        >
          Telegram
        </a>
        <a
          href="https://github.com/fluencelabs"
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-fd-foreground transition-colors"
        >
          GitHub
        </a>
        <a href="/docs/llms.txt" className="hover:text-fd-foreground transition-colors">
          llms.txt
        </a>
        <a
          href="https://console.fluence.ai/files/FLUENCE_PRIVACY_POLICY.pdf"
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-fd-foreground transition-colors"
        >
          Privacy
        </a>
        <a
          href="https://console.fluence.ai/files/FLUENCE_TERMS_OF_SERVICE.pdf"
          target="_blank"
          rel="noreferrer noopener"
          className="hover:text-fd-foreground transition-colors"
        >
          Terms
        </a>
      </nav>
    </footer>
  );
}
