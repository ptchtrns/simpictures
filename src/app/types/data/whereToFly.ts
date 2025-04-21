import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCloud,
  faArrowsAltH,
  faSmog,
  faWind,
  faRulerCombined,
  faEye,
  faBroadcastTower,
  faStar,
  faArrowsLeftRightToLine,
  faEyeLowVision,
  faArrowsUpToLine,
  faTowerBroadcast,
  faFire,
} from "@fortawesome/free-solid-svg-icons";

export type WhereToFlyScore =
  | "METAR_CEILING"
  | "METAR_CROSSWIND"
  | "METAR_FOGGY"
  | "METAR_GUSTS"
  | "METAR_RVR"
  | "METAR_SIGHT"
  | "METAR_WINDY"
  | "VATSIM_ATC"
  | "VATSIM_POPULAR";

  export const scoreIcons: Record<WhereToFlyScore, IconDefinition> = {
    METAR_CEILING:      faCloud,            // cloud cover / ceiling
    METAR_CROSSWIND:    faArrowsAltH,       // crosswind (horizontal arrows)
    METAR_FOGGY:        faSmog,             // smog icon for fog
    METAR_GUSTS:        faWind,             // gusty wind
    METAR_RVR:          faArrowsLeftRightToLine,    // runway visual range (ruler)
    METAR_SIGHT:        faEyeLowVision,              // visibility / sight
    METAR_WINDY:        faArrowsUpToLine,             // windy
    VATSIM_ATC:         faTowerBroadcast,   // ATC tower
    VATSIM_POPULAR:     faFire,             // popular
  };

export type WhereToFlyAirport = {
  name: string;
  icao: string;
  iata: string | null;
  contient: string;
  country: string;
  region: string;
  metar: string;
  longestRwyFt: number;
  scores: WhereToFlyScore[];
}
