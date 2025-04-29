interface InputProps {
  type?: string;
  placeholder?: string;
  id?: string;
  className?: string;
}

export default function Input({ placeholder, className }: InputProps) {
  return (
    <>
      <input
        type="text"
              className={`h-[39px] border-(--gray-300) focus:border-(--secondary-600) border-[1px] ${className}`}
        placeholder={placeholder}
      />
    </>
  );
}
