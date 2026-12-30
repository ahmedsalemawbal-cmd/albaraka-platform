import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './app.css';

import { Toaster } from '@albaraka/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { AuthProvider } from '@/auth/AuthContext';
import { initData } from '@/lib/data';
import { queryClient } from '@/lib/query';

const root = createRoot(document.getElementById('root')!);

initData()
  .then(async () => {
    const { router } = await import('./router');
    root.render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
          <Toaster dir="rtl" position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: 'inherit' } }} />
        </QueryClientProvider>
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    root.render(
      <div dir="rtl" style={{ padding: 32, fontFamily: 'sans-serif' }}>
        <h1>تعذر تشغيل النظام</h1>
        <p>{error instanceof Error ? error.message : String(error)}</p>
      </div>,
    );
  });
