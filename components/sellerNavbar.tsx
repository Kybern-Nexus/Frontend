import Btn from './btn';
import HeaderLogo from './headerLogo';
import Link from 'next/link';


export default function SellerNavbar() {
  return (
    <>
      <div className="fixed top-0 left-0 w-full z-50 bg-(--primary-500) h-[88px]">
        <div className="flex items-center justify-between pt-4 px-10">
          <div>
            <HeaderLogo />
          </div>
          <div className="flex items-center gap-[24px]">
            <h2 className="text-white text-[16px] font-[500] leading-[120%] jakarta">
              About Martsplaza
            </h2>
            <h2 className="text-white text-[16px] font-[500] leading-[120%] jakarta">
              Drop-off Centers
            </h2>
            <div className="flex items-center gap-[8px]">
              <Btn
                type="submit"
                className="border-[1px] w-[99px] border-(--secondary-300) text-(--secondary-300)"
                text="Sign in"
              />
              <Link href="/createstore">
                <Btn
                  type="submit"
                  className="bg-(--secondary-500) w-[106px] text-white"
                  text="Sign up"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
