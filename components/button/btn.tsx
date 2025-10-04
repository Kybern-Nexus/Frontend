import { IoMdArrowRoundForward } from 'react-icons/io';
import { FaArrowRight } from 'react-icons/fa6';
export interface ButtonProps {
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  iconColor?: string;
  hideIcon?: boolean;
}

export default function Btn({ text, className, type, iconColor, hideIcon }: ButtonProps) {
  return (
    <button
      type={type}
      className={`text-[16px] md:h-[48px] h:[40px] flex items-center justify-center gap-[6px] cursor-pointer jakarta font-[600] rounded-[8px] leading-[120%] ${className}`}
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
