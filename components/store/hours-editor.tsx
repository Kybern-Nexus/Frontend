'use client';
import { useState } from 'react';
import type { BusinessHours } from '@/lib/store-hours';
const days = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
];
export default function HoursEditor({
  hours,
  onChange,
  disabled = false,
}: {
  hours: BusinessHours;
  onChange: (value: BusinessHours) => void;
  disabled?: boolean;
}) {
  const [opening, setOpening] = useState('09:00');
  const [closing, setClosing] = useState('18:00');
  return (
    <fieldset className="space-y-3 rounded border p-4" disabled={disabled}>
      <legend>Physical opening hours (Africa/Lagos)</legend>
      <p>
        Pickup is restricted to these hours. Unknown or closed hours cannot issue or verify a pickup
        code. Set the hours you actually offer.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Daily opening time
          <input
            className="block border p-2"
            type="time"
            value={opening}
            onChange={(e) => setOpening(e.target.value)}
          />
        </label>
        <label>
          Daily closing time
          <input
            className="block border p-2"
            type="time"
            value={closing}
            onChange={(e) => setClosing(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="rounded border p-2"
          disabled={!opening || !closing || opening >= closing}
          onClick={() =>
            onChange(Object.fromEntries(days.map(([day]) => [day, [opening, closing]])))
          }
        >
          Apply hours to every day
        </button>
      </div>
      {days.map(([day, name]) => (
        <div key={day} className="flex flex-wrap items-center gap-3">
          <label>
            <input
              type="checkbox"
              checked={Boolean(hours[day])}
              onChange={(e) =>
                onChange({ ...hours, [day]: e.target.checked ? [opening, closing] : null })
              }
            />{' '}
            Open on {name}
          </label>
          {hours[day] && (
            <>
              <label>
                {name} opens
                <input
                  className="block border p-2"
                  type="time"
                  required
                  value={hours[day]![0]}
                  onChange={(e) => onChange({ ...hours, [day]: [e.target.value, hours[day]![1]] })}
                />
              </label>
              <label>
                {name} closes
                <input
                  className="block border p-2"
                  type="time"
                  required
                  value={hours[day]![1]}
                  onChange={(e) => onChange({ ...hours, [day]: [hours[day]![0], e.target.value] })}
                />
              </label>
            </>
          )}
        </div>
      ))}
    </fieldset>
  );
}
