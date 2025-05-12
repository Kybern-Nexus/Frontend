interface InputProps {
  value: string;
  placeholder?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  type?: string;
  id?: string;
}

export default function Input({
  placeholder,
  className,
  id,
  type,
  value,
  onChange,
}: InputProps) {
  return (
    <>
      <input
        type={type}
        value={value}
        required
        onChange={onChange}
        className={`h-[44px] mt-[5px] border-(--gray-300) text-[#1E1E1E] rounded-[8px] outline-none w-full px-2 text-[14px] jakarta focus:border-(--secondary-600) border-[1px] ${className}`}
        placeholder={placeholder}
      />
    </>
  );
}
