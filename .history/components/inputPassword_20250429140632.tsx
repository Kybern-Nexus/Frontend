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
            <svg
              width="21"
              height="18"
              viewBox="0 0 21 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M2.65291 1L18.6529 17M15.1529 13.756C13.7999 14.485 12.2709 15 10.6529 15C7.12291 15 4.01891 12.548 2.23991 10.779C1.76991 10.312 1.53491 10.079 1.38591 9.62C1.27891 9.293 1.27891 8.707 1.38591 8.38C1.53591 7.921 1.77091 7.687 2.24091 7.22C3.13791 6.328 4.37091 5.264 5.82491 4.427M18.1529 11.634C18.4859 11.341 18.7909 11.052 19.0649 10.78L19.0679 10.777C19.5359 10.311 19.7709 10.077 19.9199 9.621C20.0269 9.294 20.0269 8.707 19.9199 8.38C19.7699 7.922 19.5359 7.688 19.0659 7.221C17.2859 5.452 14.1839 3 10.6529 3C10.3149 3 9.98158 3.02133 9.65291 3.064M11.9759 10.5C11.5886 10.842 11.0839 11.0209 10.5676 10.999C10.0513 10.9772 9.56355 10.7564 9.20647 10.3829C8.84938 10.0094 8.65072 9.51219 8.6521 8.99546C8.65349 8.47872 8.85483 7.98258 9.21391 7.611"
                stroke="#9B9B9B"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
              <svg width="21" height="16" viewBox="0 0 21 16" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M1.25 8C1.25 8 4.25 1.625 10.625 1.625C17 1.625 20 8 20 8C20 8 17 14.375 10.625 14.375C4.25 14.375 1.25 8 1.25 8Z" stroke="#9B9B9B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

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
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

export default InputPassword;
