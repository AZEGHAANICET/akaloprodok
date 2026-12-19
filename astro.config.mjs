// @ts-check
import { defineConfig } from 'astro/config';

// Deployed to GitHub Pages: https://azeghaanicet.github.io/akaloprodok/
export default defineConfig({
  site: 'https://azeghaanicet.github.io',
  base: '/akaloprodok',
  trailingSlash: 'ignore',
  build: { assets: 'assets' },
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
});
