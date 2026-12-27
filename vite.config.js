import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { productName, biblioteca = {} } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  base: './',
  define: { __NOMBRE__: JSON.stringify(productName), __IDIOMA__: JSON.stringify(biblioteca.idioma ?? '') },
  build: { target: 'chrome140', chunkSizeWarningLimit: 1500 },
});
