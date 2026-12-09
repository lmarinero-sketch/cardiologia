import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    proxy: {
      '/api/builderbot': {
        target: 'https://app.builderbot.cloud/api/v2',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/builderbot/, ''),
        secure: true,
      },
    },
  },
});
