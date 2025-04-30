import Button from '@/components/button';
import Logo from '@/components/logo';
import VerifyEmailIcon from '@/components/verifyEmailIcon';

export default function VerifyEmail() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[16rem] md:pb-[28rem] pb-[18rem] flex justify-center">
          <div className="h-[468px] md:w-[610px] w-full mx-4 md:mx-0 bg-(--white) border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center md:pt-14 pt-6">
              <VerifyEmailIcon />
            </div>
            <div className="text-center">
              <h2 className="jakarta font-[700] md:text-[32px] text-[24px] leading-[120%] text-(--gray-900) pt-4">
                Verify your email address
              </h2>
              <h5 className="jakarta font-[400] md:text-[16px] text-[12px] leading-[120%] text-[#00000099] pt-2">
                We just sent you an email to verify your account.
              </h5>
              <p className="jakarta font-[400] md:text-[24px] text-[16px] px-2 text-[20px] leading-[120%] text-[#00000099] pt-4">
                We’ve sent a verification link to your inbox <br />
                check it to continue!
              </p>
            </div>
            <div className="flex items-center justify-center gap-[24px] mt-10 mx-4 flex-col md:flex-row">
              <h2 className="jakarta cursor-pointer hover:text-(--gray-900) font-[400] md:text-[16px] text-[13px] leading-[120%] text-[#00000099]">
                Didn’t get any email?
              </h2>
              <Button
                text="Resend Email"
                className="md:w-[250px] w-full md:h-[56px] h-[44px]"
                type="submit"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
