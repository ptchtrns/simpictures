import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faCamera,
  faClock,
  faEarthEurope,
  faHeart,
  faPlaneArrival,
  faPlaneUp,
  faRulerHorizontal,
  faTag,
} from '@fortawesome/free-solid-svg-icons';

import SimPicturesLogo from '@/components/layout/Logo';
import { recapPath } from '@/lib/constants/recap';
import { formatCount, formatNumber } from '@/lib/utils/entryFormat';
import getCountryName from '@/lib/utils/getCountryName';
import { absoluteUrl } from '@/lib/utils/pageMetadata';
import { aroundEarth, placeOf } from '@/lib/utils/recapText';
import type { MemberRecap } from '@/services/recap.service';

/*
 * The year of a member as an image to share. It is drawn by next/og, which
 * only knows flexbox and inline styles, so classes do not work here.
 */

export const RECAP_IMAGE_SIZE = { width: 1080, height: 1350 };
export const RECAP_PHOTO_SIZE = { width: 1080, height: 608 };

const PADDING = 64;

// Without a photo the numbers get the whole height, so they are larger. The
// columns share the width between the paddings.
const PHOTO_LAYOUT = {
  title: 128,
  username: 40,
  label: 28,
  value: 68,
  hint: 22,
  fact: 30,
  columns: [286, 286, 380],
};
const PLAIN_LAYOUT = {
  title: 168,
  username: 48,
  label: 36,
  value: 100,
  hint: 28,
  fact: 34,
  columns: [476, 476],
};

// Average width of a digit in the bold font, relative to its size
const DIGIT_WIDTH = 0.62;

// Kept free between a number and the next column
const COLUMN_GAP = 32;

const gradientText = {
  backgroundImage: 'linear-gradient(to bottom, #ffffff, #b5b5b5)',
  backgroundClip: 'text',
  color: 'transparent',
  fontWeight: 900,
} as const;

// Some icons are drawn past their frame, which would crop them here. This part
// of the size is added around each, and taken back by the margin.
const ICON_BLEED = 1 / 8;

const Icon = ({
  icon: {
    icon: [width, height, , , path],
  },
  size,
  color,
}: {
  icon: IconDefinition;
  size: number;
  color: string;
}) => {
  const bleed = height * ICON_BLEED;
  const box = [-bleed, -bleed, width + 2 * bleed, height + 2 * bleed];
  const scale = size / height;
  return (
    <svg
      width={box[2] * scale}
      height={box[3] * scale}
      viewBox={box.join(' ')}
      style={{ margin: -size * ICON_BLEED }}
    >
      <path fill={color} d={Array.isArray(path) ? path.join(' ') : path} />
    </svg>
  );
};

type Stat = {
  icon: IconDefinition;
  label: string;
  value: string;
  hint?: string;
};

