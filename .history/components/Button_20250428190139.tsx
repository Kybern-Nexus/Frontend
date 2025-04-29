interface ButtonProps {
  text?: string;
  className?: string;
  isActive?: boolean; // New prop
}

export default function Button({ text, className, isActive }: ButtonProps) {
  return (
    <button
      className={`h-[56px] text-[16px] w-full jakarta font-[600] rounded-[8px] ${
        isActive
          ? ''
          : 'bg-[--primary-200]bg-gradient-to-r from-[#D96C06] to-[#BDBF09]'
      } ${className}`}
    >
      {text}
    </button>
  );
}
