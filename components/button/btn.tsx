export interface ButtonProps {
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

export default function Btn({ text, className, type }: ButtonProps) {
  return (
    <button
      type={type}
      className={`text-[16px] h-[48px] cursor-pointer jakarta font-[600] rounded-[8px] leading-[120%] ${className}`}
    >
      {text}
    </button>
  );
}
