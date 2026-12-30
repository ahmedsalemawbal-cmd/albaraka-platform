import '@fontsource-variable/cairo/wght.css';
import './app.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { initApi } from '@/lib/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

const root = createRoot(document.getElementById('root')!);

initApi()
  .then(async () => {
    const { router } = await import('./router');
    root.render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    root.render(
      <div dir="rtl" style={{ padding: 32, fontFamily: 'sans-serif' }}>
        تعذّر تشغيل الموقع. حدّث الصفحة أو حاول لاحقًا.
      </div>
    );
  });
