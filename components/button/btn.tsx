import { IoMdArrowRoundForward } from 'react-icons/io';
import { FaArrowRight } from 'react-icons/fa6';
export interface ButtonProps {
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  iconColor?: string;
  hideIcon?: boolean;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void | Promise<void>;
}

export default function Btn({
  text,
  className,
  type,
  iconColor,
  hideIcon,
  disabled,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center justify-center gap-[6px] cursor-pointer jakarta font-[600] rounded-[8px] leading-[120%] ${className}`}
    >
      {!hideIcon && (
        <span>
          <FaArrowRight color={iconColor} />
        </span>
      )}
      {text}
    </button>
  );
}
