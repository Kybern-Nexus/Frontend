'use client';

import { Select } from '@/components/ui/customSelect';

type SingleSelectProps = {
  options: string[];
  placeholder?: string;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
};

/** Compatibility wrapper: existing delivery forms now use the shared select. */
export default function SelectTag({
  options,
  placeholder = 'Select...',
  onChange,
  value,
  required,
}: SingleSelectProps) {
  return (
    <Select
      className="mt-[5px] h-11 w-full rounded-lg border border-[#d0d5dd] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
      aria-label={placeholder}
      value={value || ''}
      required={required}
      onChange={(event) => onChange(event.target.value)}
    >
      <option disabled value="">
        {placeholder}
      </option>
      {options.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </Select>
  );
}
