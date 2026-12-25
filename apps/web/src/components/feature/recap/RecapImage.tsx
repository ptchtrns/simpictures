import type { ReactNode } from 'react';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faCamera,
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

const Stat = ({
  icon,
  label,
  value,
  hint,
  width = '30%',
}: {
  icon: IconDefinition;
  label: string;
  value: string;
  hint?: string;
  width?: string;
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', width }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Icon icon={icon} size={26} color="#8bd2f0" />
      <span style={{ fontSize: 28 }}>{label}</span>
    </div>
    <span
      style={{
        ...gradientText,
        // Distances in the millions would not fit otherwise
        fontSize: value.length > 9 ? 56 : 68,
        lineHeight: 1.25,
      }}
    >
      {value}
    </span>
    {hint && <span style={{ fontSize: 22 }}>{hint}</span>}
  </div>
);

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex' }}>{children}</div>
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
          style={{ display: 'flex', position: 'absolute', top: 90, left: 64 }}
        >
          <Icon icon={faPlaneUp} size={420} color="rgba(255, 255, 255, 0.07)" />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
          padding: PADDING,
          paddingBottom: 48,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ ...gradientText, fontSize: 128, lineHeight: 1.15 }}>
            My {year}
          </span>
          <span style={{ fontSize: 40 }}>{username}</span>
        </div>

        <Row>
          <Stat
            icon={faCamera}
            label="pictures"
            value={formatNumber(standing.pictureCount)}
            hint={placeOf(standing.picturePlace, standing.contributorCount)}
          />
          <Stat
            icon={faTag}
            label="registrations"
            value={formatNumber(standing.registrationCount)}
            hint={placeOf(
              standing.registrationPlace,
              standing.contributorCount,
            )}
          />
          <Stat
            icon={faHeart}
            label="likes"
            value={formatNumber(likes.likeCount)}
          />
        </Row>
        <Row>
          <Stat
            icon={faPlaneArrival}
            label="airports"
            value={formatNumber(visits.airportCount)}
          />
          <Stat
            icon={faEarthEurope}
            label="countries"
            value={formatNumber(visits.countryCount)}
          />
          {flights.totalDistance > 0 && (
            <Stat
              icon={faRulerHorizontal}
              label="distance flown"
              value={`${formatNumber(flights.totalDistance)}nm`}
              hint={aroundEarth(flights.totalDistance)}
              width="40%"
            />
          )}
        </Row>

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
                <span style={{ fontSize: 22 }}>{label}</span>
                <span
                  style={{
                    // Lines are only clamped in blocks
                    display: 'block',
                    fontSize: 30,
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
