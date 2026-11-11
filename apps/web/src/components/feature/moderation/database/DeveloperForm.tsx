'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  faCode,
  faFloppyDisk,
  faLink,
  faPlus,
  faScaleBalanced,
  faSignature,
  faTag,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';
import Separator from '@/components/common/Separator';
import { Button } from '@/components/common/Button';
import DatabaseForm, {
  CreatedEntry,
  RowFooter,
  arrayError,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import {
  DEVELOPER_LINK_KINDS,
  DEVELOPER_NAME_KINDS,
  DEVELOPER_TYPES,
} from '@/schemas/catalog.schema';
import type { DeveloperDetails } from '@/db/queries/data';

type NameInputs = {
  kind: (typeof DEVELOPER_NAME_KINDS)[number]['value'];
  name: string;
};

type LinkInputs = {
  kind: (typeof DEVELOPER_LINK_KINDS)[number]['value'];
  url: string;
};

type DeveloperFormInputs = {
  name: string;
  shortName: string;
  legalName: string;
  type: string;
  names: NameInputs[];
  links: LinkInputs[];
};

const emptyName: NameInputs = { kind: 'brand', name: '' };

const emptyLink: LinkInputs = { kind: 'website', url: '' };

const defaultValues: DeveloperFormInputs = {
  name: '',
  shortName: '',
  legalName: '',
  type: '',
  names: [],
  links: [],
};

const toFormValues = (developer: DeveloperDetails): DeveloperFormInputs => ({
  name: developer.name,
  shortName: developer.shortName ?? '',
  legalName: developer.legalName ?? '',
  type: developer.type ?? '',
  names: developer.names.map(({ kind, name }) => ({ kind, name })),
  links: developer.links.map(({ kind, url }) => ({ kind, url })),
});

/*
 * Adds a developer, or edits the one given. Pages navigate after saving, a
 * form in a modal passes onSaved and is embedded instead.
 */
const DeveloperForm = ({
  developer,
  onSaved,
  embedded,
}: {
  developer?: DeveloperDetails;
  onSaved?: (entry: CreatedEntry) => void;
  embedded?: boolean;
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<DeveloperFormInputs>({
    mode: 'onChange',
    defaultValues: developer ? toFormValues(developer) : defaultValues,
  });
  const names = useFieldArray({ control, name: 'names' });
  const links = useFieldArray({ control, name: 'links' });

  const onSubmit = async (data: DeveloperFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      developer
        ? `/api/v1/moderation/database/developers/${developer.id}`
        : '/api/v1/moderation/database/developers',
      {
        name: data.name,
        shortName: data.shortName || null,
        legalName: data.legalName || null,
        type: data.type || null,
        names: data.names.map(({ kind, name }) => ({ kind, name })),
        links: data.links.map((link) => ({
          kind: link.kind,
          url: link.url.trim(),
        })),
      },
      setError,
      developer ? 'PUT' : 'POST',
    );
    if (!entry) return;
    // Cached developer searches would otherwise miss the new or renamed entry.
    queryClient.invalidateQueries({ queryKey: ['developers'] });
    if (onSaved) {
      onSaved(entry);
      return;
    }
    if (developer) {
      router.push(`/developer/${entry.id}`);
      router.refresh();
      return;
    }
    reset(defaultValues);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title={developer ? `Edit ${developer.name}` : 'Add a developer'}
      submitText={developer ? 'Save' : undefined}
      submitIcon={developer ? faFloppyDisk : undefined}
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
      embedded={embedded}
    >
      <FormGroup title="Developer" className="flex flex-col gap-4 p-4">
        <Input
          icon={faCode}
          type="text"
          placeholder="Orbx Simulation Systems"
          id="developerName"
          label="Name"
          hint="Full brand name"
          required
          maxLength={255}
          {...register('name', {
            required: 'Developer name is required',
            validate: (value) => !!value.trim() || 'Developer name is required',
          })}
          message={errors.name?.message}
        />
        <Input
          icon={faTag}
          type="text"
          placeholder="Orbx"
          id="developerShortName"
          label="Short name"
          hint="Shown before addon names, leave empty to use the full name"
          maxLength={255}
          {...register('shortName')}
          message={errors.shortName?.message}
        />
        <Input
          icon={faScaleBalanced}
          type="text"
          placeholder="Orbx Simulation Systems Pty Ltd"
          id="developerLegalName"
          label="Legal name"
          hint="Registered company name, including Ltd, LLC, GmbH and such"
          maxLength={255}
          {...register('legalName')}
          message={errors.legalName?.message}
        />
        <Select
          label="Type"
          id="developerType"
          hint="Individuals are private persons, only add what they publish themselves"
          {...register('type')}
          message={errors.type?.message}
        >
          <option value="">Unknown</option>
          {DEVELOPER_TYPES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </FormGroup>

      <FormGroup
        title="Other names"
        hint="Former and alternative names, used in search"
        className="flex flex-col gap-4 p-4"
      >
        {names.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="sm:w-48">
                <Select
                  label="Kind"
                  id={`developerNameKind${index}`}
                  {...register(`names.${index}.kind`)}
                >
                  {DEVELOPER_NAME_KINDS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Input
                  icon={faSignature}
                  type="text"
                  placeholder="Earlier name"
                  id={`developerNameName${index}`}
                  label="Name"
                  required
                  maxLength={255}
                  {...register(`names.${index}.name`, {
                    required: 'Name is required',
                    validate: (value) => !!value.trim() || 'Name is required',
                  })}
                  message={errors.names?.[index]?.name?.message}
                />
              </div>
            </div>
            <RowFooter onRemove={() => names.remove(index)} />
          </Fragment>
        ))}
        {arrayError(errors.names) && (
          <FormMessage>{arrayError(errors.names)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add name"
          className="w-full sm:w-48"
          disabled={names.fields.length >= 20}
          onClick={() => names.append(emptyName)}
        />
      </FormGroup>

      <FormGroup
        title="Links"
        hint="Website, store and social media pages"
        className="flex flex-col gap-4 p-4"
      >
        {links.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="sm:w-48">
                <Select
                  label="Kind"
                  id={`developerLinkKind${index}`}
                  {...register(`links.${index}.kind`)}
                >
                  {DEVELOPER_LINK_KINDS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Input
                  icon={faLink}
                  type="url"
                  placeholder="https://"
                  id={`developerLinkUrl${index}`}
                  label="Link"
                  required
                  maxLength={2048}
                  {...register(`links.${index}.url`, {
                    required: 'Link is required',
                    pattern: {
                      value: /^\s*https?:\/\/[^\s/]+\.[^\s]+\s*$/i,
                      message:
                        'Link must be a web address starting with https://',
                    },
                  })}
                  message={errors.links?.[index]?.url?.message}
                />
              </div>
            </div>
            <RowFooter onRemove={() => links.remove(index)} />
          </Fragment>
        ))}
        {arrayError(errors.links) && (
          <FormMessage>{arrayError(errors.links)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add link"
          className="w-full sm:w-48"
          disabled={links.fields.length >= 20}
          onClick={() => links.append(emptyLink)}
        />
      </FormGroup>
    </DatabaseForm>
  );
};

export default DeveloperForm;
