export default function SearchBtn() {
    return (
      <>
        <button className="h-[44px] w-[133px] rounded-[8px] bg-(--secondary-500) flex items-center justify-center gap-[6px] cursor-pointer">
          <h2 className="font-[600] jakarta leading-[120%] text-[16px] text-(--white)">Search</h2>
          <span>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </>
    );
}