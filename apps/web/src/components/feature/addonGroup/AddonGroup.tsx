'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  EntryMoreMenu,
  Fact,
  formatDay,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { AddonLinkTable } from '@/components/feature/data/AddonLinkTable';
import { EntryAddonTable } from '@/components/feature/data/AddonTables';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import AddonGroupForm from '@/components/feature/moderation/database/AddonGroupForm';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { ADDON_GROUP_KINDS, ADDON_PRICING } from '@/schemas/catalog.schema';
import type { AddonGroupDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';
import type { AddonIndexRow } from '@/services/data/data.service';

/*
 * Addon group page: header with the most liked picture, tables of its addons
 * and links, then the pictures of its addons.
 */
const AddonGroup = ({
  group,
  addons,
  summary,
  pictures,
  flightsims,
}: {
  group: AddonGroupDetails;
  addons: AddonIndexRow[];
  summary: PictureSummary;
  pictures: EntryPicturesData;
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

      <EntryAddonTable addons={addons} />
      <AddonLinkTable links={group.links} />

      <EntryPictures
        summary={summary}
        pictures={pictures}
        flightsims={flightsims}
        emptyText="No pictures with addons of this group yet."
      />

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
