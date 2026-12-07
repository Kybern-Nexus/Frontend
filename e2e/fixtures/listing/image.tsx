import React from 'react';
export default function Image({
  src,
  alt,
  fill,
  priority,
  unoptimized,
  loader,
  quality,
  sizes,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & {
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  loader?: unknown;
  quality?: unknown;
}) {
  void priority;
  void unoptimized;
  void loader;
  void quality;
  void sizes;
  return (
    // Harness shim: production uses next/image; this fixture cannot run its server loader.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={src}
      alt={alt}
      style={{
        ...props.style,
        ...(fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : {}),
      }}
    />
  );
}
