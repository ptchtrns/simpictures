'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import BlockElement from '@/components/common/BlockElement';
import {
  EntryLink,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  Row,
  Section,
  labelOf,
  linkHost,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import DatabaseFormModal from '@/components/feature/moderation/database/DatabaseFormModal';
import DeveloperForm from '@/components/feature/moderation/database/DeveloperForm';
import {
  ADDON_DEVELOPER_ROLES,
  ADDON_TYPES,
  DEVELOPER_LINK_KINDS,
  DEVELOPER_TYPES,
  type AddonType,
} from '@/schemas/catalog.schema';
import type { DeveloperDetails } from '@/db/queries/data';

type DeveloperAddon = DeveloperDetails['addons'][number];

// Addons grouped by their first type in ADDON_TYPES order.
const groupByType = (addons: DeveloperAddon[]) =>
  ADDON_TYPES.map(({ value }) => ({
    type: value,
    addons: addons.filter(
      (addon) =>
        ADDON_TYPES.find(({ value: type }) =>
          (addon.types as AddonType[]).includes(type),
        )?.value === value,
    ),
  })).filter((group) => group.addons.length > 0);

/* Developer page with its links and addons by type. */
const Developer = ({ developer }: { developer: DeveloperDetails }) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="p-6">
        <div className="flex items-start gap-4">
          <div className="grow min-w-0">
            <h1 className="text-3xl font-bold break-words">{developer.name}</h1>
            {developer.legalName && developer.legalName !== developer.name && (
              <span className={`block mt-1 ${mutedText}`}>
                {developer.legalName}
              </span>
            )}
            {developer.type && (
              <div className="mt-2">
                <GrayLabel text={labelOf(DEVELOPER_TYPES, developer.type)} />
              </div>
            )}
          </div>
          <EntryMoreMenu
            entryLabel="developer"
            entryId={developer.id}
            onEdit={() => setEditing(true)}
          />
        </div>

        <div className="mt-6">
          {developer.shortName && (
            <Fact label="Short name">{developer.shortName}</Fact>
          )}
          <Fact label="Addons">{developer.addons.length}</Fact>
          <Fact label="Pictures">{developer.pictureCount}</Fact>
          {developer.flightsims.length > 0 && (
            <Fact label="Flight simulators made">
              {developer.flightsims.map(({ name }) => name).join(', ')}
            </Fact>
          )}
        </div>
      </BlockElement>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {developer.links.length > 0 && (
          <Section title="Links">
            {developer.links.map((link, index) => (
              <Row
                key={index}
                caption={labelOf(DEVELOPER_LINK_KINDS, link.kind)}
                title={
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="underline underline-offset-2"
                  >
                    {linkHost(link.url)}
                  </a>
                }
                details={[]}
              />
            ))}
          </Section>
        )}

        {developer.names.length > 0 && (
          <Section title="Other names">
            {developer.names.map((name, index) => (
              <Row
                key={index}
                caption={name.kind === 'legal' ? 'Legal name' : undefined}
                title={name.name}
                details={[]}
              />
            ))}
          </Section>
        )}

        {groupByType(developer.addons).map((group) => (
          <Section key={group.type} title={labelOf(ADDON_TYPES, group.type)}>
            {group.addons.map((addon) => (
              <Row
                key={addon.id}
                caption={
                  addon.role === 'main'
                    ? undefined
                    : labelOf(ADDON_DEVELOPER_ROLES, addon.role)
                }
                title={
                  <EntryLink href={`/addon/${addon.id}`}>
                    {addon.name}
                  </EntryLink>
                }
                labels={addon.types
                  .filter((type) => type !== group.type)
                  .map((type) => (
                    <GrayLabel key={type} text={labelOf(ADDON_TYPES, type)} />
                  ))}
                details={[]}
              />
            ))}
          </Section>
        ))}
      </div>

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
