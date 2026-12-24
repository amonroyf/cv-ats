import { createSampleCv } from './cv-factory';
import { buildDocxCv, buildDocumentXml, crc32, readZipEntries } from './docx';

describe('docx', () => {
  it('computes known CRC32 checksums', () => {
    const encoder = new TextEncoder();
    expect(crc32(encoder.encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array(0))).toBe(0);
  });

  it('produces a readable ZIP with the required parts including styles', () => {
    const zip = buildDocxCv(createSampleCv());
    // Firma ZIP local: PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(3);
    expect(zip[3]).toBe(4);

    const entries = readZipEntries(zip);
    expect([...entries.keys()].sort()).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'word/_rels/document.xml.rels',
      'word/document.xml',
      'word/styles.xml',
    ]);
    const decoder = new TextDecoder();
    expect(decoder.decode(entries.get('word/styles.xml'))).toContain('w:styleId="Normal"');
    expect(decoder.decode(entries.get('[Content_Types].xml'))).toContain('/word/styles.xml');
    expect(decoder.decode(entries.get('word/_rels/document.xml.rels'))).toContain('styles.xml');
  });

  it('uses 20mm margins (1140 twips)', () => {
    const xml = buildDocumentXml(createSampleCv());
    expect(xml).toContain('<w:pgMar w:top="1140" w:right="1140" w:bottom="1140" w:left="1140"/>');
  });

  it('renders the CV name, section headings and bullets as WordprocessingML', () => {
    const xml = buildDocumentXml(createSampleCv());
    expect(xml).toContain('<w:document');
    expect(xml).toContain('Camila Andrea Fuentes Soto');
    expect(xml).toContain('EXPERIENCIA LABORAL');
    expect(xml).toContain('• Supervisé el triage');
    expect(xml).toContain('<w:pgSz w:w="11906" w:h="16838"/>');
  });

  it('escapes user input in the DOCX XML', () => {
    const cv = createSampleCv();
    cv.header.fullName = '<script>alert("x")</script>';
    const xml = buildDocumentXml(cv);
    expect(xml).not.toContain('<script>');
    expect(xml).toContain('&lt;script&gt;');
  });
});
