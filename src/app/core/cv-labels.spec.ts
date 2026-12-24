import { formatMonth, formatRange } from './cv-labels';

describe('cv-labels', () => {
  it('writes date ranges with a spaced hyphen consistently', () => {
    const range = formatRange('2024-01', '2025-06', false, 'es');
    expect(range).toBe('Enero 2024 - Junio 2025');
    expect(range).not.toContain('–');
    expect(formatRange('2024-01', '2025-06', false, 'en')).toBe('January 2024 - June 2025');
  });

  it('uses the present tense label for current roles', () => {
    expect(formatRange('2023-02', '', true, 'es')).toContain('Actualidad');
    expect(formatRange('2023-02', '', true, 'en')).toContain('Present');
  });

  it('falls back to empty when the date is not month-year', () => {
    expect(formatMonth('2020', 'en')).toBe('');
    expect(formatMonth('bad', 'en')).toBe('');
    expect(formatMonth('2020-03', 'en')).toBe('March 2020');
  });
});
