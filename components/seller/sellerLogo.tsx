'use client';
import { useRef, useState, useEffect } from 'react';
import { getAccessToken } from '@/utils/auth';
import Image from 'next/image';
import { toast } from 'react-toastify';
import { uploadFile, deleteFile } from '@/lib/storage';

interface SellerLogoProps {
  onUpload?: (logoUrl: string) => void;
  value?: string;
}

export default function SellerLogo({ onUpload, value }: SellerLogoProps) {
  const [preview, setPreview] = useState<string | null>(value || null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreview(value || null);
  }, [value]);

  // Handle file upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadResponse = await uploadFile(file, { bucketType: 'logo' });
      const publicUrl = uploadResponse.data.url;
      const fileName = uploadResponse.data.file_name;

      setPreview(publicUrl);
      onUpload?.(publicUrl);
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  // Handle remove image
  const handleRemove = async () => {
    if (preview) {
      try {
        const fileName = preview.split('/').pop();
        if (!fileName) throw new Error('Could not determine file name from preview URL');

        const response = await deleteFile(fileName, { bucketType: 'logo' });
        if (!response.message) throw new Error('Failed to delete image');

        toast.success('Image removed successfully');
      } catch (error) {
        console.error('Error deleting image:', error);
        toast.error('Failed to remove image');
      }
    }

    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onUpload?.('');
  };

  return (
    <>
      {/* IMAGE PREVIEW SECTION */}
      <div className="flex items-center justify-center my-6">
        <div
          className={`h-[200px] w-[200px] border-[0.6px] border-dashed flex items-center justify-center rounded-full overflow-hidden 
          ${preview ? '' : 'bg-gray-50'}`}
        >
          {!preview ? (
            <svg
              width="60"
              height="60"
              viewBox="0 0 60 60"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g clipPath="url(#clip0_6553_9687)">
                <path
                  d="M22.5 26.875C18.7 26.875 15.625 23.8 15.625 20C15.625 16.2 18.7 13.125 22.5 13.125C26.3 13.125 29.375 16.2 29.375 20C29.375 23.8 26.3 26.875 22.5 26.875ZM22.5 16.875C20.775 16.875 19.375 18.275 19.375 20C19.375 21.725 20.775 23.125 22.5 23.125C24.225 23.125 25.625 21.725 25.625 20C25.625 18.275 24.225 16.875 22.5 16.875Z"
                  fill="#696969"
                />
                <path
                  d="M37.5 56.875H22.5C8.925 56.875 3.125 51.075 3.125 37.5V22.5C3.125 8.925 8.925 3.125 22.5 3.125H32.5C33.525 3.125 34.375 3.975 34.375 5C34.375 6.025 33.525 6.875 32.5 6.875H22.5C10.975 6.875 6.875 10.975 6.875 22.5V37.5C6.875 49.025 10.975 53.125 22.5 53.125H37.5C49.025 53.125 53.125 49.025 53.125 37.5V25C53.125 23.975 53.975 23.125 55 23.125C56.025 23.125 56.875 23.975 56.875 25V37.5C56.875 51.075 51.075 56.875 37.5 56.875Z"
                  fill="#696969"
                />
                <path
                  d="M53.125 14.375H39.375C38.35 14.375 37.5 13.525 37.5 12.5C37.5 11.475 38.35 10.625 39.375 10.625H53.125C54.15 10.625 55 11.475 55 12.5C55 13.525 54.15 14.375 53.125 14.375Z"
                  fill="#696969"
                />
                <path
                  d="M46.25 21.25C45.225 21.25 44.375 20.4 44.375 19.375V5.625C44.375 4.6 45.225 3.75 46.25 3.75C47.275 3.75 48.125 4.6 48.125 5.625V19.375C48.125 20.4 47.275 21.25 46.25 21.25Z"
                  fill="#696969"
                />
                <path
                  d="M6.67524 49.25C6.07524 49.25 5.47524 48.95 5.12524 48.425C4.55024 47.575 4.77524 46.4 5.62524 45.825L17.9502 37.55C20.6502 35.75 24.3752 35.95 26.8252 38.025L27.6502 38.75C28.9002 39.825 31.0252 39.825 32.2502 38.75L42.6502 29.825C45.3252 27.55 49.4752 27.55 52.1502 29.825L56.2252 33.325C57.0002 34 57.1002 35.175 56.4252 35.975C55.7502 36.75 54.5752 36.85 53.7752 36.175L49.7002 32.675C48.4502 31.6 46.3252 31.6 45.1003 32.675L34.7002 41.6C32.0502 43.875 27.8752 43.875 25.2002 41.6L24.3752 40.875C23.2252 39.9 21.3252 39.8 20.0502 40.675L7.75024 48.95C7.40024 49.15 7.02524 49.25 6.67524 49.25Z"
                  fill="#696969"
                />
              </g>
              <defs>
                <clipPath id="clip0_6553_9687">
                  <rect width="60" height="60" fill="white" />
                </clipPath>
              </defs>
            </svg>
          ) : (
            <Image
              src={preview}
              alt="Store logo"
              className="h-full w-full object-cover rounded-full"
              width={200}
              height={200}
            />
          )}
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex items-center justify-center gap-[32px]">
        {/* Remove button */}
        <button
          type="button"
          className={`md:w-[193px] w-full h-[40px] text-(--secondary-600) flex items-center justify-center gap-[6px] rounded-[8px] border-[1px] border-(--secondary-600) transition-all ${
            preview ? 'cursor-pointer hover:bg-gray-50' : 'opacity-50 cursor-not-allowed'
          }`}
          onClick={handleRemove}
          disabled={!preview}
        >
          <svg
            className="md:w-[24px] md:h-[24px] w-[15px] h-[15px]"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M3 6H5M5 6H21M5 6V20C5 20.5304 5.21071 21.0391 5.58579 21.4142C5.96086 21.7893 6.46957 22 7 22H17C17.5304 22 18.0391 21.7893 18.4142 21.4142C18.7893 21.0391 19 20.5304 19 20V6M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M10 11V17M14 11V17"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h2 className="font-[600] jakarta leading-[120%] md:text-[16px] text-[12px]">
            Remove image
          </h2>
        </button>

        {/* Upload button */}
        <div className="md:w-[205px] w-full">
          <label
            className={`h-[40px] text-white bg-(--secondary-500) flex items-center justify-center gap-[6px] rounded-[8px] transition-all ${
              uploading
                ? 'opacity-70 cursor-not-allowed'
                : 'cursor-pointer hover:bg-(--secondary-600)'
            }`}
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Uploading...
              </span>
            ) : (
              <>
                <svg
                  className="md:w-[16px] md:h-[16px] h-[12px] w-[12px]"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M8 1V15M1 8H15"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <h2 className="font-[600] jakarta leading-[120%] md:text-[16px] text-[12px]">
                  Add store image
                </h2>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              disabled={uploading}
              ref={fileInputRef}
            />
          </label>
        </div>
      </div>
    </>
  );
}
