import { describe, expect, it } from 'vitest';
import { formatCurrency, monthLabel } from './format';

describe('formatCurrency', () => {
  it('formats BDT with a sign when requested', () => {
    expect(formatCurrency(12500, true)).toContain('+');
    expect(formatCurrency(500, true)).toContain('500');
  });
});

describe('monthLabel', () => {
  it('formats a month for the selected report period', () => {
    expect(monthLabel('2026-08')).toContain('2026');
  });
});
