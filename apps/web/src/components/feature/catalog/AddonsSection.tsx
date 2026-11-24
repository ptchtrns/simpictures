import { ADDON_TYPES, type AddonType } from '@/schemas/catalog.schema';
import {
  EntryLink,
  InnerLineSection,
  LineItem,
  LineRow,
  LineSection,
  labelOf,
  mutedText,
} from './EntryBlocks';

type ListedAddon = {
  id: number;
  name: string;
  types: string[];
  // Muted after the name, e.g. the role of a developer
  note?: string;
};

// Addons grouped by their first type in ADDON_TYPES order.
const groupByType = (addons: ListedAddon[]) =>
  ADDON_TYPES.map(({ value, label }) => ({
    type: value,
    label,
    addons: addons.filter(
      (addon) =>
        ADDON_TYPES.find(({ value: type }) =>
          (addon.types as AddonType[]).includes(type),
        )?.value === value,
    ),
  })).filter((group) => group.addons.length > 0);

/* Addons one row per type. */
const AddonRows = ({ addons }: { addons: ListedAddon[] }) => (
  <>
    {groupByType(addons).map((group) => (
      <LineRow key={group.type} caption={group.label} columns>
        {group.addons.map((addon) => {
          const extra = [
            ...(addon.types as AddonType[])
              .filter((type) => type !== group.type)
              .map((type) => labelOf(ADDON_TYPES, type)),
            addon.note,
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <LineItem key={addon.id}>
              <EntryLink href={`/addon/${addon.id}`}>{addon.name}</EntryLink>
              {extra && <span className={mutedText}> ({extra})</span>}
            </LineItem>
          );
        })}
      </LineRow>
    ))}
  </>
);

/* Addons of an entry. */
const AddonsSection = ({ addons }: { addons: ListedAddon[] }) => (
  <LineSection title="Addons">
    {addons.length === 0 && (
      <li className={`list-none ${mutedText}`}>No addons yet.</li>
    )}
    <AddonRows addons={addons} />
  </LineSection>
);

/* Addons of an entry inside its header, left out when there are none. */
export const InnerAddonsSection = ({ addons }: { addons: ListedAddon[] }) =>
  addons.length > 0 && (
    <InnerLineSection title="Addons">
      <AddonRows addons={addons} />
    </InnerLineSection>
  );

export default AddonsSection;
