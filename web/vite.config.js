import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' così la stessa build funziona sia dal server Node sia come artefatto.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3001' } },
});
