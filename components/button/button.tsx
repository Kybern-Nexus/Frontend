import { ButtonProps } from '@/components/button/btn';

interface BtnProps extends ButtonProps {
  isActive?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void | Promise<void>;
}

export default function Button({ text, className, isActive, type, onClick, hideIcon }: BtnProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`text-[16px] cursor-pointer jakarta font-[600] rounded-[8px] text-(--white) leading-[120%] ${
        isActive
          ? 'bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%'
          : 'bg-(--primary-200)'
      } ${className}`}
    >
      <span className="flex items-center justify-center gap-[6px]">
        <div>{text}</div>
        {!hideIcon && (
          <svg
            width="25"
            height="24"
            viewBox="0 0 25 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5.5 12H19.5M19.5 12L12.5 5M19.5 12L12.5 19"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </button>
  );
}
