'use client';
import { styled } from '@mui/material/styles';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import type { SwitchProps } from '@mui/material/Switch';

interface ToggleSwitchProps extends SwitchProps {
  checkedColor?: string;
  uncheckedColor?: string;
  darkCheckedColor?: string;
  darkUncheckedColor?: string;
}

const IOSSwitch = styled(Switch, {
  shouldForwardProp: (prop) =>
    !['checkedColor', 'uncheckedColor', 'darkCheckedColor', 'darkUncheckedColor'].includes(
      String(prop)
    ),
})<ToggleSwitchProps>(
  ({ theme, checkedColor, uncheckedColor, darkCheckedColor, darkUncheckedColor }) => ({
    width: 42,
    height: 26,
    padding: 0,
    '& .MuiSwitch-switchBase': {
      padding: 0,
      margin: 2,
      transitionDuration: '300ms',
      '&.Mui-checked': {
        transform: 'translateX(16px)',
        color: '#e18938',
        '& + .MuiSwitch-track': {
          backgroundColor: checkedColor,
          opacity: 1,
          border: 0,
          ...(theme.palette.mode === 'dark' && {
            backgroundColor: darkCheckedColor,
          }),
        },
      },
      '&.Mui-focusVisible .MuiSwitch-thumb': {
        color: '#fbf0e6',
        border: '6px solid #fff',
      },
      '&.Mui-disabled .MuiSwitch-thumb': {
        color: theme.palette.grey[100],
        ...(theme.palette.mode === 'dark' && {
          color: '#f0f0f0',
        }),
      },
      '&.Mui-disabled + .MuiSwitch-track': {
        opacity: 0.7,
        ...(theme.palette.mode === 'dark' && {
          opacity: 0.3,
        }),
      },
    },
    '& .MuiSwitch-thumb': {
      boxSizing: 'border-box',
      width: 22,
      height: 22,
    },
    '& .MuiSwitch-track': {
      borderRadius: 26 / 2,
      backgroundColor: uncheckedColor,
      opacity: 1,
      transition: theme.transitions.create(['background-color'], {
        duration: 500,
      }),
      ...(theme.palette.mode === 'dark' && {
        backgroundColor: darkUncheckedColor,
      }),
    },
  })
);

export default function ToggleSwitch({
  checkedColor = '#fbf0e6',
  uncheckedColor = '#f0f0f0',
  darkCheckedColor = '#2ECA45',
  darkUncheckedColor = '#fbf0e6',
  ...props
}: ToggleSwitchProps) {
  return (
    <FormControlLabel
      control={
        <IOSSwitch
          focusVisibleClassName=".Mui-focusVisible"
          disableRipple
          checkedColor={checkedColor}
          uncheckedColor={uncheckedColor}
          darkCheckedColor={darkCheckedColor}
          darkUncheckedColor={darkUncheckedColor}
          sx={{ m: 1 }}
          {...props}
        />
      }
      label=""
    />
  );
}
