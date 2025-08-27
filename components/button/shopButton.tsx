import Link from 'next/link';

interface ShopButtonProps {
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

export default function ShopButton({ type, className }: ShopButtonProps) {
  return (
    <>
      <Link href="/create-store">
        <div className="flex pt-6">
          <button
            type={type}
            className={`mx-auto flex items-center justify-center bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% h-[48px]  rounded-[8px] gap-[6px] px-2 cursor-pointer ${className}`}
          >
            <h2 className="md:text-[16px] text-[12px] font-[600] leading-[120%] jakarta text-white">
              Open your MartsPlaza Shop
            </h2>
            <span>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M7 17L17 7M17 7H7M17 7V17"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        </div>
      </Link>
    </>
  );
}
