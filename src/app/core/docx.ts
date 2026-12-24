import { CvData } from '../models/cv.model';
import { escapeHtml } from './cv-document';
import { buildCvOutline, OutlineBlock } from './cv-outline';

/**
 * Generador DOCX nativo sin dependencias.
 * Un .docx es un ZIP con XML dentro; aquí se escribe el ZIP con entradas
 * almacenadas (sin compresión) y los archivos mínimos que Word exige:
 * [Content_Types].xml, _rels/.rels, word/document.xml, word/_rels/document.xml.rels
 * y word/styles.xml (estilo Normal por defecto).
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function buildZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const dosTime = 12 << 11; // 12:00
  const dosDate = (2026 - 1980) << 9 | (1 << 5) | 1; // 1 de enero de 2026

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // versión requerida
    lv.setUint16(6, 0, true); // flags
    lv.setUint16(8, 0, true); // método: almacenado
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, entry.data.length, true);
    lv.setUint32(22, entry.data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    localParts.push(local, entry.data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // versión hecha por
    cv.setUint16(6, 20, true); // versión requerida
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, entry.data.length, true);
    cv.setUint32(24, entry.data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // extra
    cv.setUint16(32, 0, true); // comentario
    cv.setUint16(34, 0, true); // disco
    cv.setUint16(36, 0, true); // attrs internos
    cv.setUint32(38, 0, true); // attrs externos
    cv.setUint32(42, offset, true); // offset del header local
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length + entry.data.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return concatBytes([...localParts, ...centralParts, eocd]);
}

/** Extrae las entradas de un ZIP generado por buildZip (para las pruebas). */
export function readZipEntries(zip: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const decoder = new TextDecoder();
  const entries = new Map<string, Uint8Array>();
  let offset = 0;

  while (offset + 4 <= zip.length && view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    if (method !== 0) throw new Error('Entrada ZIP comprimida no soportada');
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const name = decoder.decode(zip.subarray(offset + 30, offset + 30 + nameLength));
    const dataStart = offset + 30 + nameLength + extraLength;
    entries.set(name, zip.subarray(dataStart, dataStart + size));
    offset = dataStart + size;
  }

  return entries;
}

function xmlText(value: string): string {
  return escapeHtml(value);
}

function run(text: string, options: { bold?: boolean; italic?: boolean; size: number }): string {
  const props = [
    '<w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>',
    options.bold ? '<w:b/>' : '',
    options.italic ? '<w:i/>' : '',
    `<w:sz w:val="${options.size}"/>`,
    `<w:szCs w:val="${options.size}"/>`,
  ].join('');
  return `<w:r><w:rPr>${props}</w:rPr><w:t xml:space="preserve">${xmlText(text)}</w:t></w:r>`;
}

function paragraph(
  content: string,
  options: { before?: number; after?: number; indent?: boolean } = {},
): string {
  const spacing = `<w:spacing w:before="${options.before ?? 0}" w:after="${options.after ?? 80}"/>`;
  const indent = options.indent ? '<w:ind w:left="480"/>' : '';
  return `<w:p><w:pPr>${spacing}${indent}</w:pPr>${content}</w:p>`;
}

function blockToParagraph(block: OutlineBlock, bodySize: number): string {
  switch (block.kind) {
    case 'title':
      return paragraph(run(block.text, { bold: true, size: bodySize * 2 }), { after: 40 });
    case 'subtitle':
      return paragraph(run(block.text, { bold: true, size: Math.round(bodySize * 1.18) }), {
        after: 40,
      });
    case 'contact':
      return paragraph(run(block.text, { size: Math.round(bodySize * 0.9) }), { after: 160 });
    case 'heading':
      return paragraph(run(block.text.toUpperCase(), { bold: true, size: bodySize + 2 }), {
        before: 200,
        after: 80,
      });
    case 'entry':
      return paragraph(run(block.text, { bold: true, size: Math.round(bodySize * 1.05) }), {
        before: 80,
        after: 20,
      });
    case 'meta':
      return paragraph(run(block.text, { italic: true, size: Math.round(bodySize * 0.95) }), {
        after: 40,
      });
    case 'bullet':
      return paragraph(run(`• ${block.text}`, { size: bodySize }), { after: 40, indent: true });
    default:
      return paragraph(run(block.text, { size: bodySize }), { after: 80 });
  }
}

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;

const ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

const DOCUMENT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;

export function buildDocumentXml(cv: CvData): string {
  const bodySize = Math.round(cv.fontSize * 2); // puntos medios
  const paragraphs = buildCvOutline(cv)
    .map((block) => blockToParagraph(block, bodySize))
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1140" w:right="1140" w:bottom="1140" w:left="1140"/></w:sectPr></w:body></w:document>`;
}

export function buildDocxCv(cv: CvData): Uint8Array {
  const encoder = new TextEncoder();
  return buildZip([
    { name: '[Content_Types].xml', data: encoder.encode(CONTENT_TYPES) },
    { name: '_rels/.rels', data: encoder.encode(ROOT_RELS) },
    { name: 'word/document.xml', data: encoder.encode(buildDocumentXml(cv)) },
    { name: 'word/_rels/document.xml.rels', data: encoder.encode(DOCUMENT_RELS) },
    { name: 'word/styles.xml', data: encoder.encode(STYLES) },
  ]);
}
