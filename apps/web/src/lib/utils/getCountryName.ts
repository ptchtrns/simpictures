import countries from 'i18n-iso-countries';
import enLocale from 'i18n-iso-countries/langs/en.json';

countries.registerLocale(enLocale);

const getCountryName = (code: string) => countries.getName(code, 'en') || code;

export default getCountryName;

// Select options for every ISO 3166-1 country, sorted by name.
export const getCountryOptions = () =>
  Object.entries(countries.getNames('en', { select: 'official' }))
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
