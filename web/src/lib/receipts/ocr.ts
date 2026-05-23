import { parseReceiptText, type ReceiptDraft } from './parse';

export type OcrProgress = { status: string; progress: number /* 0..1 */ };

/**
 * Run OCR on an image File/Blob in the browser and return a structured draft.
 * Loads Tesseract.js dynamically (it's a heavy dep — only fetched when called).
 */
export async function extractReceipt(
  image: File | Blob,
  onProgress?: (p: OcrProgress) => void,
): Promise<ReceiptDraft> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', undefined, {
    logger: (m: { status: string; progress: number }) => {
      if (onProgress) onProgress({ status: m.status, progress: m.progress });
    },
  });

  try {
    const { data } = await worker.recognize(image);
    const draft = parseReceiptText(data.text);
    // Blend Tesseract's per-page confidence with our heuristic confidence
    const ocrConfidence = (data.confidence ?? 0) / 100;
    return { ...draft, confidence: (draft.confidence + ocrConfidence) / 2 };
  } finally {
    await worker.terminate();
  }
}
