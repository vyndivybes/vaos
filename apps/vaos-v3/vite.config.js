import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/v3-app/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../web/v3-app',
    emptyOutDir: true,
  },
});
