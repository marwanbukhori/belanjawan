import { notFound, redirect } from 'next/navigation';
import { getReceipt, getReceiptSignedUrl } from '@/lib/receipts/queries';
import { deleteReceiptAction } from '@/lib/receipts/actions';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shell/page-header';

export const dynamic = 'force-dynamic';

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await getReceipt(id).catch(() => null);
  if (!receipt) notFound();
  const signedUrl = await getReceiptSignedUrl(receipt.storage_path);

  return (
    <main>
      <PageHeader title="Receipt." />
      <div className="px-6 md:px-10 py-6 md:py-12 max-w-xl space-y-6">
        <div className="rounded-3xl bg-surface-soft overflow-hidden">
          {signedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={signedUrl} alt="Receipt" className="w-full max-h-[70vh] object-contain" />
          ) : (
            <p className="text-sm text-muted-foreground p-6">Image unavailable.</p>
          )}
        </div>

        <div className="rounded-3xl bg-surface-soft p-6 text-sm text-muted-foreground space-y-1">
          <p>Uploaded {new Date(receipt.created_at).toLocaleString('en-MY')}</p>
          <p>OCR: {receipt.ocr_status} {receipt.ocr_confidence != null && `(${Math.round(receipt.ocr_confidence * 100)}%)`}</p>
          <p>{receipt.confirmed_at ? `Confirmed ${new Date(receipt.confirmed_at).toLocaleString('en-MY')}` : 'Not yet confirmed'}</p>
        </div>

        <form
          action={async () => {
            'use server';
            await deleteReceiptAction(id);
            redirect('/app/receipts');
          }}
        >
          <Button type="submit" variant="destructive" className="rounded-full">
            Delete receipt
          </Button>
        </form>
      </div>
    </main>
  );
}
