"use client";

import Logo from "@/components/logo";

export default function UserType() {
    return (
      <>
        <div className="background h-screen">
          <div className="flex justify-center">
            <Logo />
          </div>
          <div className="py-[5rem] flex justify-center w-[732px] bg-(--white)">
            <div className="bg-(--white) border-[0.5px] border-(--primary-300) h-[661px] rounded-[24px]"></div>
          </div>
        </div>
      </>
    );
}