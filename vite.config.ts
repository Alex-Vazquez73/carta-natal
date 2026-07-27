import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { target: 'es2022', sourcemap: true },
  test: {
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test-setup.ts'],
    // El núcleo astronómico se testea en Node, que es más rápido y donde de
    // verdad corre (no toca el DOM). Solo los componentes necesitan jsdom.
    environmentMatchGlobs: [
      ['src/astro/**', 'node'],
      ['**', 'jsdom'],
    ],
  },
});
