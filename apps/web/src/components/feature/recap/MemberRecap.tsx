import { Fragment, type ReactNode } from 'react';
import {
  faCrown,
  faFlag,
  faHeart,
  faPlaneUp,
  faRightToBracket,
  faUpload,
} from '@fortawesome/free-solid-svg-icons';

import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
import { EntryLink } from '@/components/feature/catalog/EntryBlocks';
import PictureLink from '@/components/feature/picture/PictureLink';
import type { MemberFirstRow, RecapEntryKind } from '@/db/queries/recap';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import { formatCount, formatNumber } from '@/lib/utils/entryFormat';
import getCountryName from '@/lib/utils/getCountryName';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  getMemberRecap,
  type MemberRecap as MemberRecapData,
} from '@/services/recap.service';
import {
  heroTitle,
  HeroStat,
  HeroStats,
  MemberName,
  mutedText,
  RecapBars,
  RecapHero,
  RecapPanel,
  RecapPictures,
} from './RecapBlocks';

const EARTH_CIRCUMFERENCE_NM = 21639;

// Names listed for each kind of first
const MAX_FIRSTS = 8;

const aroundEarth = (distance: number) => {
  const laps = distance / EARTH_CIRCUMFERENCE_NM;
  return laps >= 1
    ? `${laps.toFixed(1)} times around the Earth`
    : `${Math.round(laps * 100)}% of the way around the Earth`;
};

const placeOf = (place: number, total: number) =>
  `#${place} of ${formatCount(total, 'contributor')}`;

const monthName = (month: number) =>
  new Date(Date.UTC(2000, month - 1)).toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  });

type Entry = { kind: RecapEntryKind; key: string; name: string };

const entryName = ({ kind, name }: Entry) =>
  kind === 'country'
    ? `${countryCodeToEmoji(name)} ${getCountryName(name)}`
    : name;

// Registrations have a page only from the second picture on
const ENTRY_PATHS: Record<Exclude<RecapEntryKind, 'registration'>, string> = {
  airport: '/airport',
  country: '/country',
  airline: '/airline',
  aircraft_type: '/aircraft-type',
};

const entryHref = (
  kind: Exclude<RecapEntryKind, 'registration'>,
  key: string,
) => `${ENTRY_PATHS[kind]}/${key}`;

const FIRST_KINDS: { kind: RecapEntryKind; one: string; many: string }[] = [
  { kind: 'registration', one: 'registration', many: 'registrations' },
  { kind: 'aircraft_type', one: 'aircraft type', many: 'aircraft types' },
  { kind: 'airline', one: 'airline', many: 'airlines' },
  { kind: 'airport', one: 'airport', many: 'airports' },
  { kind: 'country', one: 'country', many: 'countries' },
];

const FirstLink = ({ first }: { first: MemberFirstRow }) =>
  first.kind === 'registration' ? (
    <PictureLink
      href={`/picture/${first.pictureId}`}
      className="hover:link-underline"
    >
      {first.name}
    </PictureLink>
  ) : (
    <EntryLink
      href={entryHref(first.kind, first.key)}
      title={first.kind === 'airport' ? first.name : undefined}
    >
      {first.kind === 'airport' ? first.key : entryName(first)}
    </EntryLink>
  );

/* What the member brought to the site, with the names linked. */
const Firsts = ({ firsts }: { firsts: MemberFirstRow[] }) => (
  <ul className="flex flex-col gap-6">
    {FIRST_KINDS.map(({ kind, one, many }) => {
      const ofKind = firsts.filter((first) => first.kind === kind);
      if (ofKind.length === 0) return null;
      const more = ofKind.length - MAX_FIRSTS;
      return (
        <li key={kind} className="list-none">
          <span className="text-4xl font-black text-sp-blue-400">
            {formatNumber(ofKind.length)}
          </span>{' '}
          <span className="text-xl font-extrabold">
            {ofKind.length === 1 ? one : many}
          </span>
          <p className={mutedText}>
            {ofKind.slice(0, MAX_FIRSTS).map((first, index) => (
              <Fragment key={first.key}>
                {index > 0 && ', '}
                <FirstLink first={first} />
              </Fragment>
            ))}
            {more > 0 && ` and ${formatNumber(more)} more`}
          </p>
        </li>
      );
    })}
  </ul>
);

const Tile = ({
  emoji,
  label,
  hint,
  children,
}: {
  emoji: string;
  label: string;
  hint: ReactNode;
  children: ReactNode;
}) => (
  <BlockElement className="flex flex-col gap-1 p-6">
    <span className={mutedText}>
      <span aria-hidden="true">{emoji}</span> {label}
    </span>
    <span className="text-2xl font-black break-words">{children}</span>
    <span className={mutedText}>{hint}</span>
  </BlockElement>
);

