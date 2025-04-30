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
      className={` text-[16px] cursor-pointer jakarta font-[600] rounded-[8px] text-(--white) leading-[120%] ${
        isActive
          ? 'bg-gradient-to-r from-[#D96C06] to-[#BDBF09]'
          : 'bg-(--primary-200)'
      } ${className}`}
    >
      {text}
    </button>
  );
}
