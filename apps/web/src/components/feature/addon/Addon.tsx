'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CodeValue,
  CommaList,
  EntryLink,
  EntryMoreMenu,
  ExpandableFactLists,
  Fact,
  addonLinkList,
  formatDay,
  labelOf,
  mutedText,
  type FactListData,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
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
const flightsimList = (addon: AddonDetails): FactListData => ({
  title: 'Flight simulators',
  items: addon.flightsims.map((flightsim) => {
    const extra = [
      flightsim.includedWithSim && 'included with the sim',
      flightsim.note,
    ]
      .filter(Boolean)
      .join(', ');
    return {
      label: flightsim.name,
      content: (
        <>
          {labelOf(ADDON_COMPATIBILITY, flightsim.compatibility)}
          {extra && <span className={mutedText}> ({extra})</span>}
        </>
      ),
    };
  }),
});

type RelatedEntry = { href: string; name: string };

/* Related addons and groups by kind of relation. */
const relatedList = (addon: AddonDetails): FactListData => {
  const rows = new Map<string, RelatedEntry[]>();
  const add = (label: string, entry: RelatedEntry) =>
    rows.set(label, [...(rows.get(label) ?? []), entry]);

  addon.groups.forEach(({ id, name, kind }) =>
    add(labelOf(ADDON_GROUP_KINDS, kind), { href: `/addon-group/${id}`, name }),
  );
  addon.relations.forEach(({ kind, addonId, addonName }) =>
    add(labelOf(ADDON_RELATION_KINDS, kind), {
      href: `/addon/${addonId}`,
      name: addonName,
    }),
  );
  addon.incomingRelations.forEach(({ kind, addonId, addonName }) =>
    add(INCOMING_RELATION_LABELS[kind], {
      href: `/addon/${addonId}`,
      name: addonName,
    }),
  );
  return {
    title: 'Related addons',
    items: [...rows].map(([label, entries]) => ({
      label,
      content: (
        <CommaList items={entries} itemKey={({ href }) => href}>
          {({ href, name }) => <EntryLink href={href}>{name}</EntryLink>}
        </CommaList>
      ),
    })),
  };
};

/*
 * Addon page: header with its most liked picture, facts, related addons, sims
 * and links, then its pictures.
 */
const Addon = ({
  addon,
  summary,
  flightsims,
}: {
  addon: AddonDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const mainDevelopers = addon.developers.filter(({ role }) => role === 'main');

  return (
    <div className="flex flex-col gap-4">
      <EntryHeader
        title={addon.displayName}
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
        lists={[relatedList(addon)]}
        footer={
          <ExpandableFactLists
            label="flight simulators and links"
            lists={[flightsimList(addon), addonLinkList(addon.links)]}
          />
        }
      >
        <AddonFacts addon={addon} />
      </EntryHeader>

      <EntryPictures
        summary={summary}
        baseFilter={{ addonId: addon.id }}
        // The addon fixes its aircraft types.
        impliedFilters={['aircraftTypeDesignators']}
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
