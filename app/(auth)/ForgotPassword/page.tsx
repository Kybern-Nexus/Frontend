import Button from '@/components/button';
import ForgotIcon from '@/components/forgotIcon';
import InputEmail from '@/components/inputEmail';
import Label from '@/components/label';
import Logo from '@/components/logo';

export default function ForgotPassword() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="lg:pb-[16rem] pb-[20rem] md:pb-[28rem] flex justify-center">
          <div className="h-[468px] bg-(--white) md:w-[610px] mx-4 w-full md:mx-0 border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <ForgotIcon />
            </div>
            <div className="text-center">
              <h2 className="poppins font-[600] md:text-[32px] text-[24px] leading-[100%] text-[#1A1A1A] pt-4">
                Forgot Password
              </h2>
              <h5 className="poppins font-[400] md:text-[16px] text-[14px] leading-[100%] text-[#00000099] pt-4">
                No worries, we’ll send you reset instructions
              </h5>
            </div>
            <form action="">
              <div className="md:mx-20 mx-4 mt-10">
                <Label text="Email" hideIcon={true} />
                <InputEmail placeholder="Email address" />
              </div>
              <div className="md:mx-20 mx-4 mt-6">
                <Button
                  text="Submit"
                  type="submit"
                  className="h-[44px] w-full"
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
