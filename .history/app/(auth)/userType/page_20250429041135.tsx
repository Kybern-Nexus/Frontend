"use client";

import Logo from "@/components/logo";

export default function UserType() {
    return (
      <>
        <div className="background h-screen">
          <div className="flex justify-center py-[3rem]">
            <Logo />
          </div>
          <div className="pb-[5rem]">
            <div className="bg-(--white) border-[0.5px] border-(--primary-300) h-[661px] flex justify-center mx-[10rem] rounded-[24px]">
              <div className="text-center">
                <h2 className="jakarta font-[700] text-[24px] leading-[120%] text-(--gray-800) pt-[3rem]">
                  Buyer or Seller? Choose your vibe
                </h2>
                <h6 className="jakarta font-[400] text-[16px] leading-[120%] text-(--gray-500) pt-[2rem]">
                  We’ll shape your MartsPlaza experience to match. And hey, you
                  can change it <br />
                  anytime!
                </h6>
                        </div>
                        <div className="h-[318px] bg-(--primary-500)">
                            <span></span>

                        </div>
            </div>
          </div>
        </div>
      </>
    );
}