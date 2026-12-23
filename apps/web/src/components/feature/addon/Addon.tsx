'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CodeValue,
  CommaList,
  EntryLink,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  formatDay,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import EntryWarning from '@/components/feature/catalog/EntryWarning';
import { AddonLinkTable } from '@/components/feature/data/AddonLinkTable';
import { DataTable, DataTableGrid } from '@/components/feature/data/DataTable';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import AddonForm from '@/components/feature/moderation/database/AddonForm';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  ADDON_COMPATIBILITY,
  ADDON_DEVELOPER_ROLES,
  ADDON_GROUP_KINDS,
  ADDON_PRICING,
  ADDON_RELATION_KINDS,
  ADDON_TYPES,
} from '@/schemas/catalog.schema';
import type { AddonDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';

type RelationKind = (typeof ADDON_RELATION_KINDS)[number]['value'];

// Relations pointing to this addon, read from its side.
const INCOMING_RELATION_LABELS: Record<RelationKind, string> = {
  modifies: 'Modified by',
  requires: 'Required by',
  version_of: 'Other versions',
};

// Airport names are left out of longer lists.
const MAX_NAMED_AIRPORTS = 2;

const DeveloperLinks = ({
  developers,
}: {
  developers: AddonDetails['developers'];
}) => (
  <CommaList
    items={developers}
    itemKey={({ developerId, role }) => `${role}-${developerId}`}
  >
    {({ developerId, name }) => (
      <EntryLink href={`/developer/${developerId}`}>{name}</EntryLink>
    )}
  </CommaList>
);

/* Aircraft types, airports, type, pricing and other developers. */
const AddonFacts = ({ addon }: { addon: AddonDetails }) => {
  return (
    <>
      {addon.aircraftTypes.length > 0 && (
        <Fact
          label={
            addon.aircraftTypes.length === 1
              ? 'Aircraft type'
              : 'Aircraft types'
          }
        >
          <CommaList items={addon.aircraftTypes} itemKey={(type) => type.id}>
            {(type) => (
              <>
                <CodeValue>{type.designator}</CodeValue>
                {type.models[0] && (
                  <span className={mutedText}> ({type.models[0]})</span>
                )}
              </>
            )}
          </CommaList>
        </Fact>
      )}
      {addon.airports.length > 0 && (
        <Fact label={addon.airports.length === 1 ? 'Airport' : 'Airports'}>
          <CommaList items={addon.airports} itemKey={(airport) => airport.id}>
            {(airport) => (
              <>
                <CodeValue>{airport.gpsCode ?? airport.name}</CodeValue>
                {addon.airports.length <= MAX_NAMED_AIRPORTS &&
                  airport.gpsCode &&
                  airport.name && (
                    <span className={mutedText}> ({airport.name})</span>
                  )}
              </>
            )}
          </CommaList>
        </Fact>
      )}
      {addon.types.length > 0 && (
        <Fact label="Type">
          {addon.types.map((type) => labelOf(ADDON_TYPES, type)).join(', ')}
        </Fact>
      )}
      {addon.pricing && (
        <Fact label="Pricing">{labelOf(ADDON_PRICING, addon.pricing)}</Fact>
      )}
      {addon.releaseDate && (
        <Fact label="Released">{formatDay(addon.releaseDate)}</Fact>
      )}
      {ADDON_GROUP_KINDS.map(({ value, label }) => {
        const groups = addon.groups.filter(({ kind }) => kind === value);
        if (groups.length === 0) return null;
        return (
          <Fact key={value} label={label}>
            <CommaList items={groups} itemKey={({ id }) => id}>
              {({ id, name }) => (
                <EntryLink href={`/addon-group/${id}`}>{name}</EntryLink>
              )}
            </CommaList>
          </Fact>
        );
      })}
      {ADDON_DEVELOPER_ROLES.map(({ value, label }) => {
        // The main developers are under the name
        const developers = addon.developers.filter(
          ({ role }) => role === value,
        );
        if (value === 'main' || developers.length === 0) return null;
        return (
          <Fact key={value} label={label}>
            <DeveloperLinks developers={developers} />
          </Fact>
        );
      })}
    </>
  );
};

/* How well the addon works in each simulator. */
const FlightsimTable = ({
  flightsims,
}: {
  flightsims: AddonDetails['flightsims'];
}) => (
  <DataTable
    title="Flight simulators"
    compact
    rows={flightsims}
    rowKey={({ flightsimId }) => flightsimId}
    columns={[
      {
        label: 'Flight simulator',
        cell: ({ shortName, name }) => (
          <EntryLink href={`/flightsim/${shortName}`}>{name}</EntryLink>
        ),
      },
      {
        label: 'Compatibility',
        cell: ({ compatibility, includedWithSim }) =>
          [
            labelOf(ADDON_COMPATIBILITY, compatibility),
            includedWithSim && 'included with the sim',
          ]
            .filter(Boolean)
            .join(', '),
      },
      { label: 'Note', cell: ({ note }) => note },
    ]}
  />
);

/* Related addons with their kind of relation, groups are in the header. */
const RelatedTable = ({ addon }: { addon: AddonDetails }) => (
  <DataTable
    title="Related addons"
    compact
    rows={[
      ...addon.relations.map(({ kind, addonId, addonName }) => ({
        href: `/addon/${addonId}`,
        name: addonName,
        relation: labelOf(ADDON_RELATION_KINDS, kind),
      })),
      ...addon.incomingRelations.map(({ kind, addonId, addonName }) => ({
        href: `/addon/${addonId}`,
        name: addonName,
        relation: INCOMING_RELATION_LABELS[kind],
      })),
    ]}
    rowKey={({ href, relation }) => `${relation}-${href}`}
    columns={[
      {
        label: 'Name',
        cell: ({ href, name }) => <EntryLink href={href}>{name}</EntryLink>,
      },
      { label: 'Relation', cell: ({ relation }) => relation },
    ]}
  />
);

/*
 * Addon page: header with its most liked picture, facts and groups, tables of
 * its sims, links and related addons, then its pictures.
 */
const Addon = ({
  addon,
  summary,
  pictures,
  flightsims,
}: {
  addon: AddonDetails;
  summary: PictureSummary;
  pictures: EntryPicturesData;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const mainDevelopers = addon.developers.filter(({ role }) => role === 'main');

  return (
    <div className="flex flex-col gap-4">
      <EntryWarning />
      <EntryHeader
        title={addon.displayName}
        labels={
          (addon.simLabel || addon.versionLabel) && (
            <div className="flex">
              {addon.simLabel && <GrayLabel text={addon.simLabel} />}
              {addon.versionLabel && <GrayLabel text={addon.versionLabel} />}
            </div>
          )
        }
        subtitle={
          mainDevelopers.length > 0 && (
            <>
              By <DeveloperLinks developers={mainDevelopers} />
            </>
          )
        }
        featured={summary.featured}
        menu={
          <EntryMoreMenu
            entryLabel="addon"
            reportTarget="addon"
            entryId={addon.id}
            onEdit={() => setEditing(true)}
          />
        }
      >
        <AddonFacts addon={addon} />
      </EntryHeader>

      <DataTableGrid>
        <FlightsimTable flightsims={addon.flightsims} />
        <AddonLinkTable links={addon.links} />
        <RelatedTable addon={addon} />
      </DataTableGrid>

      <EntryPictures
        summary={summary}
        pictures={pictures}
        flightsims={flightsims}
        emptyText="No pictures with this addon yet."
      />

      <DatabaseFormModal<AddonDetails>
        isOpen={editing}
        onClose={() => setEditing(false)}
        label="Edit addon"
        queryKey={['moderation', 'addon', addon.id]}
        detailsUrl={`/api/v1/moderation/database/addons/${addon.id}`}
        entryId={addon.id}
        renderEdit={(details) => (
          <AddonForm
            addon={details}
            flightsims={flightsims}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
            embedded
          />
        )}
      />
    </div>
  );
};

export default Addon;
