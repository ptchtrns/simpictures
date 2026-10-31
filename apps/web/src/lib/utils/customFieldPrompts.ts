// Prompt templates screeners feed to an LLM to look up uploader-typed custom
// fields (addon, airline) that aren't in the database yet. Kept in sync with
// .local-notes/prompt_addon.txt and .local-notes/prompt_airline.txt.

import { AIRLINE_TYPES } from '@/schemas/catalog.schema';

type PromptInput = {
  name: string;
  // Flight simulator the uploader picked, for extra context. Addon only.
  sim?: string;
};

const addonPrompt = ({
  name,
  sim,
}: PromptInput) => `You are an assistant of SimPictures database manager. Users submit screenshots with metadata, but it is sometimes missing from the database.

In this case, you need to help the manager find information about an addon missing from the database that's called "${name}", used in ${sim}.

Please search the internet, find accurate information and return data in the following format:

Addon name:
Developer name:
Supported flight simulators (X-Plane 11, X-Plane 12, P3Dv4, P3Dv5, MSFS2020, MSFS2024, DCS World, Infinite Flight):
Aircraft code (if applicable):
Airport ICAO codes (if applicable):`;

const airlinePrompt = ({
  name,
}: PromptInput) => `You are an assistant of SimPictures database manager. Users submit screenshots with metadata, but it is sometimes missing from the database.

In this case, you need to help the manager find information about an operator/airline missing from the database that's called "${name}".

Please search Wikipedia and Wikidata only, other sources can't be used for licensing reasons. Find accurate information and return data in the following format. Use "-" for anything missing or unknown.

Name (brand the operator flies under):
Legal name (registered company name, including plc, LLC, Oy and such):
Type (one of: ${AIRLINE_TYPES.map(({ label }) => label).join(', ')}):
Country:
Founded (year):
Ceased (year, "-" if still active):
Parent airline (owner airline flying under its own brand, not a holding group such as American Airlines Group):
ICAO designators (one per line as "ICAO code, CALLSIGN, use, dates used", mark the primary one, include former ones):
IATA codes (one per line as "code, dates used", mark the primary one, include former ones):
Successors (one per line as "airline, how: merged into, renamed to, brand moved to or assets moved to, date"):
Operates for (brands it flies for under contract, one per line as "brand, dates"):
Other names (one per line as "brand or legal, name, dates used", former brand and legal names only):

A subsidiary with its own ICAO code, such as BA CityFlyer (CFE) of British Airways, is a separate airline, so don't list its code as a designator of the parent. If "${name}" is such a subsidiary, give the owner as its parent airline.`;

export const customFieldPrompts = {
  addon: addonPrompt,
  airline: airlinePrompt,
};

export type CustomFieldPromptKind = keyof typeof customFieldPrompts;

// Chat assistants that accept a prefilled prompt via query string.
export const llmPromptLinks = (prompt: string) => {
  const encoded = encodeURIComponent(prompt);
  return [
    { label: 'ChatGPT', href: `https://chatgpt.com/?q=${encoded}` },
    { label: 'Claude', href: `https://claude.ai/new?q=${encoded}` },
    {
      label: 'Gemini',
      href: `https://gemini.google.com/app?prompt=${encoded}`,
    },
  ];
};
