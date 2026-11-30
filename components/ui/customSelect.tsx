'use client';

import React from 'react';
import Box from '@mui/material/Box';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import type { SelectChangeEvent } from '@mui/material/Select';
import Select from '@mui/material/Select';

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

const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  value,
  options,
  onChange,
  required = false,
  name,
  disabled = false,
}) => {
  const handleChange = (event: SelectChangeEvent) => {
    onChange(event.target.value as string);
  };

  const jakartaFont = "'Plus Jakarta Sans', sans-serif";

  return (
    <Box sx={{ width: '100%' }}>
      <FormControl fullWidth required={required}>
        <InputLabel
          id={`select-label-${label}`}
          sx={{
            fontFamily: jakartaFont,
            fontSize: '0.85rem',
            color: '#1a1a1a',

            '&.Mui-focused': {
              color: '#000',
              fontSize: '0.89rem',
            },
          }}
        >
          {label}
        </InputLabel>
        <Select
          labelId={`select-label-${label}`}
          id={`select-${label}`}
          value={value as string}
          label={label}
          name={name}
          onChange={handleChange}
          disabled={disabled}
          sx={{
            fontFamily: jakartaFont,
            height: '46px',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#1A1A1A',
            // backgroundColor: "#ffff",
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#e8e4df',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: '#e8e4df',
              borderWidth: '1px',
            },
          }}
        >
          {options.map((option) => (
            <MenuItem
              key={option.value}
              value={option.value}
              sx={{
                fontFamily: jakartaFont,
                fontSize: '0.875rem',
              }}
            >
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
};

export default CustomSelect;
