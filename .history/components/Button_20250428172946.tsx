interface ButtonProps {
    text?: string;
    className?: string;
}
export default function Button({ text }: ButtonProps) {
  return (
    <>
      <button
        className={`h-[56px] rounded-[8px] bg-() bg-gradient-to-r from-[#D96C06] to-[#BDBF09] ${className}`}
      >
        {text}
      </button>
    </>
  );
}
