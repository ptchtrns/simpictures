import {
  faBuilding,
  faCode,
  faDesktop,
  faFingerprint,
  faGlobe,
  faLocationDot,
  faPlane,
  faPuzzlePiece,
  faUser,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';

export type FindCategory = {
  href: string;
  label: string;
  icon: IconDefinition;
};

export const findCategories: FindCategory[] = [
  { href: '/find/members', label: 'Members', icon: faUser },
  { href: '/find/addons', label: 'Addons', icon: faPuzzlePiece },
  { href: '/find/airlines', label: 'Airlines', icon: faBuilding },
  { href: '/find/developers', label: 'Developers', icon: faCode },
  { href: '/find/airports', label: 'Airports', icon: faLocationDot },
  { href: '/find/aircraft-types', label: 'Aircraft types', icon: faPlane },
  { href: '/find/airframes', label: 'Airframes', icon: faFingerprint },
  { href: '/find/flightsims', label: 'Flight simulators', icon: faDesktop },
  { href: '/find/countries', label: 'Countries', icon: faGlobe },
];

// Find page of a category, for a query if there is one.
export const findHref = (href: string, q: string | null) =>
  q ? `${href}?${new URLSearchParams({ q })}` : href;
