interface ButtonProps {
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  isActive?: boolean;
  onClick?: () => void;
}

export default function Button({
  text,
  className,
  isActive,
  type,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={` text-[16px]  cursor-pointer jakarta font-[600] rounded-[8px] text-(--white) leading-[120%] ${
        isActive
          ? 'bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%'
          : 'bg-(--primary-200)'
      } ${className}`}
    >
      {text}
    </button>
  );
}
