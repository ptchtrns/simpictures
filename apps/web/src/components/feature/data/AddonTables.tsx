'use client';

import {
  CommaList,
  EntryLink,
  formatNumber,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import {
  ADDON_COMPATIBILITY,
  ADDON_PRICING,
  ADDON_TYPES,
} from '@/schemas/catalog.schema';
import type { DataPage } from '@/lib/utils/dataPage';
import type {
  AddonIndexRow,
  DeveloperAddonRow,
  FlightsimAddonRow,
} from '@/services/data/data.service';
import { type DataColumn, GroupedDataTable } from './DataTable';

// Widens the value, as the enum columns arrive as plain strings.
const label = (
  options: readonly { value: string; label: string }[],
  value: string | null,
) => value && labelOf(options, value);

// In ADDON_TYPES order.
const typeLabels = (types: string[]) =>
  ADDON_TYPES.filter(({ value }) => types.includes(value)).map(
    ({ label }) => label,
  );

const roleLabels: Record<NonNullable<DeveloperAddonRow['role']>, string> = {
  main: 'Main',
  secondary: 'Secondary',
  publisher: 'Publisher',
};

const name: DataColumn<AddonIndexRow> = {
  label: 'Addon',
  cell: (addon) => (
    <EntryLink href={`/addon/${addon.id}`}>{addon.name}</EntryLink>
  ),
};

const type: DataColumn<AddonIndexRow> = {
  label: 'Type',
  cell: ({ types }) => typeLabels(types).join(', '),
};

const developer: DataColumn<AddonIndexRow> = {
  label: 'Developer',
  cell: ({ developers }) =>
    developers.length > 0 ? (
      <CommaList items={developers} itemKey={({ id }) => id}>
        {({ id, name }) => (
          <EntryLink href={`/developer/${id}`}>{name}</EntryLink>
        )}
      </CommaList>
    ) : null,
};

const flightsims: DataColumn<AddonIndexRow> = {
  label: 'Simulators',
  cell: ({ flightsims }) =>
    flightsims.length > 0 ? (
      <CommaList items={flightsims} itemKey={(shortName) => shortName}>
        {(shortName) => (
          <EntryLink href={`/flightsim/${shortName}`}>
            {shortName.toUpperCase()}
          </EntryLink>
        )}
      </CommaList>
    ) : null,
};

const pricing: DataColumn<AddonIndexRow> = {
  label: 'Pricing',
  cell: (addon) => label(ADDON_PRICING, addon.pricing),
};

const pictures: DataColumn<AddonIndexRow> = {
  label: 'Pictures',
  cell: ({ pictureCount }) => formatNumber(pictureCount),
  numeric: true,
};

const rowKey = ({ id }: { id: number }) => id;

export const AddonTable = ({ data }: { data: DataPage<AddonIndexRow> }) => (
  <GroupedDataTable
    data={data}
    noun="addon"
    rowKey={rowKey}
    columns={[name, type, developer, flightsims, pricing, pictures]}
  />
);

/* Addons of each simulator, whose subgroups are the types. */
export const FlightsimAddonTable = ({
  data,
}: {
  data: DataPage<FlightsimAddonRow>;
}) => (
  <GroupedDataTable
    data={data}
    noun="addon"
    rowKey={rowKey}
    columns={[
      {
        label: 'Addon',
        cell: (addon) => (
          <>
            {name.cell(addon)}
            {addon.types.length > 1 && (
              <span className={`font-normal ${mutedText}`}>
                {' '}
                ({typeLabels(addon.types).slice(1).join(', ')})
              </span>
            )}
          </>
        ),
      },
      developer,
      {
        label: 'Compatibility',
        cell: ({ compatibility, includedWithSim }) =>
          [
            label(ADDON_COMPATIBILITY, compatibility),
            includedWithSim && 'included with the sim',
          ]
            .filter(Boolean)
            .join(', '),
      },
      pricing,
      pictures,
    ]}
  />
);

export const DeveloperAddonTable = ({
  data,
}: {
  data: DataPage<DeveloperAddonRow>;
}) => (
  <GroupedDataTable
    data={data}
    noun="addon"
    rowKey={rowKey}
    columns={[
      name,
      type,
      {
        label: 'Role',
        cell: ({ role }) => role && roleLabels[role],
      },
      flightsims,
      pricing,
      pictures,
    ]}
  />
);
