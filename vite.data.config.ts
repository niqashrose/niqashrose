import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    publicDir: false as const,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      outDir: 'dist-data',
      emptyOutDir: true,
      sourcemap: false,
      rollupOptions: {
        input: path.resolve(import.meta.dirname, 'data.html'),
      },
    },
  };
});
