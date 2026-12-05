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
  const rawName = store.store_name || store.name;
  if (rawName) {
    const slug = slugifyStoreName(rawName);
    if (slug) return slug;
  }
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
