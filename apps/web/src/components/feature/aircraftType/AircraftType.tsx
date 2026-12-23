'use client';

import {
  EntryMoreMenu,
  Fact,
  GrayLabel,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { EntryAddonTable } from '@/components/feature/data/AddonTables';
import { DataTable } from '@/components/feature/data/DataTable';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  AIRCRAFT_CLASSES,
  ENGINE_TYPES,
  FAA_WEIGHT_CLASSES,
  FIXED_WING_TYPES,
  WAKE_TURBULENCE_CATEGORIES,
} from '@/schemas/catalog.schema';
import { aircraftTypeName } from '@/lib/utils/aircraftTypeName';
import type { AircraftTypeDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';
import type { AddonIndexRow } from '@/services/data/data.service';

// Model names by manufacturer.
const modelsByManufacturer = (type: AircraftTypeDetails) => {
  const models = new Map<string, string[]>();
  type.models.forEach(({ manufacturer, model }) =>
    models.set(manufacturer, [...(models.get(manufacturer) ?? []), model]),
  );
  return [...models];
};

const ModelTable = ({ type }: { type: AircraftTypeDetails }) => (
  <DataTable
    title="Models"
    rows={modelsByManufacturer(type)}
    rowKey={([manufacturer]) => manufacturer}
    columns={[
      { label: 'Manufacturer', cell: ([manufacturer]) => manufacturer },
      { label: 'Models', cell: ([, models]) => models.join(', ') },
    ]}
  />
);

const AircraftTypeFacts = ({ type }: { type: AircraftTypeDetails }) => {
  const engines = [
    type.engineCount,
    type.engineType && labelOf(ENGINE_TYPES, type.engineType).toLowerCase(),
    type.enginesCoupled && '(coupled)',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {type.class && (
        <Fact label="Class">{labelOf(AIRCRAFT_CLASSES, type.class)}</Fact>
      )}
      {type.fixedWingType && (
        <Fact label="Type">
          {labelOf(FIXED_WING_TYPES, type.fixedWingType)}
        </Fact>
      )}
      {engines && <Fact label="Engines">{engines}</Fact>}
      {type.wtc.length > 0 && (
        <Fact label="Wake category">
          {type.wtc
            .map((category) => labelOf(WAKE_TURBULENCE_CATEGORIES, category))
            .join(', ')}
        </Fact>
      )}
      {type.weightClass && (
        <Fact label="FAA weight class">
          {labelOf(FAA_WEIGHT_CLASSES, type.weightClass)}
          {type.weightClassPlus && '+'}
        </Fact>
      )}
    </>
  );
};

/*
 * Aircraft type page: header with its most liked picture and facts, tables of
 * its models and addons, then its pictures.
 */
const AircraftType = ({
  type,
  addons,
  summary,
  pictures,
  flightsims,
}: {
  type: AircraftTypeDetails;
  addons: AddonIndexRow[];
  summary: PictureSummary;
  pictures: EntryPicturesData;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={type.designator}
      subtitle={aircraftTypeName(type.designator, type.models)}
      labels={type.withdrawnAt && <GrayLabel text="Withdrawn" />}
      featured={summary.featured}
      menu={<EntryMoreMenu entryLabel="aircraft type" entryId={type.id} />}
    >
      <AircraftTypeFacts type={type} />
      <Fact label="Addons">{formatNumber(addons.length)}</Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <ModelTable type={type} />
    <EntryAddonTable addons={addons} />

    <EntryPictures
      summary={summary}
      pictures={pictures}
      flightsims={flightsims}
      emptyText="No pictures with this aircraft type yet."
    />
  </div>
);

export default AircraftType;
