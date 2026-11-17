'use client';
import Image from 'next/image';

export function publicImagePath(source: string): string | null {
  try {
    const path = new URL(source, 'http://localhost').pathname;
    return /^\/api\/v1\/media\/public\/[0-9a-f-]{36}\/(320|768|1600)\.webp$/.test(path)
      ? path
      : null;
  } catch {
    return null;
  }
}

export default function ProductImage({ source, name }: { source: string; name: string }) {
  const path = publicImagePath(source);
  const src = path || source;
  if (!src) return null;
  return (
    <Image
      src={src}
      alt={name}
      width={768}
      height={768}
      sizes="(max-width: 640px) 100vw, 320px"
      className="aspect-square w-full rounded-lg object-contain"
      unoptimized
      loader={
        path
          ? ({ src, width }) =>
              src.replace(
                /\/(320|768|1600)\.webp$/,
                `/${width <= 320 ? 320 : width <= 768 ? 768 : 1600}.webp`
              )
          : undefined
      }
    />
  );
}
