// components/Button.tsx
'use client';

// import { useForm } from './FormContext';

interface ButtonProps {
  text?: string;
  className?: string;
}

export default function Button({ text, className }: ButtonProps) {
//   const { isFormComplete } = useForm();

  return (
    <button
      className={`h-[56px] text-[16px] w-full jakarta font-[600] rounded-[8px] transition-all duration-300 ${
        isFormComplete
          ? 'bg-gradient-to-r from-[#D96C06] to-[#BDBF09]'
          : 'bg-[--primary-200]'
      } ${className}`}
    >
      {text}
    </button>
  );
}
