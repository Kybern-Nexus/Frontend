import { Clock } from 'lucide-react';
import type { BusinessHours } from '@/lib/store-hours';

const DAY_LABELS: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export default function HoursSummary({
  hours,
  timeZone = 'Africa/Lagos',
}: {
  hours?: BusinessHours;
  timeZone?: string;
}) {
  const entries = hours
    ? (['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const).filter((day) =>
        Object.hasOwn(hours, day)
      )
    : [];

  return (
    <section
      aria-label="Pickup opening hours"
      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm"
    >
      <div className="mb-3 flex items-center gap-2">
        <Clock className="h-4 w-4 text-[var(--orange)]" aria-hidden="true" />
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink)]">
          Pickup hours ({timeZone})
        </p>
      </div>
      {entries.length > 0 ? (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {entries.map((day) => {
            const slot = hours![day];
            return (
              <div
                key={day}
                className="flex items-center justify-between border-b border-[var(--line)]/60 py-1 text-xs last:border-b-0"
              >
                <dt className="font-medium text-[var(--muted)]">{DAY_LABELS[day] ?? day}</dt>
                <dd
                  className={
                    slot
                      ? 'font-semibold tabular-nums text-[var(--ink)]'
                      : 'font-medium text-[var(--muted)]'
                  }
                >
                  {slot ? `${slot[0]} – ${slot[1]}` : 'Closed'}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          Opening hours are not configured. Ask the merchant to set their hours before choosing
          pickup.
        </p>
      )}
    </section>
  );
}
