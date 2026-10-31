import 'server-only';

import z from 'zod';
import countries from 'i18n-iso-countries';

import { ok, err } from '@/lib/utils/result';
import { getConfig, getIntegration } from '@/lib/config';
import {
  selectAirlinesByIcaoOrName,
  selectConflictingDesignators,
} from '@/db/queries/catalog';
import type {
  AirlineLookupInput,
  AirlineLookupResult,
} from '@/schemas/catalog.schema';
import {
  airlineLookupFormat,
  airlineLookupInput,
  airlineLookupInstructions,
  lookupAnswerSchema,
  type LookupAnswer,
} from './prompt';
import { fetchLookupSources, sourceLinks, type LookupSources } from './sources';

/*
 * Looks an airline up with the OpenAI Responses API. The server fetches the
 * Wikidata item and Wikipedia articles itself and sends them to the model,
 * which has no tools. The answer is checked against the database and
 * returned for the manager to review in the airline form, nothing is saved.
 */

// Used when OPENAI_MODEL is unset.
const AIRLINE_LOOKUP_MODEL = 'gpt-6.1-terra';

// Reasoning over long articles can take a few minutes, the route allows 300 s.
const LOOKUP_TIMEOUT_MS = 240_000;

// The parts of a Responses API response read here.
const responseSchema = z.object({
  status: z.string(),
  incomplete_details: z.object({ reason: z.string() }).nullish(),
  output: z.array(
    z.looseObject({
      type: z.string(),
      content: z
        .array(
          z.looseObject({
            type: z.string(),
            text: z.string().optional(),
          }),
        )
        .optional(),
    }),
  ),
});

async function callOpenAi(
  apiKey: string,
  model: string,
  input: AirlineLookupInput,
  sources: LookupSources,
) {
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      instructions: airlineLookupInstructions,
      input: airlineLookupInput(input, sources),
      reasoning: { effort: 'low' },
      text: { format: airlineLookupFormat },
      max_output_tokens: 30_000,
      store: false,
    }),
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  if (!res.ok) {
    console.error(
      'OpenAI airline lookup failed:',
      res.status,
      await res.text(),
    );
    return err({ reason: 'LookupFailed' as const });
  }

  const response = responseSchema.safeParse(await res.json());
  if (!response.success || response.data.status !== 'completed') {
    console.error(
      'OpenAI airline lookup incomplete:',
      response.data?.status,
      response.data?.incomplete_details?.reason,
    );
    return err({ reason: 'LookupFailed' as const });
  }

  const answerText = response.data.output
    .filter((item) => item.type === 'message')
    .flatMap((item) => item.content ?? [])
    .find((part) => part.type === 'output_text')?.text;
  if (!answerText) return err({ reason: 'LookupFailed' as const });

  try {
    return ok(lookupAnswerSchema.parse(JSON.parse(answerText)));
  } catch (error) {
    console.error('OpenAI airline lookup answer is invalid:', error);
    return err({ reason: 'LookupFailed' as const });
  }
}

const isoDate = (value: string | null) =>
  value && z.iso.date().safeParse(value).success ? value : null;

const validYear = (value: number | null) =>
  value !== null && value >= 1900 && value <= 2100 ? value : null;

// Exactly one primary row, the first one marked or else the first row.
const withOnePrimary = <T extends { isPrimary: boolean }>(rows: T[]) => {
  const primary = Math.max(
    rows.findIndex((row) => row.isPrimary),
    0,
  );
  return rows.map((row, index) => ({ ...row, isPrimary: index === primary }));
};

/*
 * Picks the database airline the AI meant: the one holding the ICAO code
 * under that name, else the only one holding the code, else the only one
 * going by the name. Null when none or several match.
 */
async function resolveAirline(name: string, icao: string | null) {
  const code = icao?.toUpperCase().match(/^[A-Z]{3}$/)
    ? icao.toUpperCase()
    : null;
  const matches = await selectAirlinesByIcaoOrName(code, name);
  const only = <T>(rows: T[]) => (rows.length === 1 ? rows[0] : null);
  const match =
    only(matches.filter((row) => row.byIcao && row.byName)) ??
    only(matches.filter((row) => row.byIcao)) ??
    only(matches.filter((row) => row.byName));
  return match ? { id: match.id, name: match.name } : null;
}

/*
 * Turns the answer into airline form values. Values the form would reject
 * are dropped and related airlines linked to database entries, with a
 * warning for each problem instead of failing the lookup.
 */
