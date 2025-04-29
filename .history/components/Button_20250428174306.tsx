interface ButtonProps {
    text?: string;
    className?: string;
}
export default function Button({ text, className }: ButtonProps) {
  return (
    <>
      <button
        className={`h-[56px] text-[16px] w-full jakarta font-[600] rounded-[8px] bg-(--primary-200) bg-gradient-to-r from-[#D96C06] to-[#BDBF09] ${className}`}
      >
        {text}
      </button>
    </>
  );
}
