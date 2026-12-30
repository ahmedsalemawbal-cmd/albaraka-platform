import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      // نسخ العرض التجريبي لا تُفهرس في محركات البحث حتى لا تُخلط بالموقع الرسمي
      name: 'demo-noindex',
      transformIndexHtml: (html) => (mode === 'demo' ? html.replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>') : html),
    },
  ],
  base: mode === 'demo' ? './' : '/',
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173 },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(\.pnpm\/)?(react|react-dom|scheduler|react-router|@tanstack)[@/+]/.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
}));
