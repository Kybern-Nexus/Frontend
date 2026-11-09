import type { BusinessHours } from '@/lib/store-hours';
export default function HoursSummary({
  hours,
  timeZone = 'Africa/Lagos',
}: {
  hours?: BusinessHours;
  timeZone?: string;
}) {
  return (
    <section aria-label="Pickup opening hours" className="my-3 rounded border p-3 text-sm">
      <p className="font-semibold">Pickup only during listed opening hours ({timeZone})</p>
      {hours && Object.keys(hours).length ? (
        ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
          .filter((day) => Object.hasOwn(hours, day))
          .map((day) => (
            <p key={day}>
              {day}: {hours[day] ? `${hours[day]![0]}–${hours[day]![1]}` : 'Closed'}
            </p>
          ))
      ) : (
        <p>
          Opening hours are not configured. Ask the merchant to set their hours before choosing
          pickup.
        </p>
      )}
    </section>
  );
}
