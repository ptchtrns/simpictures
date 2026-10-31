'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';

import { Button } from '@/components/common/Button';
import FormMessage from '@/components/common/FormMessage';
import WarningBlock from '@/components/common/WarningBlock';
import { ThemedLink } from '@/components/common/ThemedLink';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import type {
  AirlineLookupInput,
  AirlineLookupResult,
} from '@/schemas/catalog.schema';
import type { ApiResponse } from '@/types/response';

const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

// Page title of a source link, else its address without the protocol.
const sourceLabel = ({ url, title }: AirlineLookupResult['sources'][number]) =>
  title || url.replace(/^https:\/\//, '');

/*
 * AI lookup at the top of the airline form. Sends the current form values,
 * hands the answer to onResult to fill the form, then shows what the AI and
 * the database checks want the manager to look at.
 */
const AirlineLookup = ({
  airlineId,
  name,
  getDraft,
  onResult,
}: {
  airlineId: number | null;
  name: string;
  getDraft: () => AirlineLookupInput['draft'];
  // Fills the form, returns the labels of the sections it changed
  onResult: (result: AirlineLookupResult) => string[];
}) => {
  const [changed, setChanged] = useState<string[]>([]);
  const lookup = useMutation({
    mutationFn: async (): Promise<AirlineLookupResult> => {
      const res = await fetch('/api/v1/moderation/database/airlines/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ airlineId, draft: getDraft() }),
      });
      const response: ApiResponse<AirlineLookupResult> = await res.json();
      if (!res.ok || !response.data)
        throw new Error(response.message ?? 'Unexpected error');
      return response.data;
    },
    onSuccess: (result) => setChanged(onResult(result)),
  });
  const result = lookup.data;

  return (
    <div className="flex flex-col gap-4">
      <Button
        icon={faWandMagicSparkles}
        text={airlineId ? 'Improve with AI' : 'Fill in with AI'}
        variant="blue"
        className="w-full sm:w-48 shrink-0"
        disabled={!name.trim() || lookup.isPending}
        onClick={() => lookup.mutate()}
      />
      {lookup.isPending && (
        <div className="flex items-center gap-4" role="status">
          <LoadingAnimationCircle size="sm" />
          <span>
            Reading Wikidata and Wikipedia, this can take a few minutes.
          </span>
        </div>
      )}
      {lookup.isError && <FormMessage>{lookup.error.message}</FormMessage>}
      {result && !lookup.isPending && (
        <>
          {result.warnings.length > 0 && (
            <WarningBlock variation="warning">
              <ul className="list-disc pl-4">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </WarningBlock>
          )}
          <WarningBlock variation="info">
            <div className="flex flex-col gap-2">
              <p>
                {changed.length > 0
                  ? `The AI changed ${changed.join(', ')}. Review the form before saving.`
                  : 'The AI found nothing to change.'}
              </p>
              {result.notes.length > 0 && (
                <ul className="list-disc pl-4">
                  {result.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}
              {result.sources.length > 0 && (
                <div>
                  <span className="font-semibold">Sources</span>
                  <ul className="list-disc pl-4">
                    {result.sources.map((source) => (
                      <li key={source.url} className="break-all">
                        <ThemedLink href={source.url} isExternal>
                          {sourceLabel(source)}
                        </ThemedLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </WarningBlock>
        </>
      )}
    </div>
  );
};

export default AirlineLookup;
