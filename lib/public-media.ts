/** Public media stays on the managed, same-origin route; source hosts are never fetched. */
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

/** Private merchant previews use a distinct authenticated route, never a public loader. */
export function merchantImagePath(source: string): string | null {
  try {
    const path = new URL(source, 'http://localhost').pathname;
    return /^\/api\/v1\/media\/merchant\/products\/[0-9a-f-]{36}\/photos\/[0-9a-f-]{36}\/(320|768|1600)\.webp$/.test(
      path
    )
      ? path
      : null;
  } catch {
    return null;
  }
}

/** Use pre-generated media variants rather than forwarding a source URL to an optimizer. */
export function publicImageLoader({ src, width }: { src: string; width: number }): string {
  const path = publicImagePath(src);
  if (!path) return '/assets/product-placeholder.svg';
  return path.replace(
    /\/(320|768|1600)\.webp$/,
    `/${width <= 0 ? 1600 : width <= 320 ? 320 : width <= 768 ? 768 : 1600}.webp`
  );
}
