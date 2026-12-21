'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  faAlignLeft,
  faCalendar,
  faFloppyDisk,
  faLayerGroup,
  faPuzzlePiece,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import Textarea from '@/components/common/Textarea';
import SearchableSelect from '@/components/common/SearchableSelect';
import FormGroup from '@/components/common/FormGroup';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import {
  DATE_INPUT_PLACEHOLDER,
  dateInputToIso,
  isoToDateInput,
  validDateInput,
} from '@/lib/utils/dateInput';
import {
  ADDON_GROUP_KINDS,
  ADDON_PRICING,
  addonGroupKindHasLinks,
} from '@/schemas/catalog.schema';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import AddonLinkFields, {
  fromAddonLinkValues,
  toAddonLinkValues,
  validateAddonLinks,
  type AddonLinkInputs,
  type FlightsimOption,
} from '@/components/feature/moderation/database/AddonLinkFields';
import type { AddonGroupDetails } from '@/db/queries/data';

type SelectOption = { value: string; label: string; details?: string[] };

type AddonGroupFormInputs = {
  name: string;
  kind: (typeof ADDON_GROUP_KINDS)[number]['value'];
  description: string;
  addonIds: SelectOption[];
  pricing: string;
  releaseDate: string;
  links: AddonLinkInputs[];
};

const defaultValues: AddonGroupFormInputs = {
  name: '',
  kind: 'family',
  description: '',
  addonIds: [],
  pricing: '',
  releaseDate: '',
  links: [],
};

const toFormValues = (group: AddonGroupDetails): AddonGroupFormInputs => ({
  name: group.name,
  kind: group.kind,
  description: group.description ?? '',
  addonIds: group.addons.map((addon) => ({
    value: String(addon.id),
    label: addon.name,
  })),
  pricing: group.pricing ?? '',
  releaseDate: isoToDateInput(group.releaseDate),
  links: fromAddonLinkValues(group.links),
});

const kindHints: Record<AddonGroupFormInputs['kind'], string> = {
  family: 'Variants of one product, e.g. Fenix A320 family',
  series: 'Related products, e.g. Orbx TrueEarth GB parts',
  bundle: 'Addons sold together, with their own price and store links',
};

const linkHints: Partial<Record<AddonGroupFormInputs['kind'], string>> = {
  family: 'Where to get the family as a whole, per sim when they differ',
  bundle: 'Where to buy the bundle, per sim when they differ',
};

/*
 * Adds an addon group, or edits the one given. Pages navigate after saving,
 * a form in a modal passes onSaved and is embedded instead.
 */
const AddonGroupForm = ({
  flightsims,
  group,
  onSaved,
  embedded,
}: {
  flightsims: FlightsimOption[];
  group?: AddonGroupDetails;
  onSaved?: (entry: CreatedEntry) => void;
  embedded?: boolean;
}) => {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  // Textarea keeps its own value, so a reset has to remount it.
  const [resetCount, setResetCount] = useState(0);
  const { loadCatalogAddonOptions } = useAsyncSelectLoaders();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AddonGroupFormInputs>({
    mode: 'onChange',
    defaultValues: group ? toFormValues(group) : defaultValues,
  });
  const kind = useWatch({ control, name: 'kind' });
  const isBundle = kind === 'bundle';
  const hasLinks = addonGroupKindHasLinks(kind);

  const onSubmit = async (data: AddonGroupFormInputs) => {
    setCreated(null);
    const bundle = data.kind === 'bundle';
    const entry = await postCatalogEntry(
      group
        ? `/api/v1/moderation/database/addon-groups/${group.id}`
        : '/api/v1/moderation/database/addon-groups',
      {
        name: data.name,
        kind: data.kind,
        description: data.description || null,
        addonIds: data.addonIds.map((option) => Number(option.value)),
        // The server drops these for kinds without them
        pricing: bundle ? data.pricing || null : null,
        releaseDate: bundle ? dateInputToIso(data.releaseDate) : null,
        links: addonGroupKindHasLinks(data.kind)
          ? toAddonLinkValues(data.links)
          : [],
      },
      setError,
      group ? 'PUT' : 'POST',
    );
    if (!entry) return;
    if (onSaved) {
      onSaved(entry);
      return;
    }
    if (group) {
      router.push(`/addon-group/${entry.id}`);
      router.refresh();
      return;
    }
    reset(defaultValues);
    setResetCount((count) => count + 1);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title={group ? `Edit ${group.name}` : 'Add an addon group'}
      submitText={group ? 'Save' : undefined}
      submitIcon={group ? faFloppyDisk : undefined}
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
      embedded={embedded}
    >
      <FormGroup title="Group" className="flex flex-col gap-4 p-4">
        <Input
          icon={faLayerGroup}
          type="text"
          placeholder="Fenix A320 family"
          id="addonGroupName"
          label="Name"
          required
          maxLength={255}
          {...register('name', {
            required: 'Group name is required',
            validate: (value) => !!value.trim() || 'Group name is required',
          })}
          message={errors.name?.message}
        />
        <Select
          label="Kind"
          id="addonGroupKind"
          hint={kindHints[kind]}
          {...register('kind')}
          message={errors.kind?.message}
        >
          {ADDON_GROUP_KINDS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Textarea
          key={resetCount}
          icon={faAlignLeft}
          placeholder="All variants of the Fenix A320 for MSFS"
          rows={3}
          id="addonGroupDescription"
          label="Description"
          maxLength={2000}
          defaultValue={group?.description ?? ''}
          {...register('description')}
          message={errors.description?.message}
        />
        <Controller
          name="addonIds"
          control={control}
          rules={{
            validate: (value) =>
              value.length <= 200 || 'A group can list 200 addons at most',
          }}
          render={({ field }) => (
            <SearchableSelect
              label="Addons"
              id="addonGroupAddons"
              loadOptions={loadCatalogAddonOptions}
              icon={faPuzzlePiece}
              name="addonIds"
              isMulti
              value={field.value}
              onChange={(options) => field.onChange(options)}
              placeholder="A320 Ultimate"
              message={errors.addonIds?.message}
            />
          )}
        />
      </FormGroup>

      {isBundle && (
        <FormGroup title="Bundle" className="flex flex-col gap-4 p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 min-w-0">
              <Select
                label="Pricing"
                id="addonGroupPricing"
                {...register('pricing')}
                message={errors.pricing?.message}
              >
                <option value="">Unknown</option>
                {ADDON_PRICING.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex-1 min-w-0">
              <Input
                icon={faCalendar}
                type="text"
                placeholder={DATE_INPUT_PLACEHOLDER}
                maxLength={10}
                id="addonGroupReleaseDate"
                label="Release date"
                {...register('releaseDate', { validate: validDateInput })}
                message={errors.releaseDate?.message}
              />
            </div>
          </div>
        </FormGroup>
      )}

      {hasLinks && (
        <FormGroup
          title="Links"
          hint={linkHints[kind]}
          className="flex flex-col gap-4 p-4"
        >
          <Controller
            name="links"
            control={control}
            rules={{ validate: validateAddonLinks }}
            render={({ field }) => (
              <AddonLinkFields
                id="addonGroupLink"
                value={field.value}
                onChange={field.onChange}
                flightsims={flightsims}
                message={errors.links?.message}
              />
            )}
          />
        </FormGroup>
      )}
    </DatabaseForm>
  );
};

export default AddonGroupForm;
