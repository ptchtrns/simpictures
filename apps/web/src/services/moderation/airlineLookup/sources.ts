import 'server-only';

import type { AirlineLookupInput } from '@/schemas/catalog.schema';
import {
  activeStatements,
  englishTerm,
  getWikidataClaims,
  getWikidataEntities,
  getWikidataStrings,
  getWikipediaWikitext,
  itemValues,
  searchWikidata,
  snakItemId,
  stringValues,
  wikidataUrl,
  wikipediaUrl,
  type WikidataEntity,
} from '@/services/wikimedia.service';

/*
 * Sources of the AI airline lookup: the Wikidata item that best matches the
 * draft and its English and home language Wikipedia articles. Only these are
 * sent to the model, for licensing reasons: Wikidata is CC0, Wikipedia facts
 * are used without copying its text.
 */

// Caps the input tokens, so the cost, of one lookup
const ARTICLE_MAX_CHARS = 25_000;
const MAX_CANDIDATES = 6;
const MAX_RELATED = 30;

// Statements sent to the model, relation ones point to other airlines
export const RELATION_PROPERTIES = {
  P749: 'parent organization',
  P127: 'owned by',
  P355: 'has subsidiary',
  P1365: 'replaces',
  P1366: 'replaced by',
  P155: 'follows',
  P156: 'followed by',
};
export const PROPERTIES: Record<string, string> = {
  P31: 'instance of',
  P17: 'country',
  P1448: 'official name',
  P230: 'ICAO airline designator',
  P229: 'IATA airline designator',
  P432: 'callsign of airline',
  P571: 'inception',
  P576: 'dissolved, abolished or demolished date',
  ...RELATION_PROPERTIES,
};
// Qualifiers sent with the statements, others are mostly noise
export const QUALIFIERS: Record<string, string> = {
  P580: 'start time',
  P582: 'end time',
  P585: 'point in time',
  P1534: 'end cause',
  P1932: 'object named as',
  P518: 'applies to part',
};

// Language codes whose Wikipedia goes by another code
const WIKIPEDIA_CODES: Record<string, string> = { nb: 'no' };

// Wikipedia sections with nothing for the airline record, English only
const SKIPPED_SECTIONS =
  /^(fleet|historic(al)? fleet|former fleet|destinations|accidents|incidents|see also|references|notes|citations|sources|bibliography|further reading|external links|sponsorships?|livery|liveries|cabins?|services|in-flight|frequent.flyer|awards)/i;

export type LookupSources = {
  entity: WikidataEntity;
  // Other matches, in case the draft describes one of them
  others: WikidataEntity[];
  // Labels of the items the statements refer to, by item ID
  labels: Record<string, string>;
  // ICAO codes of related airlines and ISO codes of countries, by item ID
  icaoCodes: Record<string, string[]>;
  isoCodes: Record<string, string[]>;
  articles: { lang: string; title: string; url: string; text: string }[];
};

const unique = <T>(values: T[]) => [...new Set(values)];

const normalize = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/*
 * Wikidata items that may be the airline: holders of the draft's ICAO codes
 * and airline items found by its name.
 */
