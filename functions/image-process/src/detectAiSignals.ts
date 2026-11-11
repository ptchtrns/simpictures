import { inflateSync } from 'node:zlib';

/*
 * Provenance metadata that says generative AI made or changed the image. Only
 * explicit AI markers count, plain editor edits (Photoshop, Lightroom etc.)
 * carry other source types and pass. Absence proves nothing, metadata is easy
 * to strip, so this only catches images that still declare it.
 */

// IPTC digital source types written to XMP and C2PA actions by AI tools.
const AI_SOURCE_TYPES = [
  'trainedAlgorithmicMedia',
  'compositeWithTrainedAlgorithmicMedia',
];

// PNG text chunk keywords written by Stable Diffusion front ends.
const GENERATOR_PNG_KEYWORDS = [
  'parameters', // A1111, Forge
  'prompt', // ComfyUI
  'workflow', // ComfyUI
  'invokeai_metadata',
  'sd-metadata',
  'Dream',
];

// A1111 JPEG output stores its parameters in EXIF UserComment.
const SD_PARAMETERS_MARKER = 'Sampler: ';

const XMP_NAMESPACES = [
  'http://ns.adobe.com/xap/1.0/\0',
  'http://ns.adobe.com/xmp/extension/\0',
];

type ImageMetadata = {
  /* C2PA manifest store (JUMBF). The signature is not validated: a forged AI
   * claim only gets the uploader's own picture rejected. */
  c2pa: Buffer[];
  xmp: Buffer[];
  exif: Buffer[];
  texts: { keyword: string; text: string }[];
};

function readPngText(type: string, data: Buffer) {
  const nul = data.indexOf(0);
  if (nul < 0) return null;
  const keyword = data.toString('latin1', 0, nul);
  try {
    if (type === 'tEXt')
      return { keyword, text: data.toString('latin1', nul + 1) };
    if (type === 'zTXt')
      return {
        keyword,
        text: inflateSync(data.subarray(nul + 2)).toString('latin1'),
      };
    // iTXt: compression flag and method, then language tag and translated keyword.
    const compressed = data[nul + 1] === 1;
    const langEnd = data.indexOf(0, nul + 3);
    const textStart = data.indexOf(0, langEnd + 1) + 1;
    if (langEnd < 0 || textStart === 0) return null;
    const raw = data.subarray(textStart);
    return {
      keyword,
      text: (compressed ? inflateSync(raw) : raw).toString('utf8'),
    };
  } catch {
    return null;
  }
}

// Walks every chunk, metadata after IDAT is as valid as before it.
function readPng(buffer: Buffer): ImageMetadata {
  const meta: ImageMetadata = { c2pa: [], xmp: [], exif: [], texts: [] };
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('latin1', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'caBX') meta.c2pa.push(data);
    else if (type === 'eXIf') meta.exif.push(data);
    else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      const entry = readPngText(type, data);
      if (entry?.keyword === 'XML:com.adobe.xmp')
        meta.xmp.push(Buffer.from(entry.text));
      else if (entry) meta.texts.push(entry);
    } else if (type === 'IEND') break;
    offset += 12 + length;
  }
  return meta;
}

/*
 * C2PA splits its JUMBF over APP11 packets, each continuation repeating the
 * 8-byte superbox header, so packets are joined back in sequence order.
 */
function readJpeg(buffer: Buffer): ImageMetadata {
  const meta: ImageMetadata = { c2pa: [], xmp: [], exif: [], texts: [] };
  const packets: { box: number; seq: number; data: Buffer }[] = [];
  let offset = 2;
  while (offset + 4 <= buffer.length && buffer[offset] === 0xff) {
    const marker = buffer[offset + 1];
    // Start of scan, metadata segments all come before it.
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    const segment = buffer.subarray(offset + 4, offset + 2 + length);
    if (marker === 0xe1) {
      if (segment.toString('latin1', 0, 6) === 'Exif\0\0')
        meta.exif.push(segment);
      const ns = XMP_NAMESPACES.find(
        (n) => segment.toString('latin1', 0, n.length) === n,
      );
      if (ns) meta.xmp.push(segment.subarray(ns.length));
    } else if (
      marker === 0xeb &&
      segment.length > 8 &&
      segment.toString('latin1', 0, 2) === 'JP'
    ) {
      // 'JP' common identifier, box instance and packet sequence number.
      packets.push({
        box: segment.readUInt16BE(2),
        seq: segment.readUInt32BE(4),
        data: segment.subarray(8),
      });
    }
    offset += 2 + length;
  }

  packets.sort((a, b) => a.box - b.box || a.seq - b.seq);
  packets.forEach((packet, i) => {
    const continues = i > 0 && packets[i - 1].box === packet.box;
    meta.c2pa.push(continues ? packet.data.subarray(8) : packet.data);
  });
  if (meta.c2pa.length) meta.c2pa = [Buffer.concat(meta.c2pa)];
  return meta;
}

function sourceTypeMatches(data: Buffer[], prefix: string): string[] {
  const joined = Buffer.concat(data);
  return AI_SOURCE_TYPES.filter((type) =>
    joined.includes(`digitalsourcetype/${type}`),
  ).map((type) => `${prefix}:${type}`);
}

/**
 * Returns the AI provenance markers found in an original JPEG or PNG upload,
 * empty when none. Must run before transcoding, which drops metadata.
 */
export function detectAiSignals(buffer: Buffer): string[] {
  const meta = buffer[0] === 0x89 ? readPng(buffer) : readJpeg(buffer);
  const signals = [
    ...sourceTypeMatches(meta.c2pa, 'c2pa'),
    ...sourceTypeMatches(meta.xmp, 'xmp'),
  ];

  for (const { keyword, text } of meta.texts) {
    if (GENERATOR_PNG_KEYWORDS.includes(keyword))
      signals.push(`png:${keyword}`);
    else if (keyword === 'Software' && text.includes('NovelAI'))
      signals.push('png:NovelAI');
  }

  // UserComment is ASCII or UTF-16 in either byte order.
  const exif = Buffer.concat(meta.exif);
  const utf16 = Buffer.from(SD_PARAMETERS_MARKER, 'utf16le');
  if (
    [
      Buffer.from(SD_PARAMETERS_MARKER),
      utf16,
      Buffer.from(utf16).swap16(),
    ].some((marker) => exif.includes(marker))
  )
    signals.push('exif:parameters');

  return signals;
}
