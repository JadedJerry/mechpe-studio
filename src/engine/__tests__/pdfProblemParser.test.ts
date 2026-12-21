import { describe, expect, it } from 'vitest';
import { parsePdfProblemText } from '../pdfProblemParser';

describe('parsePdfProblemText', () => {
  it('splits numbered problems and extracts choices and numeric givens with units', () => {
    const sample = `
14. An air handler delivers 2,400 cfm of standard sea-level air across a cooling coil with a dry-bulb drop of 18 °F. Calculate the sensible cooling rate.
(A) 38,880 Btu/hr
(B) 46,656 Btu/hr
(C) 54,000 Btu/hr
(D) 62,200 Btu/hr

15. A 4 in Schedule 40 steel pipe carries 250 gpm of chilled water at 120 ft of head. Find the hydraulic horsepower.
(A) 5.2 hp
(B) 7.6 hp
`;
    const drafts = parsePdfProblemText(sample);
    expect(drafts.length).toBe(2);
    expect(drafts[0].choices.length).toBe(4);
    expect(drafts[0].givens.some((g) => g.value === '2400' && g.unit === 'cfm')).toBe(true);
    expect(drafts[0].givens.some((g) => g.value === '18' && g.unit === 'degF')).toBe(true);
    expect(drafts[1].givens.some((g) => g.value === '250' && g.unit === 'gpm')).toBe(true);
    expect(drafts[1].givens.some((g) => g.value === '120' && g.unit === 'ft')).toBe(true);
  });
});
