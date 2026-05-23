'use client';

import { useEffect, useState } from 'react';
import { extractReceipt, type OcrProgress } from '@/lib/receipts/ocr';
import type { ReceiptDraft } from '@/lib/receipts/parse';
import { Progress } from '@/components/ui/progress';

export function OcrRunner({
  file,
  onDone,
}: {
  file: File;
  onDone: (draft: ReceiptDraft) => void;
}) {
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    extractReceipt(file, (p) => {
      if (!cancelled) setProgress(p);
    })
      .then((draft) => {
        if (cancelled) return;
        onDone(draft);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e?.message ?? 'OCR failed');
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  if (error) return <p className="text-sm text-destructive">OCR failed: {error}</p>;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground capitalize">{progress?.status ?? 'Preparing…'}</p>
      <Progress value={(progress?.progress ?? 0) * 100} />
    </div>
  );
}
