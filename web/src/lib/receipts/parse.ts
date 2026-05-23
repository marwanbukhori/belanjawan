import { parseMyrToCents } from '@/lib/money';

export type ReceiptDraft = {
  merchant: string | null;
  total_cents: number | null;
  date: Date | null;
  confidence: number;       // 0..1
  raw_text: string;
};

const totalLabelPatterns = [
  /\b(?:jumlah|grand\s*total|total|amount\s+due|amaun)\b[^\n]*?(?:rm\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d{2})|\d+\.\d{2})/i,
];

const allAmountPattern = /(?:rm\s*)?(\d{1,3}(?:,\d{3})*\.\d{2})/gi;

function extractTotal(text: string): number | null {
  for (const re of totalLabelPatterns) {
    const m = text.match(re);
    if (m && m[1]) {
      try {
        return parseMyrToCents(m[1]);
      } catch {
        // continue
      }
    }
  }
  // Fallback: largest decimal amount in the text
  const matches = Array.from(text.matchAll(allAmountPattern));
  const cents = matches
    .map((m) => {
      try { return parseMyrToCents(m[1]); } catch { return 0; }
    })
    .filter((c) => c > 0);
  if (cents.length === 0) return null;
  return Math.max(...cents);
}

function extractDate(text: string): Date | null {
  // ISO: 2026-05-23
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const d = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    if (!isNaN(d.getTime())) return d;
  }
  // DD/MM/YYYY  (Malaysian convention)
  const dmy = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (dmy) {
    const d = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
    if (!isNaN(d.getTime())) return d;
  }
  // "23 May 2026" / "04 May 2026"
  const written = text.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i);
  if (written) {
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };
    const monthIndex = months[written[2].toLowerCase().slice(0, 3)];
    const d = new Date(Date.UTC(Number(written[3]), monthIndex, Number(written[1])));
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function extractMerchant(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  // First non-empty line is usually the merchant
  return lines[0].slice(0, 80);
}

export function parseReceiptText(rawText: string): ReceiptDraft {
  const text = rawText.normalize('NFKC');
  const total_cents = extractTotal(text);
  const date = extractDate(text);
  const merchant = extractMerchant(text);
  // Crude confidence: 1.0 if all three present, 0.66 if two, 0.33 if one, 0 if none.
  const presentCount = (total_cents != null ? 1 : 0) + (date != null ? 1 : 0) + (merchant != null ? 1 : 0);
  const confidence = presentCount / 3;
  return { merchant, total_cents, date, confidence, raw_text: rawText };
}
