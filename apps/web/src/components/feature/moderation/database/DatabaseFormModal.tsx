'use client';

import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import Modal from '@/components/common/Modal';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import type { ApiResponse } from '@/types/response';

/*
 * Database form in a modal. With an entryId it loads the entry from
 * detailsUrl and renders the edit form, else the add form.
 */
const DatabaseFormModal = <T,>({
  isOpen,
  onClose,
  label,
  queryKey,
  detailsUrl,
  entryId,
  renderAdd,
  renderEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  queryKey: readonly unknown[];
  detailsUrl: string;
  entryId?: number | null;
  renderAdd?: () => ReactNode;
  renderEdit: (entry: T) => ReactNode;
}) => {
  const details = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await fetch(detailsUrl);
      const response: ApiResponse<T> = await res.json();
      if (!res.ok || !response.data)
        throw new Error(response.message ?? 'Unexpected error');
      return response.data;
    },
    enabled: isOpen && !!entryId,
    // Fetched fresh on each opening, never refetched under unsaved edits
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} label={label} withCloseButton>
      {/* Mounted while open only, so each opening starts from fresh values */}
      {!isOpen ? null : !entryId ? (
        renderAdd?.()
      ) : details.data ? (
        renderEdit(details.data)
      ) : details.isError ? (
        <>
          <h1 className="text-xl font-bold mb-6 pr-12">{label}</h1>
          <FormMessage>{details.error.message}</FormMessage>
        </>
      ) : (
        <div className="flex justify-center py-12" role="status">
          <LoadingAnimationCircle />
        </div>
      )}
    </Modal>
  );
};

export default DatabaseFormModal;