async function toFormValues(
  answer: LookupAnswer,
  { airlineId, draft }: AirlineLookupInput,
) {
  const warnings: string[] = [];

  const designators = withOnePrimary(
    answer.designators.flatMap((designator) => {
      const icao = designator.icao.toUpperCase();
      if (!/^[A-Z]{3}$/.test(icao)) {
        warnings.push(
          `Left out ICAO code "${designator.icao}", it is not 3 letters.`,
        );
        return [];
      }
      return [
        {
          icao,
          callsign: designator.callsign?.toUpperCase() ?? null,
          note: designator.note,
          isPrimary: designator.isPrimary,
          validFrom: isoDate(designator.validFrom),
          validTo: isoDate(designator.validTo),
        },
      ];
    }),
  );
  const iataCodes = withOnePrimary(
    answer.iataCodes.flatMap((code) => {
      const iata = code.iata.toUpperCase();
      if (!/^[A-Z0-9]{2}$/.test(iata)) {
        warnings.push(
          `Left out IATA code "${code.iata}", it is not 2 letters or digits.`,
        );
        return [];
      }
      return [
        {
          iata,
          isPrimary: code.isPrimary,
          validFrom: isoDate(code.validFrom),
          validTo: isoDate(code.validTo),
        },
      ];
    }),
  );

  const country = answer.country?.toUpperCase() ?? null;
  const validCountry =
    country && /^[A-Z]{2}$/.test(country) && countries.alpha2ToAlpha3(country)
      ? country
      : null;
  if (country && !validCountry) {
    warnings.push(
      `Left out country "${answer.country}", it is not an ISO country code.`,
    );
  }

  let parent = answer.parentName
    ? await resolveAirline(answer.parentName, answer.parentIcao)
    : null;
  if (answer.parentName && !parent) {
    warnings.push(
      `Parent airline ${answer.parentName} was not found in the database, add it first to link it.`,
    );
  }
  if (parent && parent.id === airlineId) {
    warnings.push(
      'The AI gave the airline as its own parent, it was left out.',
    );
    parent = null;
  }

  const relations = (
    await Promise.all(
      answer.relations.map(async (relation) => {
        const airline = await resolveAirline(
          relation.airlineName,
          relation.airlineIcao,
        );
        if (!airline) {
          warnings.push(
            `Related airline ${relation.airlineName} was not found in the database, add it first to link it.`,
          );
          return [];
        }
        if (airline.id === airlineId) return [];
        return [
          {
            kind: relation.kind,
            airline,
            validFrom: isoDate(relation.validFrom),
            validTo:
              relation.kind === 'operates_for'
                ? isoDate(relation.validTo)
                : null,
          },
        ];
      }),
    )
  ).flat();

  const conflicts = await selectConflictingDesignators(
    designators,
    airlineId ?? undefined,
  );
  for (const { icao, airlineName } of conflicts) {
    warnings.push(
      `ICAO code ${icao} is held by ${airlineName} in the database for overlapping dates, fix one of them before saving.`,
    );
  }

  const airline: AirlineLookupResult['airline'] = {
    name: answer.name || draft.name,
    legalName: answer.legalName,
    type: answer.type,
    country: validCountry,
    foundedYear: validYear(answer.foundedYear),
    ceasedYear: validYear(answer.ceasedYear),
    parent,
    designators,
    iataCodes,
    names: answer.names
      .filter(({ name }) => name)
      .map((name) => ({
        kind: name.kind,
        name: name.name.slice(0, 255),
        validFrom: isoDate(name.validFrom),
        validTo: isoDate(name.validTo),
      })),
    relations,
  };
  return { airline, warnings };
}

export async function lookupAirline(input: AirlineLookupInput) {
  // Checked first, so Wikimedia is not queried for nothing
  const [configError, openai] = getIntegration('openai');
  if (configError) return err({ reason: 'Config' as const });
  const [, config] = getConfig();

  let sources: LookupSources | null;
  try {
    sources = await fetchLookupSources(input.draft);
  } catch (error) {
    console.error('Fetching airline lookup sources failed:', error);
    return err({ reason: 'SourcesFailed' as const });
  }
  if (!sources) return err({ reason: 'NoSources' as const });

  const [lookupError, answer] = await callOpenAi(
    openai.OPENAI_API_KEY,
    config?.OPENAI_MODEL || AIRLINE_LOOKUP_MODEL,
    input,
    sources,
  );
  if (lookupError) return err(lookupError);
  if (!answer.found) {
    return err({ reason: 'NotFound' as const, notes: answer.notes });
  }

  const { airline, warnings } = await toFormValues(answer, input);
  if (sources.articles.length === 0) {
    warnings.push(
      'The airline has no English or home language Wikipedia article, the values come from Wikidata only.',
    );
  }

  const result: AirlineLookupResult = {
    found: true,
    airline,
    notes: answer.notes.filter(Boolean).slice(0, 10),
    warnings,
    sources: sourceLinks(sources),
  };
  return ok(result);
}
