import Button from '@/components/button';
import Logo from '@/components/logo';
import VerifyEmailIcon from '@/components/verifyEmailIcon';

export default function VerifyLink() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="pb-[10rem]">
          <div className="h-[327px] mx-auto w-[610px] bg-(--white) mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <VerifyEmailIcon />
            </div>
            <div className="text-center">
              <h2 className="poppins font-[600] text-[32px] leading-[100%] text-[#1E1E1E] pt-4">
                Forgot Password
              </h2>
              <p className="jakarta font-[400] text-[16px] leading-[120%] text-[#1E1E1E] pt-8">
                A verification link has been sent to jane***@gmail.com. Please{' '}
                <br />
                check your mail to reset your password
              </p>
            </div>
            
          </div>
        </div>
      </div>
    </>
  );
}
