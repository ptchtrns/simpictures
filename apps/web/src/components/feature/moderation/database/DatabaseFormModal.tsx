'use client';

import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import Modal from '@/components/common/Modal';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import type { ApiResponse } from '@/types/response';

/*
 * Loads the entry and renders its edit form. Mounted while the modal is open
 * only, so with gcTime 0 the cached entry is dropped on close and each opening
 * fetches fresh values instead of starting the form from stale ones.
 */
const EditFormLoader = <T,>({
  label,
  queryKey,
  detailsUrl,
  renderEdit,
}: {
  label: string;
  queryKey: readonly unknown[];
  detailsUrl: string;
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
    // Never refetched under unsaved edits
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (details.data) return renderEdit(details.data);
  if (details.isError)
    return (
      <>
        <h1 className="text-xl font-bold mb-6 pr-12">{label}</h1>
        <FormMessage>{details.error.message}</FormMessage>
      </>
    );
  return (
    <div className="flex justify-center py-12" role="status">
      <LoadingAnimationCircle />
    </div>
  );
};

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
}) => (
  <Modal isOpen={isOpen} onClose={onClose} label={label} withCloseButton>
    {!isOpen ? null : !entryId ? (
      renderAdd?.()
    ) : (
      <EditFormLoader<T>
        key={entryId}
        label={label}
        queryKey={queryKey}
        detailsUrl={detailsUrl}
        renderEdit={renderEdit}
      />
    )}
  </Modal>
);

export default DatabaseFormModal;
