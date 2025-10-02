import Btn from '../button/btn';


interface AddProductHeaderProps {
  showSkip?: boolean;
  isFormComplete?: boolean; 
}

export default function AddProductHeader({ showSkip, isFormComplete }: AddProductHeaderProps) {
  return (
    <>
      <div className="flex justify-between flex-col lg:flex-row items-center">
        <div className="flex items-center gap-[8px] px-2">
          <svg
            className="md:h-[42px] md:w-[42px] h-[33px] w-[33px]"
            viewBox="0 0 42 42"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="42" height="42" rx="21" fill="#FBF0E6" />
            <path
              d="M21 6L34 12.5V28.75L21 35.2344L8 28.75V12.5L21 6ZM30.7656 13.125L21 8.25L17.2344 10.125L26.9375 15.0312L30.7656 13.125ZM21 18L24.7188 16.1562L15 11.25L11.2344 13.125L21 18ZM10 14.75V27.5L20 32.5V19.75L10 14.75ZM22 32.5L32 27.5V14.75L22 19.75V32.5Z"
              fill="#D96C06"
            />
          </svg>
          <h2 className="md:text-[24px] text-[20px] jakarta font-[600] leading-[120%] text-(--gray-900)">
            Add New Product
          </h2>
        </div>
        <div>
          {showSkip && (
            <div
              className="flex items-center flex-col md:flex-row pt-6 lg:pt-0 
            gap-[24px]"
            >
              <div className=''>
                <Btn
                  text="Skip for later"
                  type="button"
                  className="border-[1px] bg-transparent border-(--primary-600) md:w-[167px] h-[46px] rounded-[8px] jakarta font-[600] md:text-[16px] text-[12px] leading-[120%] text-(--primary-600)"
                />
              </div>

              <Btn
                text="Discard"
                type="button"
                className="border-[1px] bg-transparent border-(--primary-600) md:w-[130px] h-[46px] w-full rounded-[8px] jakarta font-[600] md:text-[16px] text-[12px] leading-[120%] text-(--primary-600)"
              />
              <button
                type="submit"
                disabled={!isFormComplete}
                className={`jakarta font-[600] md:text-[16px] text-[12px] flex items-center justify-center gap-[6px] leading-[120%] md:w-[193px] h-[46px] w-full  rounded-[8px] border-[1px] cursor-pointer 
                ${isFormComplete ? 'bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white' : 'bg-transparent border-(--primary-600) text-(--primary-600) cursor-not-allowed'}
              `}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 22 22"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M20 14V18C20 18.5304 19.7893 19.0391 19.4142 19.4142C19.0391 19.7893 18.5304 20 18 20H4C3.46957 20 2.96086 19.7893 2.58579 19.4142C2.21071 19.0391 2 18.5304 2 18V14M16 7L11 2M11 2L6 7M11 2V14"
                    stroke={isFormComplete ? '#fff' : '#c56205'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <h5>Upload Product</h5>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
