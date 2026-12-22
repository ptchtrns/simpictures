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

const memberCategories: FindCategory[] = [
  { href: '/find/members', label: 'Members', icon: faUser },
];

const databaseCategories: FindCategory[] = [
  ...memberCategories,
  { href: '/find/addons', label: 'Addons', icon: faPuzzlePiece },
  { href: '/find/airlines', label: 'Airlines', icon: faBuilding },
  { href: '/find/developers', label: 'Developers', icon: faCode },
  { href: '/find/airports', label: 'Airports', icon: faLocationDot },
  { href: '/find/aircraft-types', label: 'Aircraft types', icon: faPlane },
  { href: '/find/airframes', label: 'Airframes', icon: faFingerprint },
  { href: '/find/flightsims', label: 'Flight simulators', icon: faDesktop },
  { href: '/find/countries', label: 'Countries', icon: faGlobe },
];

// Database managers only for now, others search members.
export const findCategoriesOf = (isDatabaseManager: boolean) =>
  isDatabaseManager ? databaseCategories : memberCategories;

// Find page of a category, for a query if there is one.
export const findHref = (href: string, q: string | null) =>
  q ? `${href}?${new URLSearchParams({ q })}` : href;
