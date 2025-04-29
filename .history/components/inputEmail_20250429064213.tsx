interface InputProps {
  type?: string;
  placeholder?: string;
  id?: string;
  className?: string;
}

const InputEmail: React.FC<InputProps> = ({
  type,
  placeholder,
  id,
  className,
}) => {
  return (
    <div className="">
      <div
        className={`focus-within:border-brand-500 flex h-[48px] items-center gap-[7px] rounded-xl border-[1px] border-neutral-200 px-4 ${className}`}
      >
        <span>
          
        </span>
        <input
          id={id}
          name={id}
          type={type}
          placeholder={placeholder}
          className="w-full bg-transparent text-neutral-500 outline-none"
        />
      </div>
    </div>
  );
};

export default InputEmail;
