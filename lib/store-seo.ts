/** Public storefront facts only; never enrich this with private merchant records. */
export function storeStructuredData(
  store: { store_name: string; description?: string; location?: string },
  canonical: string,
  marketplace: string,
  logo?: string
) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${canonical}#store`,
        name: store.store_name,
        url: canonical,
        ...(logo ? { logo, image: logo } : {}),
        ...(store.description ? { description: store.description } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MartsPlaza', item: marketplace },
          { '@type': 'ListItem', position: 2, name: store.store_name, item: canonical },
        ],
      },
    ],
  };
}

/** A merchant-supplied closing script tag must remain JSON text, never HTML. */
export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Only public managed derivatives may become share images. */
export function storeShareImage(source: string | undefined, origin: string | undefined) {
  if (!source || !origin) return undefined;
  try {
    const parsed = new URL(source, origin);
    if (parsed.search || parsed.hash || parsed.username || parsed.password) return undefined;
    if (
      !/^\/api\/v1\/media\/public\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(320|768|1600)\.webp$/i.test(
        parsed.pathname
      )
    )
      return undefined;
    return new URL(parsed.pathname, origin).href;
  } catch {
    return undefined;
  }
}
