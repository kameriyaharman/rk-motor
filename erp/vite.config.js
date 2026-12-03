import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the same build works on erp.bkmotors.in, and in a sub-folder.
export default defineConfig({ plugins: [react()], base: './' });
