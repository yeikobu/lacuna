import { readFileSync } from 'node:fs';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig, minifySync, type Plugin } from 'vite';

/** Puts src/client/recover.js in the head of every built page, ahead of the files it watches. */
function recover(): Plugin {
  return {
    name: 'lacuna-recover',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => {
        const { code } = minifySync('recover.js', readFileSync('src/client/recover.js', 'utf8'));
        return html.replace('<title>', () => `<script>${code.trim()}</script>\n    <title>`);
      },
    },
  };
}

// One build for both halves: the pages in src/client and src/landing, and the Worker in src/worker.
// The HTML pages: the public landing in Spanish (/) and English (/en/), the dashboard (/app/) and a 404
// page in each language, and the privacy policy and terms (task 5.2) and the help (task 6.6) in each language.
export default defineConfig({
  plugins: [react(), cloudflare(), recover()],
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
