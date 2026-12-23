'use client';

import { useCallback, useContext } from 'react';
import { IdentityCheckContext } from '@/components/layout/IdentityCheckWrapper';
import type { ApiResponse } from '@/types/response';

/*
 * fetch for sensitive routes: when the route asks for an identity check, the
 * passkey check opens and the request is sent again once it passes. A
 * dismissed check returns the route's original response.
 */
export const useIdentityCheckedFetch = () => {
  const { requestIdentityCheck } = useContext(IdentityCheckContext);

  return useCallback(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await fetch(input, init);
      if (res.status !== 403) return res;

      const body: ApiResponse | null = await res
        .clone()
        .json()
        .catch(() => null);
      if (!body?.identityCheckRequired) return res;
      if (!(await requestIdentityCheck())) return res;

      return fetch(input, init);
    },
    [requestIdentityCheck],
  );
};
