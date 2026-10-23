'use client';

import React, { useState } from 'react';

interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  helperText?: string;
  fresh?: boolean;
}

export default function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = '••••••••',
  required = true,
  autoComplete = 'current-password',
  minLength = 8,
  maxLength = 128,
  helperText,
  fresh = false,
}: PasswordFieldProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="w-full space-y-1">
      <label htmlFor={id} className="block text-xs font-bold text-[var(--ink)]">
        {label}
      </label>

      <div className="flex border border-[var(--line)] rounded-[8px] bg-[var(--surface)] overflow-hidden focus-within:border-[var(--orange)] focus-within:ring-2 focus-within:ring-[var(--orange)]/20 transition">
        <input
          id={id}
          name={name}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required={required}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
          className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="bg-transparent border-0 px-3 text-xs font-bold text-[var(--orange)] hover:text-[var(--orange-hover)] cursor-pointer select-none"
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>

      {(fresh || helperText) && (
        <small className="text-[11px] text-[var(--muted)] leading-relaxed block mt-1">
          {helperText ||
            'Use 8–128 characters with uppercase, lowercase, a number and a special character.'}
        </small>
      )}
    </div>
  );
}
