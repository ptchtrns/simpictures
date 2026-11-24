'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import AddonsSection from '@/components/feature/catalog/AddonsSection';
import {
  EntryMoreMenu,
  ExternalLink,
  Fact,
  formatNumber,
  labelOf,
  type FactListData,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import DeveloperForm from '@/components/feature/moderation/database/DeveloperForm';
import {
  ADDON_DEVELOPER_ROLES,
  DEVELOPER_LINK_KINDS,
  DEVELOPER_NAME_KINDS,
  DEVELOPER_TYPES,
} from '@/schemas/catalog.schema';
import type { DeveloperDetails, PictureSummary } from '@/db/queries/data';

const linkList = (developer: DeveloperDetails): FactListData => ({
  title: 'Links',
  items: developer.links.map(({ kind, url }) => ({
    label: labelOf(DEVELOPER_LINK_KINDS, kind),
    content: <ExternalLink url={url} />,
  })),
});

const nameList = (developer: DeveloperDetails): FactListData => ({
  title: 'Other names',
  items: developer.names.map(({ kind, name }) => ({
    label: labelOf(DEVELOPER_NAME_KINDS, kind),
    content: name,
  })),
});

/*
 * Developer page: header with the most liked picture, facts, links and other
 * names, then the addons by type.
 */
const Developer = ({
  developer,
  summary,
}: {
  developer: DeveloperDetails;
  summary: PictureSummary;
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <EntryHeader
        title={developer.name}
        subtitle={developer.legalName !== developer.name && developer.legalName}
        featured={summary.featured}
        menu={
          <EntryMoreMenu
            entryLabel="developer"
            entryId={developer.id}
            onEdit={() => setEditing(true)}
          />
        }
        lists={[linkList(developer), nameList(developer)]}
      >
        {developer.type && (
          <Fact label="Type">{labelOf(DEVELOPER_TYPES, developer.type)}</Fact>
        )}
        {developer.shortName && (
          <Fact label="Short name">{developer.shortName}</Fact>
        )}
        {developer.flightsims.length > 0 && (
          <Fact label="Flight simulators made">
            {developer.flightsims.map(({ name }) => name).join(', ')}
          </Fact>
        )}
        <Fact label="Addons">{formatNumber(developer.addons.length)}</Fact>
        <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
      </EntryHeader>

      <AddonsSection
        addons={developer.addons.map(({ role, ...addon }) => ({
          ...addon,
          note:
            role === 'main' ? undefined : labelOf(ADDON_DEVELOPER_ROLES, role),
        }))}
      />

      <DatabaseFormModal<DeveloperDetails>
        isOpen={editing}
        onClose={() => setEditing(false)}
        label="Edit developer"
        queryKey={['moderation', 'developer', developer.id]}
        detailsUrl={`/api/v1/moderation/database/developers/${developer.id}`}
        entryId={developer.id}
        renderEdit={(details) => (
          <DeveloperForm
            developer={details}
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

export default Developer;
