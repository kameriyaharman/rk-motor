import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Website admin panel — a separate app from the ERP, served at /admin/.
export default defineConfig({
  root: 'admin',
  plugins: [react()],
  base: './',
  publicDir: '../public',
  envDir: '..',
  build: { outDir: '../dist-admin', emptyOutDir: true },
  server: { port: 5174 },
});