const StatCell = ({
  stat: { icon, label, value, hint },
  width,
  valueSize,
  layout,
}: {
  stat: Stat;
  width: number;
  valueSize: number;
  layout: typeof PHOTO_LAYOUT;
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', width }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Icon icon={icon} size={layout.label - 2} color="#8bd2f0" />
      <span style={{ fontSize: layout.label }}>{label}</span>
    </div>
    <span style={{ ...gradientText, fontSize: valueSize, lineHeight: 1.25 }}>
      {value}
    </span>
    {hint && <span style={{ fontSize: layout.hint }}>{hint}</span>}
  </div>
);

const RecapImage = ({
  year,
  username,
  photo,
  recap: {
    standing,
    likes,
    visits,
    flights,
    style,
    dominated,
    favoriteAircraft,
    favoriteAirline,
    pictures,
  },
}: {
  year: number;
  username: string;
  // Data URL of the most liked picture
  photo: string | null;
  recap: MemberRecap;
}) => {
  const layout = photo ? PHOTO_LAYOUT : PLAIN_LAYOUT;
  const { columns } = layout;

  const hours = Math.floor(flights.totalMinutes / 60);
  const stats: Stat[] = [
    {
      icon: faCamera,
      label: 'pictures',
      value: formatNumber(standing.pictureCount),
      hint: placeOf(standing.picturePlace, standing.contributorCount),
    },
    {
      icon: faTag,
      label: 'registrations',
      value: formatNumber(standing.registrationCount),
      hint: placeOf(standing.registrationPlace, standing.contributorCount),
    },
    likes.likeCount > 0 && {
      icon: faHeart,
      label: 'likes',
      value: formatNumber(likes.likeCount),
    },
    {
      icon: faPlaneArrival,
      label: 'airports',
      value: formatNumber(visits.airportCount),
    },
    {
      icon: faEarthEurope,
      label: 'countries',
      value: formatNumber(visits.countryCount),
    },
    flights.totalDistance > 0 && {
      icon: faRulerHorizontal,
      label: 'distance flown',
      value: `${formatNumber(flights.totalDistance)}nm`,
      hint: aroundEarth(flights.totalDistance),
    },
    hours > 0 && {
      icon: faClock,
      label: 'in the air',
      value: `${formatNumber(hours)}h`,
    },
  ]
    .filter((stat) => stat !== false)
    .slice(0, 6);
  const rows = Array.from(
    { length: Math.ceil(stats.length / columns.length) },
    (_, row) => stats.slice(row * columns.length, (row + 1) * columns.length),
  );

  // Long distances are scaled down to fit, with the rest of their row
  const valueSizeOf = (row: Stat[]) =>
    Math.min(
      layout.value,
      ...row.map(
        ({ value }, column) =>
          (columns[column] - COLUMN_GAP) / (value.length * DIGIT_WIDTH),
      ),
    );

  const [led] = dominated;
  const facts = [
    style && { label: 'my style', value: style.name },
    led && {
      label:
        led.kind === 'airport' || led.kind === 'country'
          ? 'most pictures in'
          : 'most pictures of',
      value: led.kind === 'country' ? getCountryName(led.name) : led.name,
    },
    favoriteAirline && {
      label: 'favorite airline',
      value: favoriteAirline.name,
    },
    favoriteAircraft && {
      label: 'favorite aircraft',
      value: favoriteAircraft.name,
    },
  ]
    .filter((fact) => fact !== null && fact !== undefined)
    // Members often dominate their favorites
    .filter(
      ({ value }, index, all) =>
        all.findIndex((fact) => fact.value === value) === index,
    )
    .slice(0, 3);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        width: '100%',
        height: '100%',
        fontFamily: 'Mulish',
        color: '#ececec',
        backgroundColor: '#1b2450',
        backgroundImage:
          'radial-gradient(circle at 100% 45%, #5b91d3 0%, #4a7cc6 20%, rgba(47, 79, 147, 0.9) 45%, rgba(47, 79, 147, 0) 80%), linear-gradient(to top, #15143a, #22386f)',
      }}
    >
      {photo ? (
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            top: 0,
            left: 0,
            ...RECAP_PHOTO_SIZE,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt=""
            {...RECAP_PHOTO_SIZE}
            style={{
              maskImage: 'linear-gradient(to top, transparent, black 60%)',
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              position: 'absolute',
              top: 32,
              right: 32,
              padding: '10px 22px',
              borderRadius: 999,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
              fontSize: 26,
            }}
          >
            <Icon icon={faHeart} size={24} color="#ffffff" />
            {formatCount(pictures[0].likeCount, 'like')}
          </div>
        </div>
      ) : (
        <div
          style={{ display: 'flex', position: 'absolute', top: 72, right: 56 }}
        >
          <Icon icon={faPlaneUp} size={250} color="rgba(255, 255, 255, 0.1)" />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 36,
          height: photo ? 'auto' : '100%',
          padding: PADDING,
          paddingBottom: 48,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              ...gradientText,
              fontSize: layout.title,
              // The gradient ends with the line, which has to hold descenders
              lineHeight: 1.4,
              margin: `${-0.125 * layout.title}px 0`,
            }}
          >
            My {year}
          </span>
          <span style={{ fontSize: layout.username }}>{username}</span>
        </div>

        {rows.map((row, index) => (
          <div key={index} style={{ display: 'flex' }}>
            {row.map((stat, column) => (
              <StatCell
                key={stat.label}
                stat={stat}
                width={columns[column]}
                valueSize={valueSizeOf(row)}
                layout={layout}
              />
            ))}
          </div>
        ))}

        {facts.length > 0 && (
          <div style={{ display: 'flex', gap: 20 }}>
            {facts.map(({ label, value }) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  gap: 6,
                  padding: '20px 24px',
                  borderRadius: 24,
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                }}
              >
                <span style={{ fontSize: layout.hint }}>{label}</span>
                <span
                  style={{
                    // Lines are only clamped in blocks
                    display: 'block',
                    fontSize: layout.fact,
                    fontWeight: 900,
                    lineClamp: 3,
                  }}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <SimPicturesLogo width={52} height={52} />
          <span style={{ fontSize: 28 }}>
            {absoluteUrl(recapPath(year)).replace(/^https?:\/\/(www\.)?/, '')}
          </span>
        </div>
      </div>
    </div>
  );
};

export default RecapImage;
