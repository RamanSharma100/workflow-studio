import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const getVendorChunk = (id: string): string | undefined => {
  if (!id.includes('node_modules')) return undefined;
  if (id.includes('@xyflow')) return 'vendor-xyflow';
  if (id.includes('framer-motion')) return 'vendor-motion';
  if (id.includes('@supabase')) return 'vendor-supabase';
  if (id.includes('@tanstack')) return 'vendor-query';
  if (id.includes('react-icons')) return 'vendor-icons';
  if (
    id.includes('/react/') ||
    id.includes('\\react\\') ||
    id.includes('/react-dom/') ||
    id.includes('\\react-dom\\') ||
    id.includes('react-router')
  ) {
    return 'vendor-react';
  }
  if (
    id.includes('axios') ||
    id.includes('zod') ||
    id.includes('clsx') ||
    id.includes('uuid') ||
    id.includes('react-hook-form') ||
    id.includes('@hookform')
  ) {
    return 'vendor-utils';
  }
  return undefined;
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  define: {
    'process.platform': JSON.stringify(process.platform),
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      treeshake: {
        preset: 'recommended',
        moduleSideEffects: 'no-external',
      },
      output: {
        manualChunks: getVendorChunk,
      },
    },
  },
});
