import {
  faCircleHalfStroke,
  faLightbulb,
  faMoon,
} from '@fortawesome/free-solid-svg-icons';

// Theme menu of the header and mobile navigation
export const themeOptions = [
  { value: null, icon: faCircleHalfStroke, text: 'System preference' },
  { value: 'light', icon: faLightbulb, text: 'Light' },
  { value: 'dark', icon: faMoon, text: 'Dark' },
] as const;
