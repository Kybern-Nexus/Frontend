'use client';
import Image from 'next/image';
import { publicImageLoader, publicImagePath, merchantImagePath } from '@/lib/public-media';
export { publicImageLoader, publicImagePath, merchantImagePath } from '@/lib/public-media';

export default function ProductImage({ source, name }: { source: string; name: string }) {
  const publicPath = publicImagePath(source);
  const path = publicPath || merchantImagePath(source);
  if (!path) return null;
  return (
    <Image
      src={path}
      alt={name}
      width={768}
      height={768}
      sizes="(max-width: 640px) 100vw, 320px"
      className="aspect-square w-full rounded-lg object-contain"
      unoptimized={!publicPath}
      loader={publicPath ? publicImageLoader : undefined}
    />
  );
}
