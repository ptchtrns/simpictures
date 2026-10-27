'use client';

import { FormEventHandler, ReactNode } from 'react';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import BlockElement from '@/components/common/BlockElement';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';
import type { ApiResponse } from '@/types/response';

export type CreatedEntry = { id: number; name: string };

/*
 * Posts a new catalog entry, or PUTs an edited one, and maps server field
 * errors onto the form, so form fields must be named after the request body
 * keys. Returns null when the entry was not saved.
 */
export async function postCatalogEntry<T extends FieldValues>(
  url: string,
  body: Record<string, unknown>,
  setError: UseFormSetError<T>,
  method: 'POST' | 'PUT' = 'POST',
): Promise<CreatedEntry | null> {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const response: ApiResponse<CreatedEntry> = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        setError(field as Path<T>, { type: 'server', message });
      });
    }
    if (!res.ok || !response.data) {
      if (response.message || !response.fieldErrors) {
        setError('root', {
          type: 'server',
          message: response.message ?? 'Unexpected error',
        });
      }
      return null;
    }
    return response.data;
  } catch {
    setError('root', { type: 'server', message: 'Unexpected error' });
    return null;
  }
}

/* Shared frame of the database pages: title, fields, then submit and status. */
const DatabaseForm = ({
  title,
  onSubmit,
  children,
  canSubmit,
  isSubmitting,
  rootError,
  created,
  submitText = 'Submit',
  submitIcon = faPlus,
}: {
  title: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
  canSubmit: boolean;
  isSubmitting: boolean;
  rootError?: string;
  created?: CreatedEntry | null;
  submitText?: string;
  submitIcon?: IconDefinition;
}) => {
  return (
    <BlockElement className="p-6 overflow-visible!">
      <h1 className="text-xl font-bold mb-6">{title}</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {children}
        <div className="flex flex-col items-end gap-2 mt-4">
          <Button
            icon={submitIcon}
            text={isSubmitting ? 'Submitting...' : submitText}
            submit
            variant="blue"
            className="w-full sm:w-48"
            disabled={!canSubmit || isSubmitting}
          />
          {rootError && <FormMessage>{rootError}</FormMessage>}
          {created && (
            <FormMessage type="success">
              Added {created.name}, ID {created.id}.
            </FormMessage>
          )}
        </div>
      </form>
    </BlockElement>
  );
};

export default DatabaseForm;
