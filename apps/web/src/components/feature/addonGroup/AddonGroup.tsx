'use client';

import { useState } from 'react';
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
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import AddonGroupForm from '@/components/feature/moderation/database/AddonGroupForm';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  ADDON_GROUP_KINDS,
  ADDON_LINK_KINDS,
  ADDON_PRICING,
  ADDON_TYPES,
} from '@/schemas/catalog.schema';
import type { AddonGroupDetails } from '@/db/queries/data';

/* Addon group page with its addons, and links for bundles. */
const AddonGroup = ({
  group,
  flightsims,
}: {
  group: AddonGroupDetails;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="p-6">
        <div className="flex items-start gap-4">
          <div className="grow min-w-0">
            <h1 className="text-3xl font-bold break-words">{group.name}</h1>
            <div className="flex flex-wrap gap-1 mt-2">
              <GrayLabel text={labelOf(ADDON_GROUP_KINDS, group.kind)} />
              {group.pricing && (
                <GrayLabel text={labelOf(ADDON_PRICING, group.pricing)} />
              )}
            </div>
            {group.description && (
              <p className={`mt-3 whitespace-pre-line ${mutedText}`}>
                {group.description}
              </p>
            )}
          </div>
          <EntryMoreMenu
            entryLabel="group"
            entryId={group.id}
            onEdit={() => setEditing(true)}
          />
        </div>

        <div className="mt-6">
          <Fact label="Addons">{group.addons.length}</Fact>
          {group.releaseDate && (
            <Fact label="Release date">{formatDay(group.releaseDate)}</Fact>
          )}
        </div>
      </BlockElement>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Section title="Addons">
          {group.addons.length === 0 && (
            <li className={`list-none py-3 ${mutedText}`}>No addons yet.</li>
          )}
          {group.addons.map((addon) => (
            <Row
              key={addon.id}
              title={
                <EntryLink href={`/addon/${addon.id}`}>{addon.name}</EntryLink>
              }
              labels={addon.types.map((type) => (
                <GrayLabel key={type} text={labelOf(ADDON_TYPES, type)} />
              ))}
              details={[addon.developers.join(', ')]}
            />
          ))}
        </Section>

        {group.links.length > 0 && (
          <Section title="Links">
            {group.links.map((link, index) => (
              <AddonLinkRow
                key={index}
                link={link}
                kindLabel={labelOf(ADDON_LINK_KINDS, link.kind)}
              />
            ))}
          </Section>
        )}
      </div>

      <DatabaseFormModal<AddonGroupDetails>
        isOpen={editing}
        onClose={() => setEditing(false)}
        label="Edit group"
        queryKey={['moderation', 'addonGroup', group.id]}
        detailsUrl={`/api/v1/moderation/database/addon-groups/${group.id}`}
        entryId={group.id}
        renderEdit={(details) => (
          <AddonGroupForm
            group={details}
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

export default AddonGroup;
