'use client';

import {
  CodeValue,
  CommaList,
  EntryLink,
  Fact,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { DataTable } from '@/components/feature/data/DataTable';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type {
  AirframeDetails,
  PicturedEntry,
  PictureSummary,
} from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';

/* Entries of a kind the airframe was pictured with. */
const PicturedTable = ({
  title,
  label,
  entries,
  hrefBase,
}: {
  title: string;
  // Column title of the entries
  label: string;
  entries: PicturedEntry[];
  hrefBase: string;
}) => (
  <DataTable
    title={title}
    rows={entries}
    rowKey={({ id }) => id}
    columns={[
      {
        label,
        cell: ({ id, name }) => (
          <EntryLink href={`${hrefBase}/${id}`}>{name}</EntryLink>
        ),
      },
      {
        label: 'Pictures',
        cell: ({ pictureCount }) => formatNumber(pictureCount),
        numeric: true,
      },
    ]}
  />
);

/*
 * Airframe page: header with its most liked picture, tables of the airlines and
 * addons it was pictured with, then its pictures.
 */
const Airframe = ({
  airframe,
  summary,
  pictures,
  flightsims,
}: {
  airframe: AirframeDetails;
  summary: PictureSummary;
  pictures: EntryPicturesData;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader title={airframe.registration} featured={summary.featured}>
      {airframe.designators.length > 0 && (
        <Fact
          label={
            airframe.designators.length === 1
              ? 'Aircraft type'
              : 'Aircraft types'
          }
        >
          <CommaList
            items={airframe.designators}
            itemKey={(designator) => designator}
          >
            {(designator) => <CodeValue>{designator}</CodeValue>}
          </CommaList>
        </Fact>
      )}
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <PicturedTable
      title="Airlines"
      label="Airline"
      entries={airframe.airlines}
      hrefBase="/airline"
    />
    <PicturedTable
      title="Aircraft"
      label="Aircraft"
      entries={airframe.aircraft}
      hrefBase="/addon"
    />
    <PicturedTable
      title="Addons"
      label="Addon"
      entries={airframe.addons}
      hrefBase="/addon"
    />

    <EntryPictures
      summary={summary}
      pictures={pictures}
      flightsims={flightsims}
      emptyText="No pictures with this airframe yet."
    />
  </div>
);

export default Airframe;
