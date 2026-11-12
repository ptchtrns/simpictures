import type {
  JSONSchema,
  PublicApiOperation,
} from '@/services/publicApi/openapi.service';
import {
  DocsCode,
  DocsTable,
  DocsTd,
  DocsTh,
  DocsThead,
  DocsTr,
} from './CustomMDXComponents';

const FORMAT_LABELS: Record<string, string> = {
  uri: 'URL',
  'date-time': 'ISO 8601 date-time',
};

// Descriptions are CommonMark in OpenAPI, only inline code is used in them.
function InlineText({ text }: { text?: string }) {
  return text
    ?.split(/(`[^`]+`)/)
    .map((part, i) =>
      part.startsWith('`') ? (
        <DocsCode key={i}>{part.slice(1, -1)}</DocsCode>
      ) : (
        part
      ),
    );
}

// Zod writes nullable strings as a type list, nullable formats as anyOf
function typeLabel(schema: JSONSchema): string {
  if (schema.anyOf) return schema.anyOf.map(typeLabel).join(' or ');
  if (schema.enum) return schema.enum.map((v) => `\`${v}\``).join(' or ');
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  return types
    .map((type) => {
      if (type === 'null') return '`null`';
      if (type === 'string' && schema.format)
        return FORMAT_LABELS[schema.format] ?? type;
      return type;
    })
    .join(' or ');
}

// Nested objects become dotted rows, e.g. image.full
function fieldRows(
  schema: JSONSchema,
  prefix = '',
): { name: string; schema: JSONSchema }[] {
  return Object.entries(schema.properties ?? {}).flatMap(([key, child]) => {
    if (typeof child === 'boolean') return [];
    const name = `${prefix}${key}`;
    return child.type === 'object' && child.properties
      ? fieldRows(child, `${name}.`)
      : [{ name, schema: child }];
  });
}

export const SchemaFieldsTable = ({ schema }: { schema: JSONSchema }) => (
  <DocsTable>
    <DocsThead>
      <DocsTr>
        <DocsTh>Field</DocsTh>
        <DocsTh>Type</DocsTh>
        <DocsTh>Description</DocsTh>
      </DocsTr>
    </DocsThead>
    <tbody>
      {fieldRows(schema).map((row) => (
        <DocsTr key={row.name}>
          <DocsTd>
            <DocsCode>{row.name}</DocsCode>
          </DocsTd>
          <DocsTd>
            <InlineText text={typeLabel(row.schema)} />
          </DocsTd>
          <DocsTd>
            <InlineText text={row.schema.description} />
          </DocsTd>
        </DocsTr>
      ))}
    </tbody>
  </DocsTable>
);

export const ParametersTable = ({
  operation,
}: {
  operation: PublicApiOperation;
}) => (
  <DocsTable>
    <DocsThead>
      <DocsTr>
        <DocsTh>Parameter</DocsTh>
        <DocsTh>Required</DocsTh>
        <DocsTh>Description</DocsTh>
      </DocsTr>
    </DocsThead>
    <tbody>
      {operation.parameters.map((parameter) => (
        <DocsTr key={parameter.name}>
          <DocsTd>
            <DocsCode>{parameter.name}</DocsCode>
          </DocsTd>
          <DocsTd>{parameter.required ? 'Yes' : 'No'}</DocsTd>
          <DocsTd>
            <InlineText text={parameter.description} />
          </DocsTd>
        </DocsTr>
      ))}
    </tbody>
  </DocsTable>
);

export const ResponsesTable = ({
  operation,
}: {
  operation: PublicApiOperation;
}) => (
  <DocsTable>
    <DocsThead>
      <DocsTr>
        <DocsTh>Status</DocsTh>
        <DocsTh>Meaning</DocsTh>
      </DocsTr>
    </DocsThead>
    <tbody>
      {Object.entries(operation.responses).map(([status, response]) => (
        <DocsTr key={status}>
          <DocsTd>
            <DocsCode>{status}</DocsCode>
          </DocsTd>
          <DocsTd>
            <InlineText text={response.description} />
          </DocsTd>
        </DocsTr>
      ))}
    </tbody>
  </DocsTable>
);
