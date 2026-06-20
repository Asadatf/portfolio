import { defineConfig } from 'vite';

export default defineConfig({
  // For GitHub Pages under a sub-path, change base to '/<repo-name>/'
  base: '/',
  build: {
    target: 'es2020',
  },
});
