import { notFound, redirect } from 'next/navigation';
import { getReceipt, getReceiptSignedUrl } from '@/lib/receipts/queries';
import { deleteReceiptAction } from '@/lib/receipts/actions';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await getReceipt(id).catch(() => null);
  if (!receipt) notFound();
  const signedUrl = await getReceiptSignedUrl(receipt.storage_path);

  return (
    <main className="p-4 md:p-6 space-y-6 max-w-xl">
      <h1 className="text-2xl font-semibold">Receipt</h1>

      {signedUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={signedUrl} alt="Receipt" className="w-full max-h-[70vh] object-contain rounded-md border" />
      ) : (
        <p className="text-sm text-muted-foreground">Image unavailable.</p>
      )}

      <div className="text-sm text-muted-foreground space-y-1">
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
        <Button type="submit" variant="destructive">Delete receipt</Button>
      </form>
    </main>
  );
}
