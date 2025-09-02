import * as React from 'react';
import { Theme, useTheme } from '@mui/material/styles';
import OutlinedInput from '@mui/material/OutlinedInput';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select, { SelectChangeEvent } from '@mui/material/Select';

interface SingleSelectProps {
  options: string[];
  placeholder?: string;
  value: string; // controlled by parent
  required?: boolean;
  onChange: (value: string) => void;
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
  value,
  required,
}: SingleSelectProps) {
  const theme = useTheme();

  const handleChange = (event: SelectChangeEvent<string>) => {
    const newValue = event.target.value;
    onChange(newValue); 
  };

  return (
    <FormControl sx={{ width: '100%', mt: '5px' }}>
      <Select
        value={value || ''} // use parent's value directly
        required={required}
        onChange={handleChange}
        displayEmpty
        input={
          <OutlinedInput
            sx={{
              height: '44px',
              borderRadius: '8px',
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
        renderValue={(selectedValue) => {
          if (!selectedValue) {
            return <em style={{ fontWeight: 300 }}>{placeholder}</em>;
          }
          return selectedValue;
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
          <MenuItem
            key={name}
            value={name}
            style={getStyles(name, value, theme)} // use parent's value
          >
            {name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
