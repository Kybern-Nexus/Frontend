import Logo from '@/components/logo';

export default function VerifyEmail() {
  return (
    <>
      <div className="background">
        <div className="flex justify-center py-[3rem]">
          <Logo />
        </div>
        <div className="mx-auto pb-[8rem]">
          <div className="h-[468px] bg-(--white) mx-[15rem] border-[0.5px] rounded-[24px] border-(--primary-300)">
            <svg
              width="92"
              height="92"
              viewBox="0 0 92 92"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g filter="url(#filter0_d_4064_25360)">
                <g clip-path="url(#clip0_4064_25360)">
                  <rect
                    x="5.20001"
                    y="3.19922"
                    width="81.6"
                    height="81.6"
                    rx="40.8"
                    fill="#ACAE08"
                  />
                  <g clip-path="url(#clip1_4064_25360)">
                    <mask
                      id="mask0_4064_25360"
                      style="mask-type:luminance"
                      maskUnits="userSpaceOnUse"
                      x="3"
                      y="14"
                      width="85"
                      height="84"
                    >
                      <path
                        d="M87.9998 14H3.99982V98H87.9998V14Z"
                        fill="white"
                      />
                    </mask>
                    <g mask="url(#mask0_4064_25360)">
                      <path
                        d="M20.1673 85.0091L71.8294 85.009C74.5468 85.009 76.7495 82.8063 76.7495 80.0889L76.7495 50.5677L48.6502 32.5844C47.0336 31.5499 44.9628 31.5499 43.3462 32.5844L15.2471 50.5678L15.2472 80.089C15.2472 82.8064 17.4499 85.0091 20.1673 85.0091Z"
                        fill="#E1AD16"
                      />
                      <path
                        d="M22.629 32.9687L69.3709 32.9687C70.7296 32.9687 71.831 33.7501 71.831 34.7138L71.8311 77.4673L20.1689 77.4674L20.1689 34.7139C20.1689 33.7502 21.2703 32.9687 22.629 32.9687Z"
                        fill="#EDEDED"
                      />
                      <path
                        d="M15.2471 50.5625L43.3462 68.5458C44.9628 69.5803 47.0336 69.5803 48.6502 68.5458L76.7495 50.5624L76.7495 80.0836C76.7495 82.801 74.5468 85.0037 71.8294 85.0037L20.1672 85.0038C17.4498 85.0038 15.2471 82.8011 15.2471 80.0837L15.2471 50.5625Z"
                        fill="#F9CA2B"
                      />
                      <path
                        d="M43.3459 68.5677L42.1504 67.8027L17.0403 83.8734C17.9063 84.6049 19.0004 85.0108 20.1338 85.0211L71.8623 85.021C72.9957 85.0107 74.0898 84.6048 74.9558 83.8733L49.8457 67.8027L48.6499 68.5677C47.0333 69.6022 44.9625 69.6022 43.3459 68.5677Z"
                        fill="#F6C01E"
                      />
                      <path
                        d="M26.8467 39.6719L39.0752 39.6719"
                        stroke="#CFCFCF"
                        stroke-width="2.52"
                        stroke-miterlimit="10"
                        stroke-linecap="round"
                      />
                      <path
                        d="M26.8465 45.9707L46.9152 45.9707"
                        stroke="#CFCFCF"
                        stroke-width="2.52"
                        stroke-miterlimit="10"
                        stroke-linecap="round"
                      />
                      <path
                        d="M26.8464 52.2734L36.8808 52.2734"
                        stroke="#CFCFCF"
                        stroke-width="2.52"
                        stroke-miterlimit="10"
                        stroke-linecap="round"
                      />
                    </g>
                  </g>
                </g>
              </g>
              <defs>
                <filter
                  id="filter0_d_4064_25360"
                  x="0.400012"
                  y="0.799219"
                  width="91.2"
                  height="91.1996"
                  filterUnits="userSpaceOnUse"
                  color-interpolation-filters="sRGB"
                >
                  <feFlood flood-opacity="0" result="BackgroundImageFix" />
                  <feColorMatrix
                    in="SourceAlpha"
                    type="matrix"
                    values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                    result="hardAlpha"
                  />
                  <feOffset dy="2.4" />
                  <feGaussianBlur stdDeviation="2.4" />
                  <feComposite in2="hardAlpha" operator="out" />
                  <feColorMatrix
                    type="matrix"
                    values="0 0 0 0 0.243137 0 0 0 0 0.203922 0 0 0 0 0.270588 0 0 0 0.16 0"
                  />
                  <feBlend
                    mode="normal"
                    in2="BackgroundImageFix"
                    result="effect1_dropShadow_4064_25360"
                  />
                  <feBlend
                    mode="normal"
                    in="SourceGraphic"
                    in2="effect1_dropShadow_4064_25360"
                    result="shape"
                  />
                </filter>
                <clipPath id="clip0_4064_25360">
                  <rect
                    x="5.20001"
                    y="3.19922"
                    width="81.6"
                    height="81.6"
                    rx="40.8"
                    fill="white"
                  />
                </clipPath>
                <clipPath id="clip1_4064_25360">
                  <rect
                    width="84"
                    height="84"
                    fill="white"
                    transform="translate(3.99982 14)"
                  />
                </clipPath>
              </defs>
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
