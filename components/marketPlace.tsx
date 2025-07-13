import ShopButton from './shopButton';

export default function MarketPlace() {
  return (
    <>
      <div className="mx-10 my-[2rem]">
        <div className="image">
          <div className="py-20 px-14">
            <h2 className="jakarta font-[600] text-[32px] leading-[120%] text-white ">
              Cash In Without the <span className="text-[#2DCE89]">Chaos!</span>
            </h2>
            <h6 className="jakarta py-4 font-[300] text-[16px] leading-[120%] text-white">
              Easy Sales. Real Income. Zero Headaches.
            </h6>
            <ShopButton />
          </div>
        </div>
      </div>
    </>
  );
}
