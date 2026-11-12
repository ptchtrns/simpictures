import 'server-only';

import { z } from 'zod';
import { generatePictureUrl } from '@simpictures/shared';
import {
  PUBLIC_API_PICTURE_COUNT,
  publicAircraftPicturesQuerySchema,
  publicAirportPicturesQuerySchema,
  publicApiErrorSchema,
  publicPictureSchema,
  type PublicPicture,
} from '@/schemas/publicApi.schema';

export type JSONSchema = z.core.JSONSchema.JSONSchema;

/*
 * OpenAPI 3.1 uses JSON Schema 2020-12, which is what Zod emits. Additional
 * properties stay allowed, new response fields must not break validators.
 */
function toSchema(schema: z.ZodType): JSONSchema {
  const { $schema: _, ...json } = z.toJSONSchema(schema, {
    override: ({ jsonSchema }) => {
      delete jsonSchema.additionalProperties;
    },
  });
  return json;
}

// Query parameters from the properties of a query object schema
function queryParameters(schema: z.ZodType) {
  const query = toSchema(schema);
  return Object.entries(query.properties ?? {}).map(([name, property]) => {
    const { description, ...rest } = property as JSONSchema;
    return {
      name,
      in: 'query' as const,
      required: query.required?.includes(name) ?? false,
      description,
      schema: rest,
    };
  });
}

const errorContent = {
  'application/json': {
    schema: { $ref: '#/components/schemas/Error' },
  },
};

// Every pictures endpoint answers the same way, only the query differs.
function picturesOperation({
  operationId,
  summary,
  description,
  query,
  example,
}: {
  operationId: string;
  summary: string;
  description: string;
  query: z.ZodType;
  example: PublicPicture;
}) {
  return {
    operationId,
    summary,
    description,
    parameters: queryParameters(query),
    responses: {
      '200': {
        description: `Up to ${PUBLIC_API_PICTURE_COUNT} pictures, newest first. No matching published pictures returns an empty \`data\` array.`,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['data'],
              properties: {
                data: {
                  type: 'array',
                  maxItems: PUBLIC_API_PICTURE_COUNT,
                  items: { $ref: '#/components/schemas/Picture' },
                },
              },
            },
            example: { data: [example] },
          },
        },
      },
      '400': {
        description:
          'A required parameter is missing or a parameter is invalid, `message` tells which.',
        content: errorContent,
      },
      '500': {
        description: 'Unexpected error, try again later.',
        content: errorContent,
      },
      '503': {
        description:
          'SimPictures is under maintenance or temporarily unavailable.',
        content: errorContent,
      },
    },
  };
}

/*
 * The public API as an OpenAPI document. Served as openapi.json and rendered
 * on /docs/api, both from this one build.
 */
export function buildPublicApiSpec() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? '';

  const exampleShared = {
    image: {
      full: generatePictureUrl(2, '0b7c...', 'full'),
      small: generatePictureUrl(2, '0b7c...', 'small'),
    },
    aspectRatio: '16/9',
    flightsim: 'Microsoft Flight Simulator 2024',
    author: { username: 'pilot', url: `${baseUrl}/member/pilot` },
    license: {
      name: 'CC BY-ND 4.0' as const,
      url: 'https://creativecommons.org/licenses/by-nd/4.0/',
    },
    attribution: 'Picture by pilot on SimPictures, licensed under CC BY-ND 4.0',
    publishedAt: '2026-11-10T14:32:05.000Z',
  };

  const aircraftExample = {
    ...exampleShared,
    id: 1234,
    url: `${baseUrl}/picture/1234`,
    title: 'Airbus A380-800 Taxiing at EDDF - Microsoft Flight Simulator 2024',
    registration: 'D-AIMA',
    aircraft: { name: 'AIRBUS A-380-800', typeDesignator: 'A388' },
    airport: { icao: 'EDDF', name: 'Frankfurt Main Airport' },
    airline: 'Lufthansa',
  } satisfies PublicPicture;

  const airportExample = {
    ...exampleShared,
    id: 1235,
    url: `${baseUrl}/picture/1235`,
    title: 'Control Tower at EDDF - Microsoft Flight Simulator 2024',
    registration: null,
    aircraft: { name: null, typeDesignator: null },
    airport: { icao: 'EDDF', name: 'Frankfurt Main Airport' },
    airline: null,
  } satisfies PublicPicture;

  return {
    openapi: '3.1.1',
    info: {
      title: 'SimPictures Public API',
      version: '1',
      description: `Published SimPictures pictures for other websites, apps and bots. Displayed pictures must follow the attribution requirements: ${baseUrl}/docs/api#2-attribution-requirements`,
    },
    externalDocs: { url: `${baseUrl}/docs/api` },
    servers: [{ url: `${baseUrl}/api/v1/public` }],
    paths: {
      '/pictures/aircraft': {
        get: picturesOperation({
          operationId: 'getAircraftPictures',
          summary: 'Aircraft pictures',
          description: `The latest ${PUBLIC_API_PICTURE_COUNT} published Aircraft category pictures of a registration, newest first.`,
          query: publicAircraftPicturesQuerySchema,
          example: aircraftExample,
        }),
      },
      '/pictures/airports': {
        get: picturesOperation({
          operationId: 'getAirportPictures',
          summary: 'Airport pictures',
          description: `The latest ${PUBLIC_API_PICTURE_COUNT} published Airport category pictures of an airport, newest first. Ground handling pictures are not included.`,
          query: publicAirportPicturesQuerySchema,
          example: airportExample,
        }),
      },
    },
    components: {
      schemas: {
        Picture: toSchema(publicPictureSchema),
        Error: toSchema(publicApiErrorSchema),
      },
    },
  };
}

export type PublicApiSpec = ReturnType<typeof buildPublicApiSpec>;
export type PublicApiOperation =
  PublicApiSpec['paths'][keyof PublicApiSpec['paths']]['get'];
