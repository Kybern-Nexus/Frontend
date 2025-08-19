'use client';
import * as React from 'react';
import { Theme, useTheme } from '@mui/material/styles';
import OutlinedInput from '@mui/material/OutlinedInput';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select, { SelectChangeEvent } from '@mui/material/Select';

interface SingleSelectProps {
  options: string[];
  placeholder?: string;
  onChange?: (value: string) => void;
}

const ITEM_HEIGHT = 44;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
      width: 250,
    },
  },
};

function getStyles(name: string, selectedValue: string, theme: Theme) {
  return {
    fontWeight:
      selectedValue === name
        ? theme.typography.fontWeightMedium
        : theme.typography.fontWeightRegular,
    fontSize: '14px',
    '& em': {
      fontStyle: 'normal',
      color: 'gray',
    },
  };
}

export default function SelectTag({
  options,
  placeholder = 'Select...',
  onChange,
}: SingleSelectProps) {
  const theme = useTheme();
  const [selected, setSelected] = React.useState<string>('');

  const handleChange = (event: SelectChangeEvent<string>) => {
    const newValue = event.target.value;
    setSelected(newValue);
    if (onChange) onChange(newValue);
  };

  return (
    <FormControl sx={{ m: 1, width: '100%', mt: 3 }}>
      <Select
        value={selected}
        onChange={handleChange}
        displayEmpty
        input={
          <OutlinedInput
            sx={{
              height: '44px',
              fontFamily: `'Plus Jakarta Sans', sans-serif`,
              fontSize: '14px',
              '& em': {
                fontStyle: 'normal',
                color: 'gray',
                fontWeight: 300,
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#d0d5dd', 
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: '#d0d5dd',
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: '#D3D45A',
                borderWidth: '1px',
              },
            }}
          />
        }
        renderValue={(value) => {
          if (!value) {
            return <em style={{ fontWeight: 300 }}>{placeholder}</em>;
          }
          return value;
        }}
        MenuProps={MenuProps}
        inputProps={{ 'aria-label': 'Without label' }}
      >
        <MenuItem
          disabled
          value=""
          sx={{
            fontSize: '14px',
            color: '#1E1E1E',
            fontWeight: 300,
          }}
        >
          <em style={{ fontStyle: 'normal' }}>{placeholder}</em>
        </MenuItem>
        {options.map((name) => (
          <MenuItem key={name} value={name} style={getStyles(name, selected, theme)}>
            {name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
