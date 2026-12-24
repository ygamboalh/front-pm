import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import Providers from '@/app/providers';
import { router } from '@/app/router';
import BootSpinner from '@/shared/components/BootSpinner';
import '@/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Providers>
      <Suspense fallback={<BootSpinner />}>
        <RouterProvider router={router} />
      </Suspense>
    </Providers>
  </StrictMode>,
);
