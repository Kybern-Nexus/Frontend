interface InputProps {
  placeholder?: string;
  className?: string;
}

export default function Input({ placeholder, className }: InputProps) {
  return (
    <>
      <input
        type="text"
        className={`h-[39px] pt-[10px] border-(--gray-300) text-[#1E1E1E] rounded-[4px] outline-none w-full px-2 text-[14px] jakarta focus:border-(--secondary-600) border-[1px] ${className}`}
        placeholder={placeholder}
      />
    </>
  );
}
