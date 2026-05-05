import { AppRoot } from '@dynatrace/strato-components/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import { router } from './app/routing/Routes';

const container = document.getElementById('root');

const root = createRoot(container!);
const queryClient = new QueryClient();

root.render(
  <AppRoot>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </AppRoot>,
);
