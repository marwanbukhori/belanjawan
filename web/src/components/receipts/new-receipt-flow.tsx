'use client';

import { useState } from 'react';
import { ReceiptCapture } from './receipt-capture';
import { OcrRunner } from './ocr-runner';
import { ReceiptConfirmForm } from './receipt-confirm-form';
import { uploadReceiptAction } from '@/lib/receipts/actions';
import type { ReceiptDraft } from '@/lib/receipts/parse';
import { toast } from 'sonner';

type Account = { id: string; name: string };
type Category = { id: string; name: string; kind: string; icon: string | null };

type Stage =
  | { kind: 'capture' }
  | { kind: 'uploading'; file: File }
  | { kind: 'ocr'; file: File; receiptId: string }
  | { kind: 'confirm'; receiptId: string; draft: ReceiptDraft };

export function NewReceiptFlow({ accounts, categories }: { accounts: Account[]; categories: Category[] }) {
  const [stage, setStage] = useState<Stage>({ kind: 'capture' });

  async function handleFile(file: File) {
    setStage({ kind: 'uploading', file });

    // Send the file to the server action
    const formData = new FormData();
    formData.append('file', file);
    const result = await uploadReceiptAction(formData);

    if ('error' in result) {
      toast.error(result.error);
      setStage({ kind: 'capture' });
      return;
    }

    setStage({ kind: 'ocr', file, receiptId: result.receipt_id });
  }

  return (
    <div className="space-y-4">
      {stage.kind === 'capture' && <ReceiptCapture onFile={handleFile} />}

      {stage.kind === 'uploading' && (
        <p className="text-sm text-muted-foreground">Uploading…</p>
      )}

      {stage.kind === 'ocr' && (
        <OcrRunner
          file={stage.file}
          onDone={(draft) => setStage({ kind: 'confirm', receiptId: stage.receiptId, draft })}
        />
      )}

      {stage.kind === 'confirm' && (
        <ReceiptConfirmForm
          receiptId={stage.receiptId}
          draft={stage.draft}
          accounts={accounts}
          categories={categories}
        />
      )}
    </div>
  );
}
