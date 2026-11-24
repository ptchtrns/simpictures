'use client';

import { InnerAddonsSection } from '@/components/feature/catalog/AddonsSection';
import {
  EntryMoreMenu,
  ExpandableSections,
  Fact,
  GrayLabel,
  InnerLineSection,
  LineItem,
  LineRow,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  AIRCRAFT_CLASSES,
  ENGINE_TYPES,
  FAA_WEIGHT_CLASSES,
  FIXED_WING_TYPES,
  WAKE_TURBULENCE_CATEGORIES,
} from '@/schemas/catalog.schema';
import type { AircraftTypeDetails, PictureSummary } from '@/db/queries/data';

// Model names by manufacturer.
const modelsByManufacturer = (type: AircraftTypeDetails) => {
  const models = new Map<string, string[]>();
  type.models.forEach(({ manufacturer, model }) =>
    models.set(manufacturer, [...(models.get(manufacturer) ?? []), model]),
  );
  return [...models];
};

/* Models and addons, collapsed until opened. */
const AircraftTypeSections = ({ type }: { type: AircraftTypeDetails }) => {
  if (type.models.length === 0 && type.addons.length === 0) return null;

  return (
    <ExpandableSections label="models and addons">
      {type.models.length > 0 && (
        <InnerLineSection title="Models">
          {modelsByManufacturer(type).map(([manufacturer, models]) => (
            <LineRow key={manufacturer} caption={manufacturer} columns>
              {models.map((model) => (
                <LineItem key={model}>{model}</LineItem>
              ))}
            </LineRow>
          ))}
        </InnerLineSection>
      )}
      <InnerAddonsSection addons={type.addons} />
    </ExpandableSections>
  );
};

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
 * Aircraft type page: header with its most liked picture, facts, models
 * and addons, then its pictures.
 */
const AircraftType = ({
  type,
  summary,
  flightsims,
}: {
  type: AircraftTypeDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={type.designator}
      labels={type.withdrawnAt && <GrayLabel text="Withdrawn" />}
      featured={summary.featured}
      menu={<EntryMoreMenu entryLabel="aircraft type" entryId={type.id} />}
      footer={<AircraftTypeSections type={type} />}
    >
      <AircraftTypeFacts type={type} />
      <Fact label="Addons">{formatNumber(type.addons.length)}</Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryPictures
      summary={summary}
      baseFilter={{ aircraftTypeDesignators: [type.designator] }}
      flightsims={flightsims}
      emptyText="No pictures with this aircraft type yet."
    />
  </div>
);

export default AircraftType;
