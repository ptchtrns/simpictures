'use client';

import AirlineLink from '@/components/feature/airline/AirlineLink';
import { InnerAddonsSection } from '@/components/feature/catalog/AddonsSection';
import {
  CodeValue,
  ExpandableSections,
  Fact,
  InnerLineSection,
  LineItem,
  LineRow,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import PicturedSection from '@/components/feature/catalog/PicturedSection';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import type { CountryDetails, PictureSummary } from '@/db/queries/data';

const AirlinesSection = ({
  airlines,
}: {
  airlines: CountryDetails['airlines'];
}) => {
  const rows = [
    {
      caption: 'Active',
      airlines: airlines.filter(({ ceasedYear }) => !ceasedYear),
    },
    {
      caption: 'Ceased',
      airlines: airlines.filter(({ ceasedYear }) => ceasedYear),
    },
  ].filter((row) => row.airlines.length > 0);
  if (rows.length === 0) return null;

  return (
    <InnerLineSection title="Airlines">
      {rows.map((row) => (
        <LineRow key={row.caption} caption={row.caption} columns>
          {row.airlines.map(({ id, name }) => (
            <LineItem key={id}>
              <AirlineLink id={id} name={name} />
            </LineItem>
          ))}
        </LineRow>
      ))}
    </InnerLineSection>
  );
};

/* Airlines, airports and addons, collapsed until opened. */
const CountrySections = ({ country }: { country: CountryDetails }) => {
  const { airlines, picturedAirports, addonAirports, addons } = country;
  if (
    ![airlines, picturedAirports, addonAirports].some(
      ({ length }) => length > 0,
    )
  )
    return null;
  const picturedIds = new Set(picturedAirports.map(({ id }) => id));

  return (
    <ExpandableSections label="airlines, airports and addons">
      <AirlinesSection airlines={airlines} />
      <PicturedSection
        title="Airports"
        rows={[
          { caption: 'With pictures', entries: picturedAirports },
          {
            caption: 'With addons',
            entries: addonAirports.filter(({ id }) => !picturedIds.has(id)),
          },
        ]}
      />
      <InnerAddonsSection addons={addons} />
    </ExpandableSections>
  );
};

/*
 * Country page: header with its most liked picture, its airlines, airports and
 * their addons, then the pictures taken in it.
 */
const Country = ({
  country,
  summary,
  flightsims,
}: {
  country: CountryDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={country.name}
      labels={
        <span aria-hidden="true" className="text-3xl">
          {countryCodeToEmoji(country.code)}
        </span>
      }
      featured={summary.featured}
      footer={<CountrySections country={country} />}
    >
      <Fact label="Country code">
        <CodeValue>{country.code}</CodeValue>
      </Fact>
      <Fact label="Airlines">{formatNumber(country.airlines.length)}</Fact>
      <Fact label="Addons">{formatNumber(country.addons.length)}</Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryPictures
      summary={summary}
      baseFilter={{ country: country.code }}
      flightsims={flightsims}
      emptyText="No pictures taken in this country yet."
    />
  </div>
);

export default Country;
