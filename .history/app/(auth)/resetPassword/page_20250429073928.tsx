import Button from "@/components/button";
import ForgotIcon from "@/components/forgotIcon";
import Logo from "@/components/logo";

export default function ResetPassword() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="mx-auto pb-[8rem]">
          <div className="h-[566px] bg-(--white) mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            
              <Button
                text="Resend Email"
                className="w-[250px] h-[56px]"
                type="submit"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
