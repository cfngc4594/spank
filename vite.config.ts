import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: ['es2019', 'safari13', 'ios13', 'chrome80'],
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
