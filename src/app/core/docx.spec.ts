import { createSampleCv } from './cv-factory';
import { buildDocxCv, buildDocumentXml, crc32, readZipEntries } from './docx';

describe('docx', () => {
  it('computes known CRC32 checksums', () => {
    const encoder = new TextEncoder();
    expect(crc32(encoder.encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array(0))).toBe(0);
  });

  it('produces a readable ZIP with the three required parts', () => {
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
      'word/document.xml',
    ]);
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
