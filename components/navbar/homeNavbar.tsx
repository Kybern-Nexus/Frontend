import Btn from '../button/btn';
import SearchBar from '../form/searchBar';
import Profile from '../homepage/profile';
import HomeLogo from '../icon/homeLogo';

export default function HomeNavbar() {
  return (
    <>
      <div className="bg-(--primary-500) h-[88px] py-4 px-6 xl:px-10 fixed top-0 left-0 w-full z-50 overflow-hidden">
        <div className="flex items-center justify-between">
          {/* logo */}
          <HomeLogo/>
          <div className="flex items-center gap-[14px]">
            <SearchBar
              placeholder="Search for products,brands and categories"
              className="w-[384px] h-[52px]"
            />
            <Btn
              text="Search"
              hideIcon={true}
              className="bg-(--secondary-500) w-[108px] h-[48px] text-white text-[14px]"
              type="button"
            />
          </div>
          <div>
            <Profile />
          </div>
        </div>
      </div>
    </>
  );
}
