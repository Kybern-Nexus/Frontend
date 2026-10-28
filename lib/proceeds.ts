/** Exact display of accounting kobo; missing records are never invented zeros. */
export function formatProceedsMoney(value: string | null | undefined) {
  if (typeof value !== 'string' || !/^-?\d{1,40}$/.test(value)) return 'Unavailable';
  const minor = BigInt(value);
  const absolute = minor < BigInt(0) ? -minor : minor;
  return `${minor < BigInt(0) ? '−' : ''}₦${(absolute / BigInt(100)).toLocaleString('en-NG')}.${(absolute % BigInt(100)).toString().padStart(2, '0')}`;
}
