"use client";
import Logo from "@/components/logo";
import Cover from "@/components/cover";

export default function SignUp() {
    return (
        <>
            <div className="background">
                
                <div className="grid grid-cols-2  pt-6 gap-[32px]">
                    <div className="ml-6">
                        <Logo/>
                        <Cover/>

                    </div>
                    <div className="border-[0.5px] bg-(--white) border-(--primary-300) rounded-[24px] mx-6 ">

                    </div>
                </div>
            </div>
        </>
    )
}