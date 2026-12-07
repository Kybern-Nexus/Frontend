'use client';

import React from 'react';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select, { type SelectChangeEvent } from '@mui/material/Select';

interface SelectOption {
  value: string | number;
  label?: string;
}

interface CustomSelectProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  label?: string;
  'aria-label'?: string;
  value: string | number;
  options: SelectOption[];
  onChange: (value: string) => void;
  required?: boolean;
  name?: string;
  disabled?: boolean;
}

const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  id: suppliedId,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-label': ariaLabel,
  value,
  options,
  onChange,
  required = false,
  name,
  disabled = false,
}) => {
  const id = React.useId();
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const selectId = suppliedId || `select-${id}`;
  const labelId = `select-label-${id}`;
  const [outerLabelId, setOuterLabelId] = React.useState<string>();
  React.useEffect(() => {
    if (label || ariaLabel) return;
    const parent = wrapperRef.current?.closest('label');
    if (!parent) return;
    const assigned = !parent.id;
    if (assigned) parent.id = `${labelId}-outer`;
    setOuterLabelId(parent.id);
    return () => {
      if (assigned) parent.removeAttribute('id');
    };
  }, [label, ariaLabel, labelId]);
  const jakartaFont = "'Plus Jakarta Sans', sans-serif";

  const handleChange = (event: SelectChangeEvent<string>) => {
    onChange(event.target.value);
  };

  const hasEmptyOption = options.some((opt) => String(opt.value) === '');
  const shouldShrink = Boolean(hasEmptyOption || String(value) !== '');

  return (
    <Box ref={wrapperRef} sx={{ width: '100%' }}>
      <FormControl fullWidth required={required} disabled={disabled}>
        {label && (
          <InputLabel
            id={labelId}
            shrink={shouldShrink}
            sx={{
              fontFamily: jakartaFont,
              fontSize: '12px',
              color: 'var(--ink, #1a1a1a)',
              '&.Mui-focused': {
                color: 'var(--ink, #1a1a1a)',
              },
              '&.Mui-disabled': {
                color: '#999999',
              },
            }}
          >
            {label}
          </InputLabel>
        )}

        <Select
          id={selectId}
          labelId={label ? labelId : outerLabelId}
          inputProps={{
            'aria-label': ariaLabel,
            'aria-describedby': describedBy,
            'aria-invalid': invalid,
          }}
          value={String(value)}
          label={label}
          name={name}
          onChange={handleChange}
          disabled={disabled}
          displayEmpty
          input={<OutlinedInput label={label} notched={label ? shouldShrink : undefined} />}
          MenuProps={{
            // Portal outside the input subtree, within the current dialog's top layer.
            container: () => wrapperRef.current?.closest('dialog') ?? document.body,
            PaperProps: {
              sx: { backgroundColor: 'var(--surface, #fff)', color: 'var(--ink, #1a1a1a)' },
              onClick: (e: React.MouseEvent) => e.stopPropagation(),
            },
          }}
          sx={{
            width: '100%',
            height: '37px',
            borderRadius: '8px',
            fontFamily: jakartaFont,
            fontSize: '12px',
            color: 'var(--ink, #1a1a1a)',
            backgroundColor: 'var(--surface, #fff)',
            '& .MuiOutlinedInput-notchedOutline': {
              border: '1px solid #9a958c',
            },

            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: '#77716a',
            },

            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: '#9a958c',
              borderWidth: '1px',
            },

            '&.Mui-disabled': {
              color: '#777777',
            },

            '&.Mui-disabled .MuiOutlinedInput-notchedOutline': {
              borderColor: '#D1D5DB',
            },

            '& .MuiSelect-select': {
              fontSize: '12px',
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
            },
          }}
        >
          {options.map((option) => (
            <MenuItem
              key={option.value}
              value={String(option.value)}
              sx={{
                fontFamily: jakartaFont,
                fontSize: '12px',
              }}
            >
              {option.label ?? String(option.value)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
};

export default CustomSelect;
