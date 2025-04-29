interface ButtonProps {
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  isActive?: boolean;
}

export default function Button({
  text,
  className,
  isActive,
  type,
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`h-[56px]  text-[16px] jakarta font-[600] rounded-[8px] text-(--white) ${
        isActive
          ? 'bg-gradient-to-r from-[#D96C06] to-[#BDBF09]'
          : 'bg-(--primary-200)'
      } ${className}`}
    >
      {text}
    </button>
  );
}
