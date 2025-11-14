import { InputProps } from './inputEmail';

interface InputValueProps extends InputProps {
  required?: boolean;
}
export default function Input({
  placeholder,
  className,
  id,
  required,
  type,
  value,
  name,
  onChange,
}: InputValueProps) {
  return (
    <>
      <input
        type={type}
        value={value}
        id={id}
        name={name}
        required={required}
        onChange={onChange}
        className={`h-[44px] mt-[5px] border-(--gray-300) text-[#1E1E1E] rounded-[8px] outline-none w-full px-4 text-[14px] jakarta focus:border-(--secondary-600) border-[1px] font-[500] ${className}`}
        placeholder={placeholder}
      />
    </>
  );
}
