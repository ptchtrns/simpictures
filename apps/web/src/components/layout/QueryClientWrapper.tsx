'use client';

import {
  isServer,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ReactNode } from 'react';

let browserQueryClient: QueryClient | undefined;

// Lists seed the cache during SSR with per-user data (likes, drafts), so the
// server needs a fresh client per request. The browser keeps a single one.
const getQueryClient = () => {
  if (isServer) return new QueryClient();
  browserQueryClient ??= new QueryClient();
  return browserQueryClient;
};

const QueryClientWrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

export default QueryClientWrapper;
