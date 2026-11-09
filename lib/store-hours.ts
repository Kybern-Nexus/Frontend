/** Informational listed physical hours; never online-order or Marts authority. */
export type BusinessHours = Record<string, [string, string] | null>;
export function physicalHoursStatus(
  hours: BusinessHours | undefined,
  timeZone: string,
  now: Date
): 'open' | 'closed' | 'unknown' {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const day = parts.find((p) => p.type === 'weekday')?.value.toLowerCase();
    if (!day || !hours || !Object.hasOwn(hours, day)) return 'unknown';
    const slot = hours[day];
    if (slot === null) return 'closed';
    const time =
      (parts.find((p) => p.type === 'hour')?.value ?? '') +
      ':' +
      (parts.find((p) => p.type === 'minute')?.value ?? '');
    const valid = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (!Array.isArray(slot) || slot.length !== 2 || !slot.every(valid) || slot[0] >= slot[1])
      return 'unknown';
    return slot[0] <= time && time < slot[1] ? 'open' : 'closed';
  } catch {
    return 'unknown';
  }
}
