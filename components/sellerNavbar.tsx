import HeaderContent from './headerContent';
import HeaderLogo from './headerLogo';
import SearchBar from './searchBar';
import SearchBtn from './searchBtn';

export default function SellerNavbar() {
  return (
    <>
      <div className="fixed top-0 left-0 w-full z-50 bg-(--primary-500) h-[88px]">
        <div className="flex items-center justify-between p-4">
          <div>
            <HeaderLogo />
          </div>

          <div className="flex items-center justify-center gap-[14px]">
            <SearchBar
              placeholder="Search for products, brands and categories"
              className="w-[384px] h-[52px]"
            />
            <SearchBtn />
          </div>

          <div>
            <HeaderContent />
          </div>
        </div>
      </div>
      <div className="bg-white h-[73px] py-4 px-10 text-[20px] mt-[5.6rem] font-[700] leading-[120%] jakarta text-(--primary-400)">
        Sell on MartsPlaza
      </div>
    </>
  );
}
