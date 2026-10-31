'use client';

import { useQuery } from '@tanstack/react-query';

import Modal from '@/components/common/Modal';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import AirlineForm from '@/components/feature/moderation/database/AirlineForm';
import type { CreatedEntry } from '@/components/feature/moderation/database/DatabaseForm';
import type { AirlineDetails } from '@/db/queries/data';
import type { ApiResponse } from '@/types/response';

export const airlineDetailsQueryKey = (id: number) =>
  ['moderation', 'airline', id] as const;

/*
 * Airline form in a modal: edits the airline with airlineId, else adds a new
 * one named initialName. onSaved gets the saved airline's ID and name.
 */
const AirlineFormModal = ({
  isOpen,
  onClose,
  onSaved,
  airlineId,
  initialName,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (entry: CreatedEntry) => void;
  airlineId?: number | null;
  initialName?: string;
}) => {
  const details = useQuery({
    queryKey: airlineDetailsQueryKey(airlineId ?? 0),
    queryFn: async () => {
      const res = await fetch(
        `/api/v1/moderation/database/airlines/${airlineId}`,
      );
      const response: ApiResponse<AirlineDetails> = await res.json();
      if (!res.ok || !response.data)
        throw new Error(response.message ?? 'Unexpected error');
      return response.data;
    },
    enabled: isOpen && !!airlineId,
    // Fetched fresh on each opening, never refetched under unsaved edits
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  const label = airlineId ? 'Edit airline' : 'Add an airline';

  return (
    <Modal isOpen={isOpen} onClose={onClose} label={label} withCloseButton>
      {/* Mounted while open only, so each opening starts from fresh values */}
      {!isOpen ? null : !airlineId ? (
        <AirlineForm initialName={initialName} onSaved={onSaved} embedded />
      ) : details.data ? (
        <AirlineForm airline={details.data} onSaved={onSaved} embedded />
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

export default AirlineFormModal;
