interface AddProductBtn {
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}
export default function AddProductBtn({ className }: AddProductBtn) {
  return (
    <>
      <button
        className={`flex items-center w-full justify-center rounded-[8px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white font-[600] jakarta text-[16px] leading-[120%] cursor-pointer ${className}`}
      >
        <svg
          width="25"
          height="24"
          viewBox="0 0 25 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12.5 5V19M5.5 12H19.5"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <h2>Add product now</h2>
      </button>
    </>
  );
}
