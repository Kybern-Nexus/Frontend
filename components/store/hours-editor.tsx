'use client';
import { Clock } from 'lucide-react';
import type { BusinessHours } from '@/lib/store-hours';
import styles from '@/components/store/StoreSetupWizard.module.css';
import { FieldInfo } from '@/components/commerce/field-info';

const days = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
] as const;

export default function HoursEditor({
  hours,
  onChange,
  disabled = false,
}: {
  hours: BusinessHours;
  onChange: (value: BusinessHours) => void;
  disabled?: boolean;
}) {
  function applyPreset(preset: '24/7' | 'mon-sat' | 'mon-fri') {
    if (preset === '24/7') {
      onChange(Object.fromEntries(days.map(([day]) => [day, ['00:00', '23:59']])));
      return;
    }
    if (preset === 'mon-sat') {
      onChange(
        Object.fromEntries(days.map(([day]) => [day, day === 'sun' ? null : ['09:00', '18:00']]))
      );
      return;
    }
    onChange(
      Object.fromEntries(
        days.map(([day]) => [day, day === 'sat' || day === 'sun' ? null : ['09:00', '17:00']])
      )
    );
  }

  return (
    <fieldset
      className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5"
      disabled={disabled}
    >
      <legend className="inline-flex items-center gap-1.5 px-1 text-sm font-bold text-[var(--ink)]">
        <span>Physical opening hours (Africa/Lagos)</span>
        <FieldInfo
          label="Physical opening hours"
          description="Buyers can only choose and complete store pickup during these open hours. Days left unchecked are treated as closed."
        />
      </legend>
      <p className="text-xs leading-relaxed text-[var(--muted)]">
        Pickup is restricted to these hours. Unknown or closed hours cannot issue or verify a pickup
        code.
      </p>

      <div className={styles.presetRow}>
        <button type="button" onClick={() => applyPreset('24/7')} className={styles.presetPill}>
          24/7
        </button>
        <button type="button" onClick={() => applyPreset('mon-sat')} className={styles.presetPill}>
          Mon – Sat (9am – 6pm)
        </button>
        <button type="button" onClick={() => applyPreset('mon-fri')} className={styles.presetPill}>
          Mon – Fri (9am – 5pm)
        </button>
      </div>

      <div className={styles.schemaHours}>
        {days.map(([key, label]) => {
          const slot = hours[key];
          const isOpen = Boolean(slot);
          return (
            <div key={key} className={styles.schemaHoursRow}>
              <label className={styles.dayCheckLabel}>
                <input
                  type="checkbox"
                  className={styles.dayCheckbox}
                  checked={isOpen}
                  onChange={(e) =>
                    onChange({
                      ...hours,
                      [key]: e.target.checked ? ['09:00', '18:00'] : null,
                    })
                  }
                />
                <span>{label}</span>
              </label>

              <div
                className={styles.timeInputWrapper}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  if (input && isOpen) {
                    input.focus();
                    try {
                      (input as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                    } catch {}
                  }
                }}
              >
                <input
                  type="time"
                  className={styles.timeInput}
                  value={slot?.[0] || '09:00'}
                  disabled={!isOpen}
                  required={isOpen}
                  onChange={(e) =>
                    onChange({
                      ...hours,
                      [key]: [e.target.value, slot?.[1] || '18:00'],
                    })
                  }
                  aria-label={`${label} opens`}
                />
                <Clock className="pointer-events-none h-3.5 w-3.5 text-[var(--muted)]" />
              </div>

              <span className={styles.hoursTo}>to</span>

              <div
                className={styles.timeInputWrapper}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input');
                  if (input && isOpen) {
                    input.focus();
                    try {
                      (input as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                    } catch {}
                  }
                }}
              >
                <input
                  type="time"
                  className={styles.timeInput}
                  value={slot?.[1] || '18:00'}
                  disabled={!isOpen}
                  required={isOpen}
                  onChange={(e) =>
                    onChange({
                      ...hours,
                      [key]: [slot?.[0] || '09:00', e.target.value],
                    })
                  }
                  aria-label={`${label} closes`}
                />
                <Clock className="pointer-events-none h-3.5 w-3.5 text-[var(--muted)]" />
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
