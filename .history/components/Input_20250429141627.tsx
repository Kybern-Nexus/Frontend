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
      
    </>
  );
}
