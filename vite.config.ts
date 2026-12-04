import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// One build for both halves: the React app in src/client and the Worker in src/worker.
export default defineConfig({
  plugins: [react(), cloudflare()],
});
