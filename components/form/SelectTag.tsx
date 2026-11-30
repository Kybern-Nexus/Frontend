'use client';

import CustomSelect from '@/components/ui/customSelect';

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
    <CustomSelect
      label={placeholder}
      value={value || ''}
      required={required}
      onChange={onChange}
      options={[
        { value: '', label: placeholder },
        ...options.map((name) => ({
          value: name,
          label: name,
        })),
      ]}
    />
  );
}
