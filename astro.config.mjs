import { defineConfig } from 'astro/config';

// Both values can be overridden per environment. For GitHub project pages:
//   SITE_URL=https://<user>.github.io BASE_PATH=/<repo> npm run build
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { assets: 'assets' },
});
