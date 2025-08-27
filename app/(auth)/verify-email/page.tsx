import AuthLogo from '@/components/icon/authLogo';
import Timer from '@/components/form/timer';
import VerifyEmailIcon from '@/components/icon/verifyEmailIcon';

export default function VerifyEmail() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <AuthLogo />
        </div>
        <div className="pb-[5rem] flex justify-center">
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
            <div>
              <Timer initialTime={60} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
