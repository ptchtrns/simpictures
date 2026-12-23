'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  EntryMoreMenu,
  Fact,
  formatNumber,
  labelOf,
  linkHost,
  OpenLinkButton,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import EntryWarning from '@/components/feature/catalog/EntryWarning';
import { EntryDeveloperAddonTable } from '@/components/feature/data/AddonTables';
import { DataTable, DataTableGrid } from '@/components/feature/data/DataTable';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import DeveloperForm from '@/components/feature/moderation/database/DeveloperForm';
import {
  DEVELOPER_LINK_KINDS,
  DEVELOPER_NAME_KINDS,
  DEVELOPER_TYPES,
} from '@/schemas/catalog.schema';
import type { DeveloperDetails, PictureSummary } from '@/db/queries/data';
import type { DeveloperAddonRow } from '@/services/data/data.service';

/* Links by their site and kind, opened by a button like the addon links. */
const LinkTable = ({ links }: { links: DeveloperDetails['links'] }) => (
  <DataTable
    title="Links"
    compact
    rows={links}
    rowKey={(_, index) => index}
    columns={[
      { label: 'Link', cell: ({ url }) => linkHost(url) },
      {
        label: 'Type',
        cell: ({ kind }) => labelOf(DEVELOPER_LINK_KINDS, kind),
      },
      {
        label: 'Open',
        action: true,
        cell: ({ url }) => <OpenLinkButton url={url} />,
      },
    ]}
  />
);

const NameTable = ({ names }: { names: DeveloperDetails['names'] }) => (
  <DataTable
    title="Other names"
    compact
    rows={names}
    rowKey={(_, index) => index}
    columns={[
      { label: 'Name', cell: ({ name }) => name },
      {
        label: 'Type',
        cell: ({ kind }) => labelOf(DEVELOPER_NAME_KINDS, kind),
      },
    ]}
  />
);

/*
 * Developer page: header with the most liked picture and facts, then tables of
 * the addons, links and other names.
 */
const Developer = ({
  developer,
  addons,
  summary,
}: {
  developer: DeveloperDetails;
  addons: DeveloperAddonRow[];
  summary: PictureSummary;
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <EntryWarning />
      <EntryHeader
        title={developer.name}
        subtitle={developer.legalName !== developer.name && developer.legalName}
        featured={summary.featured}
        menu={
          <EntryMoreMenu
            entryLabel="developer"
            reportTarget="developer"
            entryId={developer.id}
            onEdit={() => setEditing(true)}
          />
        }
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

      <EntryDeveloperAddonTable addons={addons} />
      <DataTableGrid>
        <LinkTable links={developer.links} />
        <NameTable names={developer.names} />
      </DataTableGrid>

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
