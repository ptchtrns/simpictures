import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faCloud,
  faArrowsAltH,
  faSmog,
  faWind,
  faArrowsLeftRightToLine,
  faEyeLowVision,
  faArrowsUpToLine,
  faTowerBroadcast,
  faFire,
  faCloudShowersHeavy,
  faSnowflake,
  faBolt,
  faCalendarDay,
} from '@fortawesome/free-solid-svg-icons';

export type WhereToFlyScore =
  | 'METAR_WINDY'
  | 'METAR_GUSTS'
  | 'METAR_CROSSWIND'
  | 'METAR_SIGHT'
  | 'METAR_RVR'
  | 'METAR_CEILING'
  | 'METAR_FOGGY'
  | 'METAR_HEAVY_RAIN'
  | 'METAR_HEAVY_SNOW'
  | 'METAR_THUNDERSTORM'
  | 'VATSIM_ATC'
  | 'VATSIM_EVENT'
  | 'VATSIM_POPULAR';

export const scoreIcons: Record<WhereToFlyScore, IconDefinition> = {
  METAR_WINDY: faArrowsUpToLine, // windy
  METAR_GUSTS: faWind, // gusty wind
  METAR_CROSSWIND: faArrowsAltH, // crosswind
  METAR_SIGHT: faEyeLowVision, // low visibility / sight
  METAR_RVR: faArrowsLeftRightToLine, // runway visual range
  METAR_CEILING: faCloud, // ceiling / cloud cover
  METAR_FOGGY: faSmog, // fog
  METAR_HEAVY_RAIN: faCloudShowersHeavy, // heavy rain
  METAR_HEAVY_SNOW: faSnowflake, // heavy snow
  METAR_THUNDERSTORM: faBolt, // thunderstorm
  VATSIM_ATC: faTowerBroadcast, // ATC
  VATSIM_EVENT: faCalendarDay, // event
  VATSIM_POPULAR: faFire, // popular
};

export const scoreLabels: Record<WhereToFlyScore, string> = {
  METAR_WINDY: 'Windy',
  METAR_GUSTS: 'Gusty Wind',
  METAR_CROSSWIND: 'Crosswind',
  METAR_SIGHT: 'Low Visibility',
  METAR_RVR: 'Runway Visual Range',
  METAR_CEILING: 'Low Ceiling',
  METAR_FOGGY: 'Foggy',
  METAR_HEAVY_RAIN: 'Heavy Rain',
  METAR_HEAVY_SNOW: 'Heavy Snow',
  METAR_THUNDERSTORM: 'Thunderstorm',
  VATSIM_ATC: 'ATC Coverage',
  VATSIM_EVENT: 'Live Event',
  VATSIM_POPULAR: 'Popular Airport',
};

export type WhereToFlyScoreData =
  | null
  | { tempo?: boolean; probability?: number }
  | { stations: { facility: string; logon_time: string }[] }
  | { movements: number };

export type WhereToFlyScoreEntry = {
  reason: WhereToFlyScore;
  source: 'metar' | 'taf' | 'vatsim';
  valid_from: string;
  valid_to: string;
  data: WhereToFlyScoreData;
};

export type WhereToFlyAirport = {
  name: string;
  icao: string;
  iata: string | null;
  continent: string;
  country: string;
  region: string;
  metar: string;
  taf: string;
  longestRwyFt: number;
  scores: WhereToFlyScoreEntry[];
};
