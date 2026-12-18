import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base path ensures clean deployment to GitHub Pages under any subpath.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
