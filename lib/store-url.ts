export function slugifyStoreName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function storeSlug(store: {
  id?: string | number | null;
  slug?: string | null;
  store_name?: string | null;
  name?: string | null;
}): string {
  if (store.slug) return store.slug;
  // A display name cannot identify a store uniquely. Only the backend assigns
  // canonical slugs; the immutable ID remains a safe redirect fallback.
  return store.id != null ? String(store.id) : '';
}

export function storePath(store: {
  id?: string | number | null;
  slug?: string | null;
  store_name?: string | null;
  name?: string | null;
}): string {
  const segment = storeSlug(store);
  return segment ? `/store/${encodeURIComponent(segment)}` : '/';
}
