'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  EntryMoreMenu,
  Fact,
  addonLinkList,
  formatDay,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import AddonsSection from '@/components/feature/catalog/AddonsSection';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import AddonGroupForm from '@/components/feature/moderation/database/AddonGroupForm';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { ADDON_GROUP_KINDS, ADDON_PRICING } from '@/schemas/catalog.schema';
import type { AddonGroupDetails, PictureSummary } from '@/db/queries/data';

/*
 * Addon group page: header with the most liked picture and links, then its
 * addons.
 */
const AddonGroup = ({
  group,
  summary,
  flightsims,
}: {
  group: AddonGroupDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <EntryHeader
        title={group.name}
        subtitle={
          group.description && (
            <p className="whitespace-pre-line">{group.description}</p>
          )
        }
        featured={summary.featured}
        menu={
          <EntryMoreMenu
            entryLabel="group"
            entryId={group.id}
            onEdit={() => setEditing(true)}
          />
        }
        lists={[addonLinkList(group.links)]}
      >
        <Fact label="Kind">{labelOf(ADDON_GROUP_KINDS, group.kind)}</Fact>
        {group.pricing && (
          <Fact label="Pricing">{labelOf(ADDON_PRICING, group.pricing)}</Fact>
        )}
        {group.releaseDate && (
          <Fact label="Released">{formatDay(group.releaseDate)}</Fact>
        )}
        <Fact label="Addons">{formatNumber(group.addons.length)}</Fact>
        <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
      </EntryHeader>

      <AddonsSection addons={group.addons} />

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
