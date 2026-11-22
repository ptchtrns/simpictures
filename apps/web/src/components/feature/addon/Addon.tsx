'use client';

import { Suspense, useState } from 'react';
import { useRouter } from 'next/navigation';

import BlockElement from '@/components/common/BlockElement';
import {
  AddonLinkRow,
  EntryLink,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  Row,
  Section,
  formatDay,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import AddonForm from '@/components/feature/moderation/database/AddonForm';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { pictureFilterFields } from '@/components/feature/picture/pictureListOptions';
import CatalogPictures, {
  CatalogPicturesSkeleton,
} from '@/components/feature/picture/CatalogPictures';
import {
  ADDON_COMPATIBILITY,
  ADDON_DEVELOPER_ROLES,
  ADDON_GROUP_KINDS,
  ADDON_LINK_KINDS,
  ADDON_PRICING,
  ADDON_RELATION_KINDS,
  ADDON_TYPES,
} from '@/schemas/catalog.schema';
import type { AddonDetails } from '@/db/queries/data';

type RelationKind = (typeof ADDON_RELATION_KINDS)[number]['value'];

// Relations pointing to this addon, read from its side.
const INCOMING_RELATION_LABELS: Record<RelationKind, string> = {
  modifies: 'Mod',
  requires: 'Required by',
  version_of: 'Other version',
};

const roles = ADDON_DEVELOPER_ROLES.map(({ value }) => value);

/* Addon page with its sims, links, related addons and pictures. */
const Addon = ({
  addon,
  flightsims,
}: {
  addon: AddonDetails;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const hasRelations =
    addon.relations.length > 0 || addon.incomingRelations.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="p-6">
        <div className="flex items-start gap-4">
          <div className="grow min-w-0">
            <h1 className="text-3xl font-bold break-words">
              {addon.displayName}
            </h1>
            <div className="flex flex-wrap gap-1 mt-2">
              {addon.types.map((type) => (
                <GrayLabel key={type} text={labelOf(ADDON_TYPES, type)} />
              ))}
              {addon.pricing && (
                <GrayLabel text={labelOf(ADDON_PRICING, addon.pricing)} />
              )}
            </div>
          </div>
          <EntryMoreMenu
            entryLabel="addon"
            reportTarget="addon"
            entryId={addon.id}
            onEdit={() => setEditing(true)}
          />
        </div>

        <div className="mt-6">
          {roles.map((role) => {
            const developers = addon.developers.filter(
              (developer) => developer.role === role,
            );
            if (developers.length === 0) return null;
            return (
              <Fact key={role} label={labelOf(ADDON_DEVELOPER_ROLES, role)}>
                {developers.map((developer, index) => (
                  <span key={developer.developerId}>
                    {index > 0 && ', '}
                    <EntryLink href={`/developer/${developer.developerId}`}>
                      {developer.name}
                    </EntryLink>
                  </span>
                ))}
              </Fact>
            );
          })}
          {addon.releaseDate && (
            <Fact label="Release date">{formatDay(addon.releaseDate)}</Fact>
          )}
          {addon.aircraftTypes.length > 0 && (
            <Fact label="Aircraft types">
              {addon.aircraftTypes
                .map((type) =>
                  type.models[0]
                    ? `${type.designator} (${type.models[0]})`
                    : type.designator,
                )
                .join(', ')}
            </Fact>
          )}
          {addon.airports.length > 0 && (
            <Fact label="Airports">
              {addon.airports.map((airport) => airport.gpsCode).join(', ')}
            </Fact>
          )}
          {addon.groups.length > 0 && (
            <Fact label="Groups">
              {addon.groups.map((group, index) => (
                <span key={group.id}>
                  {index > 0 && ', '}
                  <EntryLink href={`/addon-group/${group.id}`}>
                    {group.name}
                  </EntryLink>{' '}
                  ({labelOf(ADDON_GROUP_KINDS, group.kind).toLowerCase()})
                </span>
              ))}
            </Fact>
          )}
          <Fact label="Pictures">{addon.pictureCount}</Fact>
        </div>
      </BlockElement>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Section title="Flight simulators">
          {addon.flightsims.map((flightsim) => (
            <Row
              key={flightsim.flightsimId}
              title={flightsim.name}
              labels={
                <>
                  <GrayLabel
                    text={labelOf(ADDON_COMPATIBILITY, flightsim.compatibility)}
                  />
                  {flightsim.includedWithSim && (
                    <GrayLabel text="Included with the sim" />
                  )}
                </>
              }
              details={[flightsim.note]}
            />
          ))}
        </Section>

        {addon.links.length > 0 && (
          <Section title="Links">
            {addon.links.map((link, index) => (
              <AddonLinkRow
                key={index}
                link={link}
                kindLabel={labelOf(ADDON_LINK_KINDS, link.kind)}
              />
            ))}
          </Section>
        )}

        {hasRelations && (
          <Section title="Related addons">
            {addon.relations.map((relation) => (
              <Row
                key={`out-${relation.kind}-${relation.addonId}`}
                caption={labelOf(ADDON_RELATION_KINDS, relation.kind)}
                title={
                  <EntryLink href={`/addon/${relation.addonId}`}>
                    {relation.addonName}
                  </EntryLink>
                }
                details={[]}
              />
            ))}
            {addon.incomingRelations.map((relation) => (
              <Row
                key={`in-${relation.kind}-${relation.addonId}`}
                caption={INCOMING_RELATION_LABELS[relation.kind]}
                title={
                  <EntryLink href={`/addon/${relation.addonId}`}>
                    {relation.addonName}
                  </EntryLink>
                }
                details={[]}
              />
            ))}
          </Section>
        )}
      </div>

      {addon.pictureCount > 0 ? (
        <Suspense fallback={<CatalogPicturesSkeleton />}>
          <CatalogPictures
            baseFilter={{ addonId: addon.id }}
            // The addon fixes its aircraft types.
            fields={pictureFilterFields.filter(
              (field) => field !== 'aircraftTypeDesignators',
            )}
            flightsims={flightsims}
          />
        </Suspense>
      ) : (
        <>
          <h2 className="text-lg font-bold mt-2">Pictures</h2>
          <p className="text-sp-gray-500 dark:text-sp-gray-400">
            No pictures with this addon yet.
          </p>
        </>
      )}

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
