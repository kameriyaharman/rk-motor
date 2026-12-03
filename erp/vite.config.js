import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the same build works on erp.bkmotors.in, in a sub-folder, and inside the Android APK.
export default defineConfig({ plugins: [react()], base: './' });
