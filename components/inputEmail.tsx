interface InputProps {
  value: string;
  placeholder?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  type?: string;
  name?: string;
  id?: string;
  
}

const InputEmail: React.FC<InputProps> = ({
  type,
  placeholder,
  name,
  value,
  onChange,
  id,
  className,
}) => {
  return (
    <div className="">
      <div
        className={`focus-within:border-(--secondary-600) flex h-[44px] items-center gap-[7px] rounded-[8px] mt-[5px] border-[1px] border-(--gray-300) px-4 ${className}`}
      >
        <span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M18.3332 5.00065C18.3332 4.08398 17.5832 3.33398 16.6665 3.33398H3.33317C2.4165 3.33398 1.6665 4.08398 1.6665 5.00065M18.3332 5.00065V15.0007C18.3332 15.9173 17.5832 16.6673 16.6665 16.6673H3.33317C2.4165 16.6673 1.6665 15.9173 1.6665 15.0007V5.00065M18.3332 5.00065L9.99984 10.834L1.6665 5.00065"
              stroke="#667085"
              strokeWidth="1.66667"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <input
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          type={type}
          placeholder={placeholder}
          className="w-full bg-transparent text-[#1E1E1E] outline-none"
        />
      </div>
    </div>
  );
};

export default InputEmail;
