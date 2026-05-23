export function parseMyrToCents(input: string): number {
  const trimmed = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new Error(`Invalid money input: "${input}"`);
  }
  const [whole, frac = ''] = trimmed.split('.');
  const paddedFrac = frac.padEnd(2, '0').slice(0, 2);
  return parseInt(whole, 10) * 100 + parseInt(paddedFrac || '0', 10);
}

const myrFormatter = new Intl.NumberFormat('en-MY', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCentsAsMyr(cents: number): string {
  return `RM ${myrFormatter.format(cents / 100)}`;
}

const compactFormatter = new Intl.NumberFormat('en-MY', {
  maximumFractionDigits: 0,
});

export function formatCentsCompact(cents: number): string {
  return `RM ${compactFormatter.format(Math.round(cents / 100))}`;
}
