export default function ShopButton() {
    return (
      <div className="flex gap-[16px] pt-6">
        <button className="flex items-center justify-center bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% h-[48px] w-[290px] px-4 rounded-[8px] gap-[6px]">
          <h2 className="text-[16px] font-[600] leading-[120%] jakarta text-white">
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
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </button>
        <h2>
          Open <span className="font-[600]">your own store</span>
          <br />
          for <span className="font-[600]">free</span> today
        </h2>
      </div>
    );
}