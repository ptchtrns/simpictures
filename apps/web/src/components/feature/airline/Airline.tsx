'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { generatePictureUrl } from '@simpictures/shared';

import BlockElement from '@/components/common/BlockElement';
import { LabelDiv } from '@/components/common/Label';
import {
  EntryMoreMenu,
  Fact,
  formatCount,
  formatNumber,
  grayLabel,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import AirlineFormModal from '@/components/feature/moderation/database/AirlineFormModal';
import CatalogPictures, {
  CatalogPicturesSkeleton,
} from '@/components/feature/picture/CatalogPictures';
import PictureLink from '@/components/feature/picture/PictureLink';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import { AIRLINE_TYPES } from '@/schemas/catalog.schema';
import type { AirlineDetails, AirlinePictureSummary } from '@/db/queries/data';
import AirlineHistory, {
  AirlineLink,
  airlinePageLink,
  airlineCodes,
  type AirlineCode,
} from './AirlineHistory';

/* Main code of its kind with its callsign, shown big next to the name. */
const CodeTile = ({ code }: { code: AirlineCode }) => (
  <BlockElement
    bgVariant="alternative"
    className="px-4 py-3 flex flex-col gap-0.5 min-w-28 max-w-full"
  >
    <span className="text-2xl font-bold leading-snug">{code.code}</span>
    {code.callsign && (
      <span className="font-bold break-words">{code.callsign}</span>
    )}
    <span className={mutedText}>{code.kind} code</span>
    {code.note && (
      <span className={`${mutedText} break-words`}>{code.note}</span>
    )}
  </BlockElement>
);

/*
 * The first current code of each kind is its main one, as the query sorts
 * primary codes first. Other current codes are listed under the tiles.
 */
const splitCurrentCodes = (airline: AirlineDetails) => {
  const current = airlineCodes(airline).filter(
    (code) => code.status === 'current',
  );
  const main = (['IATA', 'ICAO'] as const).flatMap(
    (kind) => current.find((code) => code.kind === kind) ?? [],
  );
  return { main, other: current.filter((code) => !main.includes(code)) };
};

/* The airline's most liked picture across the top of the header. */
const FeaturedPicture = ({
  picture,
}: {
  picture: NonNullable<AirlinePictureSummary['featured']>;
}) => (
  <div className="relative aspect-video md:aspect-4/1 rounded-t-[11px] overflow-hidden">
    <Image
      fill
      unoptimized
      priority
      src={generatePictureUrl(picture.storageVersion, picture.image, 'full')}
      alt={`Picture by ${picture.username}`}
      className="object-cover"
      {...(picture.previewHash && {
        placeholder: 'blur',
        blurDataURL: blurHashToDataURL(picture.previewHash),
      })}
    />
    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent" />
    <PictureLink
      href={`/picture/${picture.id}`}
      className="absolute bottom-3 right-4 flex items-center gap-3 text-white hover:underline underline-offset-2"
    >
      <span>by {picture.username}</span>
      {picture.likeCount > 0 && (
        <span className="flex items-center gap-1.5">
          <FontAwesomeIcon icon={faHeart} />
          <span className="sr-only">Likes: </span>
          {formatNumber(picture.likeCount)}
        </span>
      )}
    </PictureLink>
  </div>
);

/* One line of picture totals under the name, the count links to the list. */
const PictureTotals = ({
  pictureCount,
  summary,
}: {
  pictureCount: number;
  summary: AirlinePictureSummary;
}) => (
  <p className={`mt-1 ${mutedText}`}>
    <a href="#pictures" className={airlinePageLink}>
      {formatCount(pictureCount, 'picture')}
    </a>{' '}
    by {formatCount(summary.contributorCount, 'contributor')}
    {summary.flightsimCount > 0 &&
      ` in ${formatCount(summary.flightsimCount, 'simulator')}`}
  </p>
);

/*
 * Airline page: header with its most liked picture, codes and totals, then
 * its history and pictures.
 */
const Airline = ({
  airline,
  summary,
  flightsims,
}: {
  airline: AirlineDetails;
  summary: AirlinePictureSummary;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const codes = splitCurrentCodes(airline);

  return (
    <div className="flex flex-col gap-4">
      <BlockElement>
        {summary.featured && <FeaturedPicture picture={summary.featured} />}
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="grow min-w-0 flex flex-col lg:flex-row lg:items-start gap-6">
              <div className="grow min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="text-3xl font-bold break-words">
                    {airline.name}
                  </h1>
                  {airline.ceasedYear && (
                    <LabelDiv text="Ceased" className={`${grayLabel} mb-0`} />
                  )}
                </div>
                {airline.legalName && airline.legalName !== airline.name && (
                  <span className={`block mt-1 ${mutedText}`}>
                    {airline.legalName}
                  </span>
                )}
                {airline.pictureCount > 0 && (
                  <PictureTotals
                    pictureCount={airline.pictureCount}
                    summary={summary}
                  />
                )}
                <div className="mt-4">
                  {airline.type && (
                    <Fact label="Type">
                      {labelOf(AIRLINE_TYPES, airline.type)}
                    </Fact>
                  )}
                  {airline.country && (
                    <Fact label="Country">
                      <span aria-hidden="true">
                        {countryCodeToEmoji(airline.country)}
                      </span>{' '}
                      {getCountryName(airline.country)}
                    </Fact>
                  )}
                  {airline.foundedYear && (
                    <Fact label="Founded">{airline.foundedYear}</Fact>
                  )}
                  {airline.ceasedYear && (
                    <Fact label="Ceased">{airline.ceasedYear}</Fact>
                  )}
                  {airline.parentId && airline.parentName && (
                    <Fact label="Part of">
                      <AirlineLink
                        id={airline.parentId}
                        name={airline.parentName}
                      />
                    </Fact>
                  )}
                  {airline.subsidiaries.length > 0 && (
                    <Fact label="Subsidiaries">
                      {airline.subsidiaries.map((subsidiary, index) => (
                        <span key={subsidiary.id}>
                          {index > 0 && ', '}
                          <AirlineLink
                            id={subsidiary.id}
                            name={subsidiary.name}
                          />
                          {subsidiary.ceasedYear && (
                            <span className={mutedText}>
                              {' '}
                              (ceased {subsidiary.ceasedYear})
                            </span>
                          )}
                        </span>
                      ))}
                    </Fact>
                  )}
                </div>
              </div>
              {codes.main.length > 0 && (
                <div className="flex flex-col gap-2 lg:items-end lg:max-w-1/2">
                  <div className="flex flex-wrap gap-2 md:gap-4 lg:justify-end">
                    {codes.main.map((code) => (
                      <CodeTile key={`${code.kind}-${code.code}`} code={code} />
                    ))}
                  </div>
                  {codes.other.length > 0 && (
                    <div className="lg:text-right">
                      <span className={mutedText}>Also in use: </span>
                      {codes.other.map((code, index) => (
                        <span key={`${code.kind}-${code.code}`}>
                          {index > 0 && ', '}
                          <span className="font-bold">{code.code}</span>{' '}
                          <span className={mutedText}>
                            (
                            {[`${code.kind} code`, code.callsign, code.note]
                              .filter(Boolean)
                              .join(', ')}
                            )
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <EntryMoreMenu
              entryLabel="airline"
              reportTarget="airline"
              entryId={airline.id}
              onEdit={() => setEditing(true)}
            />
          </div>
        </div>
      </BlockElement>

      <AirlineHistory airline={airline} />

      <section id="pictures" className="flex flex-col gap-4 scroll-mt-24">
        {airline.pictureCount > 0 ? (
          <Suspense fallback={<CatalogPicturesSkeleton />}>
            <CatalogPictures
              baseFilter={{ airlineIds: [airline.id] }}
              flightsims={flightsims}
            />
          </Suspense>
        ) : (
          <>
            <h2 className="text-lg font-bold mt-2">Pictures</h2>
            <p className={mutedText}>No pictures with this airline yet.</p>
          </>
        )}
      </section>

      <AirlineFormModal
        isOpen={editing}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          router.refresh();
        }}
        airlineId={airline.id}
      />
    </div>
  );
};

export default Airline;
