import { describe, expect, it } from 'vitest';
import { pendingLines } from './pending-results.component';
import { caseElements, seriousText } from './rules';

describe('seriousText', () => {
  it('flags serious wording in English and Hindi', () => {
    expect(seriousText('Patient was hospitalised.')).toBe(true);
    expect(seriousText('रोगी को अस्पताल में भर्ती किया गया।')).toBe(true);
  });
  it('ignores negated wording', () => {
    expect(seriousText('Patient was not hospitalized; no seizure.')).toBe(false);
    expect(seriousText('मरीज को अस्पताल में भर्ती नहीं किया गया।')).toBe(false);
  });
});

describe('pendingLines', () => {
  it('finds awaited test reports only', () => {
    expect(pendingLines('Blood culture report is pending. Claim approval pending. No reports pending.'))
      .toEqual(['Blood culture report is pending.']);
  });
});

describe('caseElements', () => {
  it('marks missing elements', () => {
    const facts = JSON.stringify({ patient: { age: '42' }, reporter: { name: 'Not stated' }, product: { name: 'Zeta' } });
    expect(caseElements(facts).map(e => e.ok)).toEqual([true, false, true, false]);
  });
  it('copes with bad data', () => {
    expect(caseElements('').every(e => !e.ok)).toBe(true);
  });
});
