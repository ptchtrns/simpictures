'use client';

import { Fragment } from 'react';
import { faLink, faPlus } from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import FormMessage from '@/components/common/FormMessage';
import Separator from '@/components/common/Separator';
import { Button } from '@/components/common/Button';
import { RowFooter } from '@/components/feature/moderation/database/DatabaseForm';
import { ADDON_LINK_KINDS } from '@/schemas/catalog.schema';

export type FlightsimOption = { id: number; name: string };

export type AddonLinkInputs = {
  kind: (typeof ADDON_LINK_KINDS)[number]['value'];
  // Empty for links that apply to every sim
  flightsimId: string;
  url: string;
};

export const emptyAddonLink: AddonLinkInputs = {
  kind: 'store',
  flightsimId: '',
  url: '',
};

const WEB_URL = /^https?:\/\/[^\s/]+\.[^\s]+$/i;

// Mirrors the server rules: a web address, or nothing for an in-sim store.
const linkError = (link: AddonLinkInputs) => {
  const url = link.url.trim();
  if (!url)
    return link.kind === 'store' && link.flightsimId
      ? null
      : 'Link is required, except for in-sim stores with a sim';
  if (!WEB_URL.test(url))
    return 'Link must be a web address starting with https://';
  return null;
};

// react-hook-form rule for the whole list.
export const validateAddonLinks = (links: AddonLinkInputs[]) => {
  const index = links.findIndex((link) => linkError(link));
  return index === -1 || `Link ${index + 1}: ${linkError(links[index])}`;
};

export const toAddonLinkValues = (links: AddonLinkInputs[]) =>
  links.map((link) => ({
    kind: link.kind,
    flightsimId: link.flightsimId ? Number(link.flightsimId) : null,
    url: link.url.trim() || null,
  }));

export const fromAddonLinkValues = (
  links: {
    kind: AddonLinkInputs['kind'];
    flightsimId: number | null;
    url: string | null;
  }[],
): AddonLinkInputs[] =>
  links.map((link) => ({
    kind: link.kind,
    flightsimId: link.flightsimId ? String(link.flightsimId) : '',
    url: link.url ?? '',
  }));

/* Store, download and official links of an addon or bundle, per sim. */
const AddonLinkFields = ({
  id,
  value,
  onChange,
  flightsims,
  message,
}: {
  id: string;
  value: AddonLinkInputs[];
  onChange: (value: AddonLinkInputs[]) => void;
  flightsims: FlightsimOption[];
  message?: string;
}) => {
  const update = (index: number, change: Partial<AddonLinkInputs>) =>
    onChange(
      value.map((link, i) => (i === index ? { ...link, ...change } : link)),
    );

  return (
    <>
      {value.map((link, index) => {
        const url = link.url.trim();
        return (
          <Fragment key={index}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="sm:w-48">
                <Select
                  label="Kind"
                  id={`${id}Kind${index}`}
                  value={link.kind}
                  onChange={(e) =>
                    update(index, {
                      kind: e.target.value as AddonLinkInputs['kind'],
                    })
                  }
                >
                  {ADDON_LINK_KINDS.map(({ value: kind, label }) => (
                    <option key={kind} value={kind}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Select
                  label="Flight simulator"
                  id={`${id}Flightsim${index}`}
                  value={link.flightsimId}
                  onChange={(e) =>
                    update(index, { flightsimId: e.target.value })
                  }
                >
                  <option value="">Any simulator</option>
                  {flightsims.map((flightsim) => (
                    <option key={flightsim.id} value={flightsim.id}>
                      {flightsim.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <Input
              icon={faLink}
              type="url"
              placeholder="https://"
              id={`${id}Url${index}`}
              label="Link"
              hint={
                link.kind === 'store'
                  ? 'Leave empty for in-sim stores without a web page, such as the MSFS Marketplace'
                  : undefined
              }
              maxLength={2048}
              value={link.url}
              onChange={(e) => update(index, { url: e.target.value })}
              message={url ? (linkError(link) ?? undefined) : undefined}
            />
            <RowFooter
              onRemove={() => onChange(value.filter((_, i) => i !== index))}
            />
          </Fragment>
        );
      })}
      {message && <FormMessage>{message}</FormMessage>}
      <Button
        icon={faPlus}
        text="Add link"
        className="w-full sm:w-48"
        disabled={value.length >= 30}
        onClick={() => onChange([...value, emptyAddonLink])}
      />
    </>
  );
};

export default AddonLinkFields;
