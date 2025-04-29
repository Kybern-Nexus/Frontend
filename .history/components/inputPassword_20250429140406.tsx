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
        className={`focus-within:border-(--secondary-600) flex h-[44px] mt-[5px] items-center justify-between gap-[7px] rounded-[8px] border-[1px] border-(--gray-300) px-4 ${className}`}
      >
        <span className="flex w-full gap-[5px]">
          <svg
            width="18"
            height="20"
            viewBox="0 0 18 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4.83333 9.16602V5.83268C4.83333 4.72761 5.27232 3.66781 6.05372 2.8864C6.83512 2.105 7.89493 1.66602 9 1.66602C10.1051 1.66602 11.1649 2.105 11.9463 2.8864C12.7277 3.66781 13.1667 4.72761 13.1667 5.83268V9.16602M3.16667 9.16602H14.8333C15.7538 9.16602 16.5 9.91221 16.5 10.8327V16.666C16.5 17.5865 15.7538 18.3327 14.8333 18.3327H3.16667C2.24619 18.3327 1.5 17.5865 1.5 16.666V10.8327C1.5 9.91221 2.24619 9.16602 3.16667 9.16602Z"
              stroke="#667085"
              strokeWidth="1.66667"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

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
            <svg
              width="21"
              height="15"
              viewBox="0 0 21 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M1.25 7.5C1.25 7.5 4.25 1.125 10.625 1.125C17 1.125 20 7.5 20 7.5C20 7.5 17 13.875 10.625 13.875C4.25 13.875 1.25 7.5 1.25 7.5Z"
                stroke="#9B9B9B"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

export default InputPassword;
