'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Upload } from 'lucide-react';

export function ReceiptCapture({ onFile }: { onFile: (file: File) => void }) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    onFile(file);
  }

  return (
    <div className="space-y-3">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />

      {preview ? (
        <div className="border rounded-md overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Receipt preview" className="w-full max-h-[60vh] object-contain" />
        </div>
      ) : (
        <div className="border-2 border-dashed rounded-md p-8 text-center text-muted-foreground">
          <p>Capture or upload a photo of the receipt.</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="button" onClick={() => cameraRef.current?.click()} className="flex-1">
          <Camera className="size-4 mr-2" /> Camera
        </Button>
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} className="flex-1">
          <Upload className="size-4 mr-2" /> Upload
        </Button>
      </div>
    </div>
  );
}
