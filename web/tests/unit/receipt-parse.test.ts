import { describe, it, expect } from 'vitest';
import { parseReceiptText } from '@/lib/receipts/parse';

describe('parseReceiptText', () => {
  it('extracts total from a typical Mydin receipt', () => {
    const text = `
      MYDIN MART USJ
      Tarikh: 23/05/2026 14:32
      Item 1     12.30
      Item 2      5.50
      Item 3     69.60
      JUMLAH     87.40
      CASH      100.00
      CHANGE     12.60
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(8740);
    expect(r.date).toBeInstanceOf(Date);
    expect(r.date?.getUTCFullYear()).toBe(2026);
    expect(r.merchant).toMatch(/MYDIN/);
  });

  it('extracts total when label is "TOTAL"', () => {
    const text = `
      Starbucks KLCC
      2026-05-23
      Latte     18.00
      TOTAL     18.00
      Thanks!
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1800);
  });

  it('extracts total with "RM" prefix', () => {
    const text = `
      Quick Mart
      04 May 2026
      Bread RM 4.50
      Milk RM 7.20
      Total: RM 11.70
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1170);
  });

  it('falls back to largest number if no TOTAL/JUMLAH label', () => {
    const text = `
      Some merchant
      05/05/2026
      Item one     3.50
      Item two     2.00
      Item three  10.00
    `;
    const r = parseReceiptText(text);
    expect(r.total_cents).toBe(1000);
  });

  it('returns nulls when input is unreadable', () => {
    const r = parseReceiptText('!@#$%');
    expect(r.total_cents).toBeNull();
    expect(r.date).toBeNull();
  });

  it('parses YYYY-MM-DD date format', () => {
    const r = parseReceiptText('Foo\n2026-12-31\nTotal 5.00');
    expect(r.date?.toISOString().slice(0, 10)).toBe('2026-12-31');
  });

  it('parses DD/MM/YYYY date format', () => {
    const r = parseReceiptText('Foo\n31/12/2026\nTotal 5.00');
    expect(r.date?.toISOString().slice(0, 10)).toBe('2026-12-31');
  });
});
