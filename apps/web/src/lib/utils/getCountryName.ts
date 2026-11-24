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

const toSearchable = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Countries by code or any name, such as "USA". The one with the code typed
// first, then names starting with the query.
export const findCountries = (q: string) => {
  const query = toSearchable(q.trim());
  if (!query) return [];
  const hasCode = (code: string) => code.toLowerCase() === query;
  return Object.entries(countries.getNames('en', { select: 'all' }))
    .filter(
      ([code, names]) =>
        hasCode(code) ||
        names.some((name) => toSearchable(name).includes(query)),
    )
    .map(([code]) => ({ code, name: getCountryName(code) }))
    .sort(
      (a, b) =>
        Number(hasCode(b.code)) - Number(hasCode(a.code)) ||
        Number(toSearchable(b.name).startsWith(query)) -
          Number(toSearchable(a.name).startsWith(query)) ||
        a.name.localeCompare(b.name),
    );
};
