import CountryName from './CountryName';
import { EntryLink } from './EntryBlocks';

/* Link to a country page, with the flag before the name. */
const CountryLink = ({ code }: { code: string }) => (
  <EntryLink href={`/country/${code}`}>
    <CountryName code={code} />
  </EntryLink>
);

export default CountryLink;
