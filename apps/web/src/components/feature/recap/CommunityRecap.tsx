import type { ReactNode } from 'react';
import {
  faClock,
  faGamepad,
  faHeart,
  faMedal,
  faPlane,
  faTicket,
} from '@fortawesome/free-solid-svg-icons';

import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import { formatNumber } from '@/lib/utils/entryFormat';
import getCountryName from '@/lib/utils/getCountryName';
import type { CommunityRecap as CommunityRecapData } from '@/services/recap.service';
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

const formatDuration = (minutes: number) =>
  `${Math.floor(minutes / 60)}h ${minutes % 60}min`;

type CountedEntry = {
  key: string;
  label: string;
  href: string;
  pictureCount: number;
};

// Bars relative to the first entry, which has the most pictures
const countBars = (entries: CountedEntry[]) =>
  entries.map(({ pictureCount, ...entry }) => ({
    ...entry,
    share: pictureCount / entries[0].pictureCount,
    value: formatNumber(pictureCount),
  }));

/* What everyone on SimPictures did in the year. */
const CommunityRecap = ({
  year,
  recap: {
    isOver,
    totals,
    flights,
    visits,
    aircraftTypes,
    airlines,
    flightsims,
    pictures,
    members,
  },
  action,
}: {
  year: number;
  recap: CommunityRecapData;
  // Next to the title
  action?: ReactNode;
}) => (
  <>
    <RecapHero
      icon={faClock}
      title={<h1 className={heroTitle}>{year} Recap</h1>}
      text={
        isOver
          ? 'What everyone on SimPictures did together.'
          : 'What everyone on SimPictures did together. The year is not over yet, so these numbers keep growing.'
      }
      action={action}
    >
      <HeroStats>
        <HeroStat emoji="📸" label="pictures">
          {formatNumber(totals.pictureCount)}
        </HeroStat>
        <HeroStat emoji="👤" label="new members">
          {formatNumber(totals.memberCount)}
        </HeroStat>
        <HeroStat emoji="🌍" label="from countries">
          {formatNumber(totals.memberCountryCount)}
        </HeroStat>
        <HeroStat emoji="💭" label="comments">
          {formatNumber(totals.commentCount)}
        </HeroStat>
        <HeroStat emoji="❤️" label="likes">
          {formatNumber(totals.likeCount)}
        </HeroStat>
      </HeroStats>
      {flights.flightCount > 0 && (
        <HeroStats>
          <HeroStat emoji="✈️" label="most flights in" compact>
            {visits.countries.map(({ code }) => (
              // Emojis need a color of their own, the gradient text has none
              <span
                key={code}
                role="img"
                aria-label={getCountryName(code)}
                title={getCountryName(code)}
                className="mr-2 text-white"
              >
                {countryCodeToEmoji(code)}
              </span>
            ))}
          </HeroStat>
          <HeroStat emoji="🛃" label="most popular airports" compact>
            {visits.airports.map(({ code }) => code).join(', ')}
          </HeroStat>
          <HeroStat emoji="⏱️" label="average flight time">
            {formatDuration(flights.averageMinutes)}
          </HeroStat>
          <HeroStat emoji="📏" label="average flight distance">
            {formatNumber(flights.averageDistance)}nm
          </HeroStat>
        </HeroStats>
      )}
    </RecapHero>

    {aircraftTypes.length > 0 && (
      <RecapPanel year={year} icon={faPlane} title="Most Flown Aircraft">
        <RecapBars
          bars={countBars(
            aircraftTypes.map(({ key, name, pictureCount }) => ({
              key,
              label: name,
              href: `/aircraft-type/${key}`,
              pictureCount,
            })),
          )}
        />
      </RecapPanel>
    )}

    {airlines.length > 0 && (
      <RecapPanel year={year} icon={faTicket} title="Most Flown Airlines">
        <RecapBars
          bars={countBars(
            airlines.map(({ key, name, pictureCount }) => ({
              key,
              label: name,
              href: `/airline/${key}`,
              pictureCount,
            })),
          )}
        />
      </RecapPanel>
    )}

    {flightsims.length > 0 && (
      <RecapPanel
        year={year}
        icon={faGamepad}
        title="Most Used Flight Simulators"
      >
        <RecapBars
          bars={countBars(
            flightsims.map(({ shortName, name, pictureCount }) => ({
              key: shortName,
              label: name.replace('Microsoft Flight Simulator', 'MSFS'),
              href: `/flightsim/${shortName}`,
              pictureCount,
            })),
          )}
        />
      </RecapPanel>
    )}

    {pictures.length > 0 && (
      <RecapPanel
        year={year}
        icon={faHeart}
        title={`Most Liked Pictures of ${year}`}
        wide
      >
        <RecapPictures pictures={pictures} withAuthor />
      </RecapPanel>
    )}

    {members.length > 0 && (
      <RecapPanel
        year={year}
        icon={faMedal}
        title={`Top ${members.length} Active Members`}
        text="Thank you!"
      >
        <table className="w-full max-w-160 text-left">
          <thead className={mutedText}>
            <tr>
              <th scope="col" className="pb-4 pr-6 sm:pr-12 font-normal">
                Place
              </th>
              <th scope="col" className="pb-4 font-normal">
                Member
              </th>
              <th scope="col" className="pb-4 font-normal text-right">
                Pictures
              </th>
            </tr>
          </thead>
          <tbody className="text-xl sm:text-2xl recap-stagger">
            {members.map((member, index) => (
              <tr key={member.username} className="recap-rise">
                <td className="py-3">#{index + 1}</td>
                <td className="py-3 max-w-0 w-full">
                  <MemberName member={member} large />
                </td>
                <td className="py-3 pl-4 text-right font-black text-sp-blue-400">
                  {formatNumber(member.pictureCount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </RecapPanel>
    )}
  </>
);

export default CommunityRecap;
