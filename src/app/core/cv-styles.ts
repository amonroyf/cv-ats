/**
 * Medidas compartidas por la vista previa (CSS) y el PDF.
 *
 * Un único origen evita que la hoja que se ve y la que se descarga se
 * desincronicen. Las unidades son px CSS a 96 dpi (las del CSS); el PDF las
 * convierte a puntos con `pxToPt`.
 */
export const PX_PER_PT = 96 / 72;

export function pxToPt(value: number): number {
  return value / PX_PER_PT;
}

export const CV_STYLE = {
  sheet: {
    /** 794px = 210mm a 96 dpi (A4). */
    widthPx: 794,
    /** 76px ≈ 20mm ≈ 0,8" a 96 dpi (57pt / 1140 twips en PDF y DOCX). */
    paddingXPx: 76,
    paddingYPx: 76,
  },
  /** line-height del documento. */
  lineHeight: 1.45,
  ink: '#111',
  fontFamily: `Arial, Helvetica, "Segoe UI", sans-serif`,
  header: {
    titleEm: 2,
    titleLineHeight: 1.15,
    titleSpacingPx: 0.3,
    titleAfterPx: 4,
    roleEm: 1.18,
    roleAfterPx: 8,
    contactEm: 0.9,
    contactGapPx: 14,
    contactRowGapPx: 4,
    paddingBottomPx: 10,
    rulePx: 2,
    marginBottomPx: 18,
  },
  section: {
    marginBottomPx: 18,
    titleEm: 1.09,
    titleSpacingPx: 0.6,
    titlePaddingPx: 3,
    titleRulePx: 1,
    titleMarginBottomPx: 10,
  },
  article: {
    entryEm: 1.045,
    entryAfterPx: 2,
    metaEm: 0.95,
    metaAfterPx: 6,
    bodyBeforePx: 2,
    bodyAfterPx: 2,
    jobGapPx: 14,
    cardGapPx: 12,
    educationGapPx: 8,
  },
  list: {
    /** Margen izquierdo de la lista (`article.job ul`). */
    marginPx: 18,
    /** Posición del punto de la viñeta. */
    markerPx: 6,
    /** Sangría del texto de la viñeta (y de sus líneas de continuación). */
    textIndentPx: 18,
    beforePx: 4,
    itemGapPx: 4,
  },
  skills: { gapPx: 4 },
  languages: { gapPx: 4 },
};
