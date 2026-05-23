import { describe, it, expect } from 'vitest';
import { parseMyrToCents, formatCentsAsMyr, formatCentsCompact } from '@/lib/money';

describe('parseMyrToCents', () => {
  it.each([
    ['12.34', 1234],
    ['12', 1200],
    ['0.05', 5],
    ['1,234.56', 123456],
    ['  42.10 ', 4210],
  ])('parses %s to %i cents', (input, expected) => {
    expect(parseMyrToCents(input)).toBe(expected);
  });

  it('rejects invalid input', () => {
    expect(() => parseMyrToCents('abc')).toThrow();
    expect(() => parseMyrToCents('-1')).toThrow();
    expect(() => parseMyrToCents('1.234')).toThrow(); // too many decimals
  });
});

describe('formatCentsAsMyr', () => {
  it.each([
    [1234, 'RM 12.34'],
    [50, 'RM 0.50'],
    [123456, 'RM 1,234.56'],
    [0, 'RM 0.00'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatCentsAsMyr(cents)).toBe(expected);
  });
});

describe('formatCentsCompact', () => {
  it.each([
    [1234, 'RM 12'],
    [49, 'RM 0'],
    [123456, 'RM 1,235'],
  ])('formats %i cents compactly as %s', (cents, expected) => {
    expect(formatCentsCompact(cents)).toBe(expected);
  });
});
