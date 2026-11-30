'use client';

import React, { forwardRef } from 'react';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import NativeSelect from '@mui/material/NativeSelect';

interface SelectOption {
  value: string | number;
  label?: string;
}

interface CustomSelectProps {
  label?: string;
  value: string | number;
  options: SelectOption[];
  onChange: (value: string) => void;
  required?: boolean;
  name?: string;
  disabled?: boolean;
}

const CustomSelect = forwardRef<HTMLSelectElement, CustomSelectProps>(
  ({ label, value, options, onChange, required = false, name, disabled = false }, ref) => {
    const id = React.useId();
    const selectId = `select-${id}`;
    const jakartaFont = "'Plus Jakarta Sans', sans-serif";

    return (
      <FormControl
        fullWidth
        required={required}
        disabled={disabled}
        sx={{ fontFamily: jakartaFont }}
      >
        {label && (
          <InputLabel
            shrink
            htmlFor={selectId}
            sx={{
              fontFamily: jakartaFont,
              fontSize: '13px',
              color: '#1a1a1a',
              '&.Mui-focused': {
                color: '#000',
              },
              '&.Mui-disabled': {
                color: '#1a1a1a',
              },
            }}
          >
            {label}
          </InputLabel>
        )}

        <NativeSelect
          id={selectId}
          name={name}
          value={String(value)}
          inputRef={ref}
          required={required}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          inputProps={{
            'aria-label': label || name || 'Select option',
          }}
          sx={{
            fontFamily: jakartaFont,
            height: '37px',
            border: '1px solid #9a958c',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '12px',
            color: '#1A1A1A',
            backgroundColor: '#FFFFFF',
            boxSizing: 'border-box',

            '&:before, &:after': {
              display: 'none',
            },

            '& .MuiNativeSelect-select': {
              height: '46px',
              padding: '0 28px 0 0',
              display: 'flex',
              alignItems: 'center',
              boxSizing: 'border-box',
              fontSize: '12px',
            },

            '&:focus': {
              borderRadius: '8px',
              backgroundColor: 'transparent',
            },

            // Disabled styling
            '&.Mui-disabled': {
              opacity: 1,
              color: '#1a1a1a',
              borderColor: '#9a958c',
              cursor: 'not-allowed',
              WebkitTextFillColor: '#777777',
            },

            '&.Mui-disabled .MuiNativeSelect-select': {
              color: '#777777',
              WebkitTextFillColor: '#777777',
            },
          }}
        >
          <option value="" disabled={required}>
            Select {label?.toLowerCase() || 'an option'}
          </option>

          {options.map((option) => (
            <option key={option.value} value={String(option.value)}>
              {option.label ?? String(option.value)}
            </option>
          ))}
        </NativeSelect>
      </FormControl>
    );
  }
);

CustomSelect.displayName = 'CustomSelect';

export default CustomSelect;
