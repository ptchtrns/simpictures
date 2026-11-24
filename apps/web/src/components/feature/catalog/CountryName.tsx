import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';

/* Country name after its flag. */
const CountryName = ({ code }: { code: string }) => (
  <>
    <span aria-hidden="true">{countryCodeToEmoji(code)}</span>{' '}
    {getCountryName(code)}
  </>
);

export default CountryName;
