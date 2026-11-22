import Link from 'next/link';

// Links of the airline page underline on hover only, as most of them are
// titles that already stand out.
export const airlinePageLink = 'underline-offset-2 hover:underline';

const AirlineLink = ({ id, name }: { id: number; name: string }) => (
  <Link href={`/airline/${id}`} className={airlinePageLink}>
    {name}
  </Link>
);

export default AirlineLink;
