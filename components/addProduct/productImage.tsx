import { ChangeEvent, useEffect, useState } from 'react';
import { getAccessToken } from '@/utils/auth';
import { toast } from 'react-toastify';
import Button from '@/components/button/button';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';

interface ImageFile {
  id: string;
  fileName: string;
}

interface ProductImageProps {
  goNext?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  images: ImageFile[];
  setImages: React.Dispatch<React.SetStateAction<ImageFile[]>>;
}

export default function ProductImage({
  goNext,
  onValidityChange,
  images,
  setImages,
}: ProductImageProps) {
  const [isUploading, setIsUploading] = useState(false);

  // Handle file upload with Supabase
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    setIsUploading(true); // start uploading

    try {
      const token = getAccessToken();
      if (!token) throw new Error('User is not authenticated');

      await supabase.auth.setSession({
        access_token: token,
        refresh_token: '',
      });

      for (const file of files) {
        // Generate local preview
        const localPreview = URL.createObjectURL(file);
        const tempId = `${Date.now()}-${file.name}`;
        setImages((prev) => [...prev, { id: localPreview, fileName: tempId }]);

        const fileName = `${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('product_images')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('product_images')
          .getPublicUrl(fileName);

        if (!publicUrlData) throw new Error('Failed to get public URL');
        const publicUrl = publicUrlData.publicUrl;

        // Replace temp preview with real URL
        setImages((prev) =>
          prev.map((img) => (img.fileName === tempId ? { id: publicUrl, fileName } : img))
        );

        URL.revokeObjectURL(localPreview);
      }

      toast.success('Images uploaded successfully');
    } catch (error: any) {
      console.error('Error uploading to Supabase:', error);
      toast.error(error.message);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Remove image from Supabase + state
  const removeImage = async (fileName: string) => {
    try {
      const token = getAccessToken();
      if (!token) throw new Error('User is not authenticated');

      await supabase.auth.setSession({
        access_token: token,
        refresh_token: '',
      });

      const { error } = await supabase.storage.from('product_images').remove([fileName]);

      if (error) throw error;

      // Update state
      setImages((prev) => prev.filter((img) => img.fileName !== fileName));

      toast.success('Image removed successfully');
    } catch (error: any) {
      console.error('Error deleting from Supabase:', error);
      toast.error(error.message);
    }
  };

  const isFormValid = images.length > 0;
  useEffect(() => {
    if (onValidityChange) onValidityChange(isFormValid);
  }, [isFormValid, onValidityChange]);

  return (
    <div className="lg:border-[1px] p-2 lg:border border-0 md:p-6 border-(--gray-50) rounded-[16px]">
      <h2 className="text-[16px] hidden lg:flex inter font-[500] leading-[20px] text-(--gray-800)">
        Product image
      </h2>

      {/* Upload box */}
      <label
        htmlFor="fileInput"
        className="cursor-pointer h-[108px] md:mt-4 mt-6 bg-[#FDF7F2] border-dashed border-2 rounded-[14px] border-(--gray-300) flex flex-col items-center justify-center"
      >
        <svg
          width="33"
          height="32"
          viewBox="0 0 33 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {' '}
          <path
            d="M7.7793 10.3529C7.7793 9.10478 8.27509 7.90782 9.15762 7.02529C10.0401 6.14277 11.2371 5.64697 12.4852 5.64697C13.7333 5.64697 14.9302 6.14277 15.8127 7.02529C16.6953 7.90782 17.1911 9.10478 17.1911 10.3529C17.1911 11.6009 16.6953 12.7979 15.8127 13.6804C14.9302 14.5629 13.7333 15.0587 12.4852 15.0587C11.2371 15.0587 10.0401 14.5629 9.15762 13.6804C8.27509 12.7979 7.7793 11.6009 7.7793 10.3529ZM12.4852 7.52933C11.7363 7.52933 11.0182 7.8268 10.4886 8.35632C9.95913 8.88583 9.66165 9.60401 9.66165 10.3529C9.66165 11.1017 9.95913 11.8199 10.4886 12.3494C11.0182 12.8789 11.7363 13.1764 12.4852 13.1764C13.234 13.1764 13.9522 12.8789 14.4817 12.3494C15.0112 11.8199 15.3087 11.1017 15.3087 10.3529C15.3087 9.60401 15.0112 8.88583 14.4817 8.35632C13.9522 7.8268 13.234 7.52933 12.4852 7.52933Z"
            fill="#3A3A3A"
          />{' '}
          <path
            d="M19.3051 0H13.1949C11.1244 0 9.50929 -1.40246e-08 8.21612 0.105412C6.90224 0.212706 5.83494 0.434824 4.87494 0.922353C3.28068 1.73453 1.98453 3.03068 1.17235 4.62494C0.682941 5.58494 0.462706 6.65224 0.355412 7.96612C0.25 9.26118 0.25 10.8725 0.25 12.9449V19.0551C0.25 20.8358 0.25 22.2776 0.317765 23.4692C0.322784 23.5909 0.330314 23.7164 0.340353 23.8456L0.346 23.904C0.411883 24.7812 0.524824 25.5492 0.73 26.2494C0.844196 26.6434 0.991647 27.0187 1.17235 27.3751C1.98453 28.9693 3.28068 30.2655 4.87494 31.0776C5.83494 31.5671 6.90224 31.7873 8.21612 31.8946C9.50929 32 11.1225 32 13.1949 32H19.3051C21.3756 32 22.9907 32 24.2839 31.8946C25.5978 31.7873 26.6651 31.5652 27.6251 31.0776C29.2193 30.2655 30.5155 28.9693 31.3277 27.3751C32.2613 25.5398 32.2556 23.3224 32.25 21.2744L32.2481 20.6306L32.25 19.0551V12.9449C32.25 10.8744 32.25 9.25929 32.1446 7.96612C32.0373 6.65224 31.8152 5.58494 31.3277 4.62494C30.5155 3.03068 29.2193 1.73453 27.6251 0.922353C26.6651 0.432941 25.5978 0.212706 24.2839 0.105412C22.9907 -1.40246e-08 21.3775 0 19.3051 0ZM2.23212 23.8795L2.22082 23.7478C2.14365 22.5656 3.35588 21.3948 4.25188 20.5308C4.3962 20.3928 4.52922 20.2629 4.65094 20.1412C5.12529 19.6631 5.44718 19.4466 5.73518 19.3431C6.36119 19.1142 7.04798 19.1142 7.674 19.3431C7.96012 19.4466 8.282 19.6631 8.75635 20.1412C9.23635 20.6249 9.80294 21.3026 10.6086 22.2682C10.8336 22.5388 11.1131 22.759 11.4289 22.9143C11.7447 23.0696 12.0897 23.1565 12.4414 23.1695C12.7931 23.1825 13.1436 23.1212 13.47 22.9895C13.7964 22.8579 14.0913 22.659 14.3356 22.4056L19.9884 16.5496C20.1521 16.3802 20.3234 16.1882 20.5004 15.9906C21.1498 15.264 21.8895 14.4358 22.7535 14.1478C23.3321 13.9553 23.9575 13.9553 24.5361 14.1478C25.9912 14.6334 27.3578 16.2729 28.5455 17.6979C28.986 18.2249 29.4001 18.7238 29.7879 19.1228C30.2604 19.6141 30.3677 19.8965 30.3658 20.5591C30.3601 22.1967 30.3281 23.3958 30.2246 24.3332C30.1173 25.2838 29.9366 25.9558 29.6505 26.5205C29.0188 27.7606 28.0106 28.7688 26.7705 29.4005C26.1192 29.7318 25.3286 29.92 24.1314 30.0179C22.9229 30.1176 21.3851 30.1176 19.2618 30.1176H13.2382C11.1149 30.1176 9.57706 30.1176 8.37047 30.0179C7.17141 29.92 6.38082 29.7318 5.72953 29.4005C4.40621 28.7248 3.35015 27.6216 2.73282 26.2701C2.47306 25.6659 2.31871 24.928 2.23212 23.8795ZM30.3676 17.0165L28.6265 15.2132C28.0375 14.5826 27.4247 13.9748 26.7893 13.3911C26.2566 12.9242 25.7389 12.5647 25.1309 12.3633C24.1662 12.0422 23.1234 12.0422 22.1587 12.3633C21.5507 12.5647 21.0331 12.9242 20.5022 13.3911C19.9846 13.8428 19.3954 14.4546 18.6632 15.2132L12.9804 21.0974C12.9197 21.1605 12.8465 21.2101 12.7654 21.2429C12.6843 21.2757 12.5971 21.291 12.5097 21.2878C12.4223 21.2846 12.3365 21.263 12.258 21.2243C12.1795 21.1857 12.1101 21.1309 12.0542 21.0635L12.026 21.0296C11.2542 20.1054 10.6368 19.3638 10.0928 18.8141C9.53565 18.2532 8.98224 17.8165 8.31965 17.5736C7.2761 17.1921 6.1312 17.1921 5.08765 17.5736C4.42506 17.8184 3.87353 18.2513 3.31447 18.816C2.90337 19.2396 2.50902 19.6792 2.13235 20.1336V12.9882C2.13235 10.8649 2.13235 9.32706 2.23212 8.12047C2.33 6.92141 2.51824 6.13082 2.84953 5.47953C3.48124 4.23944 4.48944 3.23124 5.72953 2.59953C6.38082 2.26824 7.17141 2.08 8.37047 1.98212C9.57706 1.88235 11.1149 1.88235 13.2382 1.88235H19.2618C21.3851 1.88235 22.9229 1.88235 24.1295 1.98212C25.3286 2.08 26.1192 2.26824 26.7705 2.59953C28.0106 3.23124 29.0188 4.23944 29.6505 5.47953C29.9818 6.13082 30.17 6.92141 30.2679 8.12047C30.3676 9.32706 30.3676 10.8649 30.3676 12.9882V17.0165Z"
            fill="#3A3A3A"
          />{' '}
        </svg>

        <div className="text-center pt-2">
          <h3 className="text-[12px] font-[500] text-(--gray-800)">
            Click to upload or drag and drop image
          </h3>
          <h6 className="text-[10px] font-[400] text-(--gray-300)">
            Max 10mb file size, only PNG and JPEG files.
          </h6>
        </div>
      </label>

      <input
        id="fileInput"
        type="file"
        accept="image/png, image/jpeg"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Uploading state */}
      {isUploading && <p className="text-[12px] mt-2 text-(--gray-400)">Uploading...</p>}

      {/* Image previews */}
      <div className="flex gap-[16px] mt-4 flex-wrap">
        {images.map((img) => (
          <div key={img.id} className="relative">
            <div className="w-[80px] h-[80px] rounded-[10px] overflow-hidden border-[1px] border-(--gray-300)">
              <Image
                src={img.id}
                alt="preview"
                width={80}
                height={80}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Remove button */}
            <button
              type="button"
              onClick={() => removeImage(img.fileName)}
              className="absolute -top-2 -right-2 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-md"
            >
              <svg
                width="25"
                height="24"
                viewBox="0 0 25 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="0.5" width="24" height="24" rx="12" fill="#FCE7EB" />{' '}
                <path
                  d="M10.1211 14.243L12.7426 11.6215L15.3641 14.243M15.3641 9L12.7421 11.6215L10.1211 9"
                  stroke="#4B4B4B"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <Button
        text="Next"
        className="h-[48px] w-[191px] items-center mt-6 mb-10 lg:hidden flex justify-center"
        type="button"
        isActive={isFormValid}
        onClick={isFormValid ? goNext : undefined}
      />
    </div>
  );
}
