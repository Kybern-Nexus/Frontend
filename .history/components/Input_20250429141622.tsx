interface InputProps {
  placeholder?: string;
  className?: string;
  type?: string;
  id?: string;
}

export default function Input({ placeholder, className, id, type}: InputProps) {
  return (
    <>
      <div>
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
      <input
        type={type}
        id={id}
        name={id}
        className={`h-[44px] mt-[5px] border-(--gray-300) text-[#1E1E1E] rounded-[4px] outline-none w-full px-2 text-[14px] jakarta focus:border-(--secondary-600) border-[1px] ${className}`}
        placeholder={placeholder}
      />
    </>
  );
}
