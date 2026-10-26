// Downloads FAA Order JO 7360.1 (Aircraft Type Designators) and parses its
// appendices into JSON. Appendix A (designator decode) and Appendix D
// (manufacturer decode) are parsed; B and C are inverse indexes of A.
// Cells are read from the PDF structure tree (tagged PDF), so multi-line cells
// keep their row grouping. Not parsed: the underline that marks designators of
// aircraft weighing 19,000 pounds or less.
import { writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const ORDER_URL =
  'https://www.faa.gov/regulations_policies/orders_notices/index.cfm/go/document.information/documentID/1043797';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const TYPES_JSON = path.join(DATA_DIR, 'aircraft-types.json');
const MANUFACTURERS_JSON = path.join(DATA_DIR, 'aircraft-manufacturers.json');

const CLASSES = {
  'Fixed-wing': 'fixed_wing',
  Gyroplane: 'gyroplane',
  Helicopter: 'helicopter',
  'Powered-lift': 'powered_lift',
} as const;
// Class prefix on fixed-wing aircraft, no prefix means landplane.
const FIXED_WING_PREFIXES = { '@': 'amphibian', $: 'seaplane' } as const;
const ENGINE_TYPES = {
  E: 'electric',
  J: 'jet',
  P: 'piston',
  R: 'rocket',
  T: 'turboprop',
} as const;
const WEIGHT_CLASSES = {
  J: 'super',
  H: 'heavy',
  L: 'large',
  S: 'small',
} as const;
const WTC = {
  Super: 'super',
  Heavy: 'heavy',
  Medium: 'medium',
  Light: 'light',
} as const;
const SRS = { I: 1, II: 2, III: 3 } as const;

type StructNode = {
  role?: string;
  type?: string;
  id?: string;
  children?: StructNode[];
};

type Row = { header: boolean; cells: string[][] };

export type AircraftModel = { manufacturer: string | null; model: string };

// Special designators (BALL, GLID, ZZZZ, etc.) have no class, engine or WTC.
export type AircraftType = {
  designator: string;
  singlePilotMilitaryJet: boolean;
  class: (typeof CLASSES)[keyof typeof CLASSES] | null;
  fixedWingType:
    | 'landplane'
    | (typeof FIXED_WING_PREFIXES)[keyof typeof FIXED_WING_PREFIXES]
    | null;
  engineCount: number | null;
  // Two engines driving a single propeller ("C" in the order)
  enginesCoupled: boolean;
  engineType: (typeof ENGINE_TYPES)[keyof typeof ENGINE_TYPES] | null;
  // Not yet assigned for some recently added types
  weightClass: (typeof WEIGHT_CLASSES)[keyof typeof WEIGHT_CLASSES] | null;
  // 12,500-41,000 pounds ("+" in the order)
  weightClassPlus: boolean;
  wtc: (typeof WTC)[keyof typeof WTC][];
  cwt: string | null;
  srs: (typeof SRS)[keyof typeof SRS] | null;
  lahso: number | null;
  models: AircraftModel[];
};

export type Manufacturer = {
  name: string;
  fullNames: { name: string; country: string | null }[];
  seeAlso: string[];
};

const errors: string[] = [];
const unknownManufacturers = new Map<string, number>();

const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
// Appendix D spells names without diacritics, Appendix A does not always.
// Keeps the length of an NFC string.
const fold = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();

async function fetchPdfUrl() {
  const res = await fetch(ORDER_URL);
  if (!res.ok) {
    throw new Error(
      `Failed to load order page: ${res.status} ${res.statusText}`,
    );
  }
  const html = await res.text();
  const match = html.match(/href="([^"]+\/documentLibrary\/[^"]+\.pdf)"/i);
  if (!match) throw new Error('PDF link not found on the order page.');
  return new URL(match[1], ORDER_URL).toString();
}

async function fetchPdf(url: string) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download PDF: ${res.status} ${res.statusText}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

// Reads every table row of the document. Each cell is a list of its paragraphs.
async function readTableRows(data: Uint8Array) {
  const doc = await getDocument({ data, verbosity: 0 }).promise;
  const tables: { columns: string[]; rows: Row[] }[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tree = (await page.getStructTree()) as StructNode | null;
    if (!tree) continue;

    const content = await page.getTextContent({ includeMarkedContent: true });
    const textById = new Map<string, string>();
    let currentId: string | null = null;
    for (const item of content.items) {
      if ('type' in item) {
        if (item.type === 'beginMarkedContentProps')
          currentId = item.id ?? null;
        else if (item.type === 'endMarkedContent') currentId = null;
        continue;
      }
      if (!currentId) continue;
      // Line breaks after a hyphen join without a space.
      const text =
        item.str + (item.hasEOL && !item.str.endsWith('-') ? ' ' : '');
      textById.set(currentId, (textById.get(currentId) ?? '') + text);
    }

    const textOf = (node: StructNode): string =>
      node.type === 'content'
        ? (textById.get(node.id!) ?? '')
        : (node.children ?? []).map(textOf).join('');

    const cellOf = (node: StructNode) => {
      const children = node.children ?? [];
      const paragraphs = children.some((c) => c.role === 'P')
        ? children.filter((c) => c.role === 'P')
        : [node];
      return paragraphs.map((n) => clean(textOf(n))).filter(Boolean);
    };

    const rowsOf = (node: StructNode, header: boolean): Row[] =>
      (node.children ?? []).flatMap((child) => {
        if (child.role === 'TR') {
          return [
            {
              header,
              cells: (child.children ?? [])
                .filter((c) => c.role === 'TH' || c.role === 'TD')
                .map(cellOf),
            },
          ];
        }
        return rowsOf(child, header || child.role === 'THead');
      });

    const visit = (node: StructNode) => {
      if (node.role === 'Table') {
        const rows = rowsOf(node, false);
        const headerRow = rows.find((r) => r.header) ?? rows[0];
        tables.push({
          columns: headerRow?.cells.map((c) => c.join(' ')) ?? [],
          rows: rows.filter((r) => !r.header),
        });
        return;
      }
      (node.children ?? []).forEach(visit);
    };
    visit(tree);
  }

  return tables;
}

function parseManufacturers(rows: Row[]) {
  const manufacturers: Manufacturer[] = [];

  for (const { cells } of rows) {
    const [nameCell = [], fullNamesCell = []] = cells;
    const name = nameCell.join(' ');
    // Row split across pages continues the previous manufacturer.
    const target = name
      ? { name, fullNames: [], seeAlso: [] }
      : manufacturers[manufacturers.length - 1];
    if (!target) {
      errors.push(`Appendix D: continuation row without a manufacturer.`);
      continue;
    }
    if (name) manufacturers.push(target);

    for (const line of fullNamesCell) {
      const see = line.match(/^see (.+)$/);
      if (see) {
        target.seeAlso.push(...see[1].split(/,\s*|\s+and\s+/).map(clean));
        continue;
      }
      const country = line.match(/^(.*\S)\s*\(([^()]+)\)$/);
      target.fullNames.push(
        country
          ? { name: country[1], country: country[2] }
          : { name: line, country: null },
      );
    }
  }

  return manufacturers;
}

// Typos in Appendix A, corrected from Appendix B.
const MODEL_CORRECTIONS: Record<string, AircraftModel> = {
  'AIRFRAMES-DAKOTA, CUB S-18 Super 18': {
    manufacturer: 'AIRFRAMES-DAKOTA CUB',
    model: 'S-18 Super 18',
  },
  'CESSN, 182': { manufacturer: 'CESSNA', model: '182' },
  'NURTANIO N, S-332 Super Puma': {
    manufacturer: 'NURTANIO',
    model: 'NAS-332 Super Puma',
  },
};

function parseModel(line: string, manufacturerNames: string[]): AircraftModel {
  if (MODEL_CORRECTIONS[line]) return MODEL_CORRECTIONS[line];
  const folded = fold(line);
  const hasComma = line.includes(',');
  // Longest known manufacturer name followed by a comma, or by a period or
  // space when the line has no comma.
  for (const name of manufacturerNames) {
    const foldedName = fold(name);
    if (!folded.startsWith(foldedName)) continue;
    const separator = folded
      .slice(foldedName.length)
      .match(hasComma ? /^\s*,\s*/ : /^\s*[.]?\s+/);
    if (separator) {
      return {
        manufacturer: name,
        model: line.slice(foldedName.length + separator[0].length),
      };
    }
  }
  const match = line.match(/^(.+?)\s*,\s*(.+)$/);
  if (match) {
    unknownManufacturers.set(
      match[1],
      (unknownManufacturers.get(match[1]) ?? 0) + 1,
    );
    return { manufacturer: match[1], model: match[2] };
  }
  errors.push(`Appendix A: no manufacturer in "${line}".`);
  return { manufacturer: null, model: line };
}

function parseAircraftTypes(rows: Row[], manufacturerNames: string[]) {
  const types: AircraftType[] = [];

  for (const { cells } of rows) {
    const [designatorCell, classCell, engineCell, wtcCell, cwtCell, srsCell] =
      cells.slice(0, 6).map((c) => c.join(' '));
    const lahsoCell = cells[6]?.join(' ') ?? '';
    const models = (cells[7] ?? []).map((line) =>
      parseModel(line, manufacturerNames),
    );

    // Row split across pages continues the previous designator.
    if (!designatorCell) {
      const previous = types[types.length - 1];
      if (!previous) {
        errors.push('Appendix A: continuation row without a designator.');
        continue;
      }
      previous.models.push(...models);
      continue;
    }

    const designator = designatorCell.match(/^([A-Z0-9]{2,4})(\*?)$/);
    const classMatch = classCell?.match(/^([@$]?)(.+)$/);
    const engine = engineCell?.match(/^(\d+|C)([A-Z])\/([A-Z]?)(\+?)$/);
    const wtc = wtcCell
      ? wtcCell.split('/').map((w) => WTC[w as keyof typeof WTC])
      : [];
    const aircraftClass = classMatch
      ? CLASSES[classMatch[2] as keyof typeof CLASSES]
      : null;
    const engineType = engine
      ? ENGINE_TYPES[engine[2] as keyof typeof ENGINE_TYPES]
      : null;
    const weightClass = engine?.[3]
      ? WEIGHT_CLASSES[engine[3] as keyof typeof WEIGHT_CLASSES]
      : null;
    const srs = srsCell ? SRS[srsCell as keyof typeof SRS] : null;
    const lahso = lahsoCell ? Number(lahsoCell) : null;

    const invalid = [
      !designator && `designator "${designatorCell}"`,
      aircraftClass === undefined && `class "${classCell}"`,
      ((engineCell && !engine) ||
        engineType === undefined ||
        weightClass === undefined) &&
        `engine "${engineCell}"`,
      wtc.some((w) => !w) && `WTC "${wtcCell}"`,
      srs === undefined && `SRS "${srsCell}"`,
      lahso !== null && !Number.isInteger(lahso) && `LAHSO "${lahsoCell}"`,
      models.length === 0 && 'no models',
    ].filter(Boolean);
    if (invalid.length > 0) {
      errors.push(
        `Appendix A ${designatorCell}: invalid ${invalid.join(', ')}.`,
      );
      continue;
    }

    const prefix = (classMatch?.[1] ?? '') as
      keyof typeof FIXED_WING_PREFIXES | '';
    types.push({
      designator: designator![1],
      singlePilotMilitaryJet: designator![2] === '*',
      class: aircraftClass,
      fixedWingType:
        aircraftClass === 'fixed_wing'
          ? prefix
            ? FIXED_WING_PREFIXES[prefix]
            : 'landplane'
          : null,
      engineCount: engine ? (engine[1] === 'C' ? 2 : Number(engine[1])) : null,
      enginesCoupled: engine?.[1] === 'C',
      engineType,
      weightClass,
      weightClassPlus: engine?.[4] === '+',
      wtc: wtc as AircraftType['wtc'],
      cwt: cwtCell || null,
      srs,
      lahso,
      models,
    });
  }

  const seen = new Set<string>();
  for (const type of types) {
    if (seen.has(type.designator)) {
      errors.push(`Appendix A: duplicate designator ${type.designator}.`);
    }
    seen.add(type.designator);

    // Corrections can repeat a model already listed under the type.
    const seenModels = new Set<string>();
    type.models = type.models.filter((m) => {
      const key = `${m.manufacturer}\n${m.model}`;
      if (seenModels.has(key)) return false;
      seenModels.add(key);
      return true;
    });
  }

  return types;
}

async function main() {
  const pdfUrl = await fetchPdfUrl();
  console.log(`Downloading ${pdfUrl}`);
  const tables = await readTableRows(await fetchPdf(pdfUrl));

  // Appendix tables are recognised by their header row.
  const rowsWhere = (test: (columns: string[]) => boolean) =>
    tables.filter((t) => test(t.columns)).flatMap((t) => t.rows);
  const typeRows = rowsWhere(
    (c) => c[0] === 'Type Designator' && c.length === 8,
  );
  const manufacturerRows = rowsWhere((c) => c[0] === 'Common Name');

  const manufacturers = parseManufacturers(manufacturerRows);
  const manufacturerNames = manufacturers
    .map((m) => m.name)
    .sort((a, b) => b.length - a.length);
  const types = parseAircraftTypes(typeRows, manufacturerNames);

  // Names missing from Appendix D or spelled differently there
  if (unknownManufacturers.size > 0) {
    console.warn(
      `${unknownManufacturers.size} manufacturer(s) not in Appendix D, kept as written:`,
    );
    for (const [name, count] of unknownManufacturers) {
      console.warn(`  "${name}" (${count} model(s))`);
    }
  }

  if (errors.length > 0) {
    console.warn(`${errors.length} issue(s):`);
    errors.forEach((e) => console.warn(`  ${e}`));
  }

  writeFileSync(TYPES_JSON, JSON.stringify(types, null, 2) + '\n');
  writeFileSync(
    MANUFACTURERS_JSON,
    JSON.stringify(manufacturers, null, 2) + '\n',
  );

  console.log(`Wrote ${types.length} aircraft type(s) → ${TYPES_JSON}`);
  console.log(
    `Wrote ${manufacturers.length} manufacturer(s) → ${MANUFACTURERS_JSON}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
