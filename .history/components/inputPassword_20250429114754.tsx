import { FiEye, FiEyeOff } from 'react-icons/fi';

interface InputPasswordProps {
  id: string;
  placeholder?: string;
  className?: string;
  showVisibility: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  togglePasswordVisibility: () => void;
}

const InputPassword: React.FC<InputPasswordProps> = ({
  id,
  placeholder,
  className,
  showVisibility,
  onChange,
  value,
  togglePasswordVisibility,
}) => {
  return (
    <div className="">
      <div
        className={`focus-within:border-(--secondary-600) flex h-[44px] items-center justify-between gap-[7px] rounded-xl border-[1px] border-(--gray-300) px-4 ${className}`}
      >
        <span className="flex w-full gap-[5px]">
          

          <input
            id={id}
            value={value}
            onChange={onChange}
            type={showVisibility ? 'text' : 'password'}
            placeholder={placeholder}
            className="text-[#1E1E1E] w-full bg-transparent outline-none"
          />
        </span>
        <button
          type="button"
          onClick={togglePasswordVisibility}
          className="text-[#888D93]"
        >
          {showVisibility ? (
            <FiEyeOff className="w-5 h-5" />
          ) : (
            <FiEye className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
};

export default InputPassword;
