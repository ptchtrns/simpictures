import {
  faBuilding,
  faDesktop,
  faEarthEurope,
  faPuzzlePiece,
} from '@fortawesome/free-solid-svg-icons';

// Data menu of the header and mobile navigation, database managers only
export const dataMenuLinks = [
  { href: '/data/airlines', icon: faBuilding, text: 'Airlines' },
  { href: '/data/addons', icon: faPuzzlePiece, text: 'Addons' },
  { href: '/data/flightsims', icon: faDesktop, text: 'Flight simulators' },
  { href: '/data/countries', icon: faEarthEurope, text: 'Countries' },
];
