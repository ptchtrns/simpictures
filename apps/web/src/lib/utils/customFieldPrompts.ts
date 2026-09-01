// Prompt templates screeners feed to an LLM to look up uploader-typed custom
// fields (addon, airline) that aren't in the database yet. Kept in sync with
// .local-notes/prompt_addon.txt and .local-notes/prompt_airline.txt.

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

Please search the internet, find accurate information and return data in the following format:

Operator name:
IATA code (all caps, two letters, "-" if missing):
ICAO code (all caps, three letters, "-" if missing):
Callsign (all caps, "-" if missing):`;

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
