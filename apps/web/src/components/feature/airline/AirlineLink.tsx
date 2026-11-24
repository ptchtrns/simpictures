import { EntryLink } from '@/components/feature/catalog/EntryBlocks';

const AirlineLink = ({ id, name }: { id: number; name: string }) => (
  <EntryLink href={`/airline/${id}`}>{name}</EntryLink>
);

export default AirlineLink;
