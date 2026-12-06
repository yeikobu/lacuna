import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// One build for both halves: the pages in src/client and src/landing, and the Worker in src/worker.
// The HTML pages: the public landing in Spanish (/) and English (/en/), the dashboard (/app/) and a 404
// page in each language, and the privacy policy and terms (task 5.2) and the help (task 6.6) in each language.
export default defineConfig({
  plugins: [react(), cloudflare()],
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: {
            landing: 'index.html',
            landingEn: 'en/index.html',
            app: 'app/index.html',
            notFound: '404.html',
            notFoundEn: 'en/404.html',
            privacy: 'privacidad.html',
            terms: 'terminos.html',
            privacyEn: 'en/privacy.html',
            termsEn: 'en/terms.html',
            help: 'ayuda.html',
            helpEn: 'en/help.html',
          },
        },
      },
    },
  },
});
