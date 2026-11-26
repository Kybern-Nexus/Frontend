'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useState } from 'react';
import Image from 'next/image';
export default function SellerLogo({ onSelect }: { onSelect: (file: File | null) => void }) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );
  return (
    <div className="my-6 space-y-4">
      <label className="block">
        Store logo (optional)
        <input
          aria-label="Store logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            if (file && file.size > 8388608) {
              setError('Use an image no larger than 8 MiB.');
              e.target.value = '';
              return;
            }
            setError('');
            setPreview(file ? URL.createObjectURL(file) : '');
            onSelect(file);
          }}
          className="mt-3 block w-full"
        />
      </label>
      {preview && (
        <Image src={preview} alt="Selected store logo" width={200} height={200} unoptimized />
      )}
      {error && (
        <InlineAlert as="p" role="alert">
          {error}
        </InlineAlert>
      )}
    </div>
  );
}
