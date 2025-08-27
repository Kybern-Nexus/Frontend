import ShopButton from '../button/shopButton';

export default function MarketPlace() {
  return (
    <>
      <div className="lg:mx-10 mx-4 my-[2rem]">
        <div className="image">
          <div className="py-20 md:px-14 text-center lg:text-start">
            <h2 className="jakarta font-[600] md:text-[32px] text-[24px] leading-[120%] text-white ">
              Cash In Without the <span className="text-[#2DCE89]">Chaos!</span>
            </h2>
            <h6 className="jakarta py-4 font-[300] text-[16px] leading-[120%] text-white">
              Easy Sales. Real Income. Zero Headaches.
            </h6>
            <div className="flex justify-center lg:justify-start">
              <ShopButton className="w-[290px]" type="button" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
