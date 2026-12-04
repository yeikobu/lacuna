import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// One build for both halves: the pages in src/client and src/landing, and the Worker in src/worker.
// Three HTML pages: the public landing (/), the dashboard (/app/) and the 404 page.
export default defineConfig({
  plugins: [react(), cloudflare()],
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: { landing: 'index.html', app: 'app/index.html', notFound: '404.html' },
        },
      },
    },
  },
});
