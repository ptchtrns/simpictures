import 'server-only';

import z from 'zod';

import { getConfig } from '@/lib/config';

/*
 * Read-only client of the free Wikidata and Wikipedia APIs, plus helpers to
 * read Wikidata statements. Requests throw when an API can't be reached or
 * answers in an unexpected shape.
 */

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const wikipediaApi = (lang: string) =>
  `https://${lang}.wikipedia.org/w/api.php`;

const REQUEST_TIMEOUT_MS = 15_000;
// Most IDs wbgetentities takes in one request
const ENTITIES_PER_REQUEST = 50;

const dataValueSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('string'), value: z.string() }),
  z.object({
    type: z.literal('monolingualtext'),
    value: z.object({ text: z.string(), language: z.string() }),
  }),
  z.object({
    type: z.literal('time'),
    value: z.object({ time: z.string(), precision: z.number() }),
  }),
  z.object({
    type: z.literal('wikibase-entityid'),
    value: z.object({ id: z.string() }),
  }),
  z.object({
    type: z.literal('quantity'),
    value: z.object({ amount: z.string() }),
  }),
]);

// A property and its value, the main part of a statement or a qualifier
const snakSchema = z.object({
  snaktype: z.string(),
  property: z.string(),
  // Value types not read here are left out
  datavalue: dataValueSchema.optional().catch(undefined),
});
export type WikidataSnak = z.infer<typeof snakSchema>;

const statementSchema = z.object({
  rank: z.string(),
  mainsnak: snakSchema,
  qualifiers: z.record(z.string(), z.array(snakSchema)).optional(),
});
export type WikidataStatement = z.infer<typeof statementSchema>;

const claimsSchema = z.record(z.string(), z.array(statementSchema));
export type WikidataClaims = z.infer<typeof claimsSchema>;

const termsSchema = z
  .record(z.string(), z.object({ value: z.string() }))
  .optional();

const entitySchema = z.object({
  id: z.string(),
  labels: termsSchema,
  descriptions: termsSchema,
  aliases: z
    .record(z.string(), z.array(z.object({ value: z.string() })))
    .optional(),
  claims: claimsSchema.optional(),
  sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional(),
});
export type WikidataEntity = z.infer<typeof entitySchema>;

const searchSchema = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string() })) }),
});
const entitiesSchema = z.object({
  entities: z.record(z.string(), entitySchema),
});
const getClaimsSchema = z.object({ claims: claimsSchema });
const revisionsSchema = z.object({
  query: z.object({
    pages: z.array(
      z.object({
        title: z.string(),
        revisions: z
          .array(
            z.object({
              slots: z.object({ main: z.object({ content: z.string() }) }),
            }),
          )
          .optional(),
      }),
    ),
  }),
});

async function request<T>(
  api: string,
  params: Record<string, string>,
  schema: z.ZodType<T>,
) {
  // Wikimedia rate limits requests without a user agent naming the site
  const [, config] = getConfig();
  const query = new URLSearchParams({ ...params, format: 'json' });
  const res = await fetch(`${api}?${query}`, {
    headers: {
      'User-Agent': `SimPictures/1.0 (${config?.NEXT_PUBLIC_BASE_URL})`,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wikimedia API responded ${res.status}`);
  return schema.parse(await res.json());
}

// IDs of the items matching a CirrusSearch query, best match first
export async function searchWikidata(search: string, limit: number) {
  const { query } = await request(
    WIKIDATA_API,
    {
      action: 'query',
      list: 'search',
      srsearch: search,
      srlimit: `${limit}`,
      srprop: '',
    },
    searchSchema,
  );
  return query.search.map(({ title }) => title);
}

// Items by ID, with English labels, descriptions and aliases
export async function getWikidataEntities(ids: string[], props: string[]) {
  const chunks = Array.from(
    { length: Math.ceil(ids.length / ENTITIES_PER_REQUEST) },
    (_, index) =>
      ids.slice(
        index * ENTITIES_PER_REQUEST,
        (index + 1) * ENTITIES_PER_REQUEST,
      ),
  );
  const results = await Promise.all(
    chunks.map((chunk) =>
      request(
        WIKIDATA_API,
        {
          action: 'wbgetentities',
          ids: chunk.join('|'),
          props: props.join('|'),
          languages: 'en|mul',
        },
        entitiesSchema,
      ),
    ),
  );
  return Object.fromEntries(
    results.flatMap(({ entities }) => Object.entries(entities)),
  );
}

// Statements of one property, without the rest of a possibly huge item
export async function getWikidataClaims(id: string, property: string) {
  const { claims } = await request(
    WIKIDATA_API,
    { action: 'wbgetclaims', entity: id, property },
    getClaimsSchema,
  );
  return claims;
}

// String values of one property on several items, by item ID
export async function getWikidataStrings(ids: string[], property: string) {
  const values = await Promise.all(
    ids.map(
      async (id) =>
        [
          id,
          stringValues(await getWikidataClaims(id, property), property),
        ] as const,
    ),
  );
  return Object.fromEntries(values);
}

// Wikitext of a Wikipedia article, following redirects
export async function getWikipediaWikitext(lang: string, title: string) {
  const { query } = await request(
    wikipediaApi(lang),
    {
      action: 'query',
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main',
      titles: title,
      redirects: '1',
      formatversion: '2',
    },
    revisionsSchema,
  );
  const page = query.pages[0];
  const wikitext = page?.revisions?.[0]?.slots.main.content;
  if (!page || !wikitext) return null;
  return {
    title: page.title,
    url: wikipediaUrl(lang, page.title),
    wikitext,
  };
}

export const wikidataUrl = (id: string) =>
  `https://www.wikidata.org/wiki/${id}`;

export const wikipediaUrl = (lang: string, title: string) =>
  `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;

// English label, description or such, else the multilingual one
export const englishTerm = (terms: WikidataEntity['labels']) =>
  terms?.en?.value ?? terms?.mul?.value ?? null;

// Statements in use, preferred ones first
export const activeStatements = (
  claims: WikidataClaims | undefined,
  property: string,
) =>
  (claims?.[property] ?? [])
    .filter(({ rank }) => rank !== 'deprecated')
    .sort(
      (a, b) => Number(b.rank === 'preferred') - Number(a.rank === 'preferred'),
    );

export const snakItemId = ({ datavalue }: WikidataSnak) =>
  datavalue?.type === 'wikibase-entityid' ? datavalue.value.id : null;

export const stringValues = (
  claims: WikidataClaims | undefined,
  property: string,
) =>
  activeStatements(claims, property).flatMap(({ mainsnak }) =>
    mainsnak.datavalue?.type === 'string' ? [mainsnak.datavalue.value] : [],
  );

export const itemValues = (
  claims: WikidataClaims | undefined,
  property: string,
) =>
  activeStatements(claims, property).flatMap(({ mainsnak }) => {
    const id = snakItemId(mainsnak);
    return id ? [id] : [];
  });

// Wikidata time by its precision: 11 is a day, 10 a month, 9 or less a year
export const formatWikidataTime = ({
  time,
  precision,
}: {
  time: string;
  precision: number;
}) => {
  const [, year, month, day] = time.match(/^[+-]?(\d+)-(\d{2})-(\d{2})/) ?? [];
  if (!year) return time;
  if (precision >= 11) return `${year}-${month}-${day}`;
  if (precision === 10) return `${year}-${month}`;
  return year;
};