async function findCandidates(draft: AirlineLookupInput['draft']) {
  const icaos = unique(
    draft.designators
      .map(({ icao }) => icao.toUpperCase())
      .filter((icao) => /^[A-Z]{3}$/.test(icao)),
  ).slice(0, 5);
  // Characters CirrusSearch reads as operators
  const name = draft.name.replace(/["~*?\\:]/g, ' ').trim();

  const [byIcao, byName] = await Promise.all([
    Promise.all(
      icaos.map((icao) => searchWikidata(`haswbstatement:P230=${icao}`, 3)),
    ).then((ids) => ids.flat()),
    searchWikidata(`${name} haswbstatement:P230|P229|P432|P31=Q46970`, 5),
  ]);
  const ids = unique([...byIcao, ...byName]).slice(0, MAX_CANDIDATES);
  const entities = await getWikidataEntities(ids, [
    'labels',
    'descriptions',
    'aliases',
    'claims',
    'sitelinks',
  ]);
  return {
    candidates: Object.values(entities).filter(({ claims }) => claims),
    byIcao: new Set(byIcao),
    byName,
  };
}

/*
 * Ranks a name match first, then holding a draft ICAO code, then the name
 * search order.
 */
function pickEntity(
  draftName: string,
  { candidates, byIcao, byName }: Awaited<ReturnType<typeof findCandidates>>,
) {
  const name = normalize(draftName);
  const score = (entity: WikidataEntity) => {
    const names = [
      englishTerm(entity.labels) ?? '',
      ...Object.values(entity.aliases ?? {})
        .flat()
        .map(({ value }) => value),
    ].map(normalize);
    const rank = byName.indexOf(entity.id);
    return (
      (names.includes(name) ? 4 : 0) +
      (byIcao.has(entity.id) ? 2 : 0) +
      (rank === 0 ? 1 : 0) -
      (rank === -1 ? 0 : rank) / 10
    );
  };
  return [...candidates].sort((a, b) => score(b) - score(a))[0];
}

/*
 * Wikipedia codes of the country's official languages in Wikidata order,
 * e.g. fi and sv for Finland. Languages official only in a part of the
 * country are left out.
 */
async function homeLanguages(countryId: string | undefined) {
  if (!countryId) return [];
  const languageIds = activeStatements(
    await getWikidataClaims(countryId, 'P37'),
    'P37',
  )
    .filter(({ qualifiers }) => !qualifiers?.P518)
    .flatMap(({ mainsnak }) => snakItemId(mainsnak) ?? [])
    .slice(0, 3);
  const codes = await getWikidataStrings(languageIds, 'P424');
  return languageIds
    .flatMap((id) => codes[id])
    .map((code) => WIKIPEDIA_CODES[code] ?? code);
}

// Wikitext without comments, references, tables, images and English
// sections of no use, cut to ARTICLE_MAX_CHARS.
function cleanWikitext(wikitext: string) {
  const text = wikitext
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<gallery[\s\S]*?<\/gallery>/gi, '')
    .replace(/^\{\|[\s\S]*?^\|\}/gm, '')
    .replace(/^\[\[(File|Image):.*$/gim, '')
    .split(/^(?===[^=])/m)
    .filter((section) => {
      const heading = section.match(/^==\s*(.+?)\s*==/)?.[1];
      return !heading || !SKIPPED_SECTIONS.test(heading);
    })
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text.length > ARTICLE_MAX_CHARS
    ? `${text.slice(0, ARTICLE_MAX_CHARS)}\n[Article cut short]`
    : text;
}

/*
 * English article and the one in the first official language that has one,
 * often the most detailed.
 */
async function getArticles(entity: WikidataEntity, languages: string[]) {
  const sitelinks = entity.sitelinks ?? {};
  const hasArticle = (lang: string) => Boolean(sitelinks[`${lang}wiki`]);
  const home = languages.find(hasArticle);
  const langs = unique(['en', ...(home ? [home] : [])]).filter(hasArticle);

  const articles = await Promise.all(
    langs.map(async (lang) => {
      const article = await getWikipediaWikitext(
        lang,
        sitelinks[`${lang}wiki`].title,
      );
      return article
        ? {
            lang,
            title: article.title,
            url: article.url,
            text: cleanWikitext(article.wikitext),
          }
        : [];
    }),
  );
  return articles.flat();
}

export async function fetchLookupSources(
  draft: AirlineLookupInput['draft'],
): Promise<LookupSources | null> {
  const found = await findCandidates(draft);
  const entity = pickEntity(draft.name, found);
  if (!entity) return null;
  const { claims } = entity;

  const referenced = unique(
    Object.keys(PROPERTIES)
      .flatMap((property) => activeStatements(claims, property))
      .flatMap((statement) => [
        statement.mainsnak,
        ...Object.keys(QUALIFIERS).flatMap(
          (property) => statement.qualifiers?.[property] ?? [],
        ),
      ])
      .flatMap((snak) => snakItemId(snak) ?? []),
  );
  const related = unique(
    Object.keys(RELATION_PROPERTIES).flatMap((property) =>
      itemValues(claims, property),
    ),
  ).slice(0, MAX_RELATED);
  const countries = itemValues(claims, 'P17');

  const [labelled, icaoCodes, isoCodes, languages] = await Promise.all([
    getWikidataEntities(referenced, ['labels']),
    getWikidataStrings(related, 'P230'),
    getWikidataStrings(countries, 'P297'),
    homeLanguages(countries[0]),
  ]);

  return {
    entity,
    others: found.candidates.filter(({ id }) => id !== entity.id),
    labels: Object.fromEntries(
      Object.values(labelled).flatMap(({ id, labels }) => {
        const label = englishTerm(labels);
        return label ? [[id, label]] : [];
      }),
    ),
    icaoCodes,
    isoCodes,
    articles: await getArticles(entity, languages),
  };
}

// Pages the lookup used, small enough to keep in OpenAI response metadata
export type SourceRefs = {
  entityId: string;
  label: string | null;
  articles: { lang: string; title: string }[];
};

export const sourceRefs = ({
  entity,
  articles,
}: LookupSources): SourceRefs => ({
  entityId: entity.id,
  label: englishTerm(entity.labels),
  articles: articles.map(({ lang, title }) => ({ lang, title })),
});

// Pages the lookup used, listed under the answer in the airline form
export const sourceLinks = ({ entityId, label, articles }: SourceRefs) => [
  {
    url: wikidataUrl(entityId),
    title: `${label ?? entityId} on Wikidata`,
  },
  ...articles.map(({ lang, title }) => ({
    url: wikipediaUrl(lang, title),
    title: `${title} on Wikipedia (${lang})`,
  })),
];
