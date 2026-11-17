import { ChangeEvent } from 'react';

interface NumberInputProps {
  id?: string;
  name?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  className?: string;
}

export default function NumberFormat({
  id,
  name,
  value,
  onChange,
  placeholder = '',
  className = '',
}: NumberInputProps) {
  // Format with commas
  const formatNumber = (val: number | null) => {
    if (val === null || isNaN(val)) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/,/g, '');

    if (rawValue === '') {
      onChange(null);
      return;
    }
    if (!/^\d*$/.test(rawValue)) return;

    onChange(Number(rawValue));
  };

  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      value={formatNumber(value)}
      className={`outline-none h-[44px] w-full pl-10 ${className}`}
      onChange={handleChange}
      placeholder={placeholder}
    />
  );
}
