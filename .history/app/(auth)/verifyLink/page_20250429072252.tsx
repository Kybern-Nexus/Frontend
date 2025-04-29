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
        <div className="mx-auto pb-[8rem]">
          <div className="h-[468px] bg-(--white) mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <div className="flex justify-center pt-14">
              <VerifyEmailIcon />
            </div>
            <div className="text-center">
              <h2 className="jakarta font-[700] text-[32px] leading-[120%] text-(--gray-900) pt-4">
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
                        <div className="mx-auto pb-[8rem]">
                          <div className="h-[468px] bg-(--white) mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
                            <div className="flex justify-center pt-14">
                              <VerifyEmailIcon />
                            </div>
                            <div className="text-center">
                              <h2 className="jakarta font-[700] text-[32px] leading-[120%] text-(--gray-900) pt-4">
                                Verify your email address
                              </h2>
                              <h5 className="jakarta font-[400] text-[16px] leading-[120%] text-[#00000099] pt-2">
                                We just sent you an email to verify your account.
                              </h5>
                              <p className="jakarta font-[400] text-[24px] leading-[120%] text-[#00000099] pt-4">
                                We’ve sent a verification link to your inbox — <br />
                                check it to continue!
                              </p>
                            </div>
                            <div className="flex items-center justify-center gap-[24px] mt-10">
                              <h2 className="jakarta font-[400] text-[16px] leading-[120%] text-[#00000099]">
                                Didn’t get any email?
                              </h2>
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
                
              </h2>
              <h5 className="jakarta font-[400] text-[16px] leading-[120%] text-[#00000099] pt-2">
                We just sent you an email to verify your account.
              </h5>
              <p className="jakarta font-[400] text-[24px] leading-[120%] text-[#00000099] pt-4">
                We’ve sent a verification link to your inbox — <br />
                check it to continue!
              </p>
            </div>
            <div className="flex items-center justify-center gap-[24px] mt-10">
              <h2 className="jakarta font-[400] text-[16px] leading-[120%] text-[#00000099]">
                Didn’t get any email?
              </h2>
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
