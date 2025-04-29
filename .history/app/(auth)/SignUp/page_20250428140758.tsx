"use client";
import Logo from "@/components/logo";
import Cover from "@/components/cover";

export default function SignUp() {
    return (
        <>
            <div className="background">
                
                <div className="grid grid-cols-2 mx-10 pt-6">
                    <div>
                        <Logo/>
                        <Cover/>

                    </div>
                    
                    
                    <div className="border-[0.5px] border-(--primary-300) rounded-[24px]">

                    </div>
                </div>
            </div>
        </>
    )
}