import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://diaszano.github.io',
  base: '/cltplus',
  // No Markdown code blocks; Shiki's inline styles would conflict with the CSP
  markdown: { syntaxHighlight: false },
  security: {
    // Emitted as a <meta> tag with hashes of every script and style, so it also works on
    // GitHub Pages, which cannot set response headers
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
});