const Tiles = ({
  recap: {
    standing,
    longestFlight,
    style,
    likes: { topFan },
    favoriteAircraft,
    favoriteAirline,
    busiestMonth,
  },
}: {
  recap: MemberRecapData;
}) => (
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {style && (
      <Tile
        emoji="🎨"
        label="your style"
        hint={`${formatNumber(style.pictureCount)} of ${formatCount(standing.pictureCount, 'picture')} ${style.subject}`}
      >
        {style.name}
      </Tile>
    )}
    {longestFlight && (
      <Tile
        emoji="🛫"
        label="longest flight"
        hint={`${formatNumber(longestFlight.distance)}nm`}
      >
        <PictureLink
          href={`/picture/${longestFlight.pictureId}`}
          className="hover:link-underline"
        >
          {longestFlight.departure} to {longestFlight.arrival}
        </PictureLink>
      </Tile>
    )}
    {topFan && (
      <Tile
        emoji="🫶"
        label="biggest fan"
        hint={`liked ${formatNumber(topFan.likeCount)} of your pictures`}
      >
        <MemberName member={topFan} />
      </Tile>
    )}
    {favoriteAircraft && (
      <Tile
        emoji="✈️"
        label="favorite aircraft"
        hint={formatCount(favoriteAircraft.pictureCount, 'picture')}
      >
        <EntryLink href={entryHref('aircraft_type', favoriteAircraft.key)}>
          {favoriteAircraft.name}
        </EntryLink>
      </Tile>
    )}
    {favoriteAirline && (
      <Tile
        emoji="🎫"
        label="favorite airline"
        hint={formatCount(favoriteAirline.pictureCount, 'picture')}
      >
        <EntryLink href={entryHref('airline', favoriteAirline.key)}>
          {favoriteAirline.name}
        </EntryLink>
      </Tile>
    )}
    {busiestMonth && (
      <Tile
        emoji="📅"
        label="busiest month"
        hint={formatCount(busiestMonth.pictureCount, 'picture')}
      >
        {monthName(busiestMonth.month)}
      </Tile>
    )}
  </div>
);

/* Shown instead of the numbers when there are none for the visitor. */
const RecapPrompt = ({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) => (
  <BlockElement className="flex flex-col items-center gap-4 p-8 sm:p-10 text-center">
    <h2>{title}</h2>
    <p className={mutedText}>{text}</p>
    {children}
  </BlockElement>
);

/* The year of the signed-in member. */
const MemberRecap = async ({ year }: { year: number }) => {
  const user = await getSessionUser();
  if (!user)
    return (
      <RecapPrompt
        title={`How was your ${year}?`}
        text="Log in to see the registrations you contributed, where you dominated and who your biggest fan is."
      >
        <Button
          icon={faRightToBracket}
          href="/auth"
          variant="blue"
          text="Log in"
        />
      </RecapPrompt>
    );

  const recap = await getMemberRecap(year, user.id);
  if (!recap)
    return (
      <RecapPrompt
        title={`No pictures in ${year}`}
        text="Your own recap appears here once a picture of yours is published in the year."
      >
        <Button
          icon={faUpload}
          href="/upload"
          variant="blue"
          text="Upload a picture"
        />
      </RecapPrompt>
    );

  const { standing, flights, visits, likes, dominated, firsts, pictures } =
    recap;
  return (
    <>
      <RecapHero
        icon={faPlaneUp}
        title={<h2 className={heroTitle}>Your {year}</h2>}
        text={user.username}
      >
        <HeroStats>
          <HeroStat
            emoji="📸"
            label="pictures"
            hint={placeOf(standing.picturePlace, standing.contributorCount)}
          >
            {formatNumber(standing.pictureCount)}
          </HeroStat>
          <HeroStat
            emoji="🏷️"
            label="registrations"
            hint={placeOf(
              standing.registrationPlace,
              standing.contributorCount,
            )}
          >
            {formatNumber(standing.registrationCount)}
          </HeroStat>
          <HeroStat emoji="❤️" label="likes received">
            {formatNumber(likes.likeCount)}
          </HeroStat>
          <HeroStat emoji="🛬" label="airports">
            {formatNumber(visits.airportCount)}
          </HeroStat>
          <HeroStat emoji="🌍" label="countries">
            {formatNumber(visits.countryCount)}
          </HeroStat>
        </HeroStats>
        {flights.totalDistance > 0 && (
          <HeroStats>
            <HeroStat
              emoji="📏"
              label="distance flown"
              hint={aroundEarth(flights.totalDistance)}
            >
              {formatNumber(flights.totalDistance)}nm
            </HeroStat>
            {flights.totalMinutes >= 60 && (
              <HeroStat emoji="⏱️" label="in the air">
                {formatNumber(Math.floor(flights.totalMinutes / 60))}h
              </HeroStat>
            )}
          </HeroStats>
        )}
      </RecapHero>

      <Tiles recap={recap} />

      {dominated.length > 0 && (
        <RecapPanel
          year={year}
          icon={faCrown}
          title="Where You Dominated"
          text="You published more pictures of these than anyone else."
        >
          <RecapBars
            bars={dominated.map((entry) => ({
              key: `${entry.kind}-${entry.key}`,
              label: entryName(entry),
              href: entryHref(
                entry.kind as Exclude<RecapEntryKind, 'registration'>,
                entry.key,
              ),
              share: entry.pictureCount / entry.totalCount,
              value: `${formatNumber(entry.pictureCount)} of ${formatCount(entry.totalCount, 'picture')}`,
            }))}
          />
        </RecapPanel>
      )}

      {firsts.length > 0 && (
        <RecapPanel
          year={year}
          icon={faFlag}
          title="First on SimPictures"
          text="Nobody had published a picture of these before you."
        >
          <Firsts firsts={firsts} />
        </RecapPanel>
      )}

      {pictures.length > 0 && (
        <RecapPanel
          year={year}
          icon={faHeart}
          title="Your Most Liked Pictures"
          wide
        >
          <RecapPictures pictures={pictures} />
        </RecapPanel>
      )}
    </>
  );
};

export default MemberRecap;
