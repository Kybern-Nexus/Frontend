import { ChangeEvent, useEffect, useState } from 'react';
import Button from '@/components/button/button';
import { supabase } from '@/lib/supabase';
import { getAuthToken } from '@/utils/auth';
import { toast } from 'react-toastify';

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
      const token = getAuthToken();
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
      const token = getAuthToken();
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
            d="M19.3051 0H13.1949C11.1244 0 9.50929 -1.40246e-08 8.21612 0.105412C6.90224 0.212706 5.83494 0.434824 4.87494 0.922353C3.28068 1.73453 1.98453 3.03068 1.17235 4.62494C0.682941 5.58494 0.462706 6.65224 0.355412 7.96612C0.25 9.26118 0.25 10.8725 0.25 12.9449V19.0551C0.25 20.8358 0.25 22.2776 0.317765 23.4692C0.322784 23.5909 0.330314 23.7164 0.340353 23.8456L0.346 23.904C0.411883 24.7812 0.524824 25.5492 0.73 26.2494C0.844196 26.6434 0.991647 27.0187 1.17235 27.3751C1.98453 28.9693 3.28068 30.2655 4.87494 31.0776C5.83494 31.5671 6.90224 31.7873 8.21612 31.8946C9.50929 32 11.1225 32 13.1949 32H19.3051C21.3756 32 22.9907 32 24.2839 31.8946C25.5978 31.7873 26.6651 31.5652 27.6251 31.0776C29.2193 30.2655 30.5155 28.9693 31.3277 27.3751C32.2613 25.5398 32.2556 23.3224 32.25 21.2744L32.2481 20.6306L32.25 19.0551V12.9449C32.25 10.8744 32.25 9.25929 32.1446 7.96612C32.0373 6.65224 31.8152 5.58494 31.3277 4.62494C30.5155 3.03068 29.2193 1.73453 27.6251 0.922353C26.6651 0.432941 25.5978 0.212706 24.2839 0.105412C22.9907 -1.40246e-08 21.3775 0 19.3051 0ZM2.23212 23.8795L2.22082 23.7478C2.14365 22.5656 3.35588 21.3948 4.25188 20.5308C4.3962 20.3928 4.52922 20.2629 4.65094 20.1412C5.12529 19.6631 5.44718 19.4466 5.73518 19.3431C6.36119 19.1142 7.04798 19.1142 7.674 19.3431C7.96012 19.4466 8.282 19.6631 8.75635 20.1412C9.23635 20.6249 9.80294 21.3026 10.6086 22.2682C10.8336 22.5388 11.1131 22.759 11.4289 22.9143C11.7447 23.0696 12.0897 23.1565 12.4414 23.1695C12.7931 23.1825 13.1436 23.1212 13.47 22.9895C13.7964 22.8579 14.0913 22.659 14.3356 22.4056L19.9884 16.5496C20.1521 16.3802 20.3234 16.1882 20.5004 15.9906C21.1498 15.264 21.8895 14.4358 22.7535 14.1478C23.3321 13.9553 23.9575 13.9553 24.5361 14.1478C25.9912 14.6334 27.3578 16.2729 28.5455 17.6979C28.986 18.2249 29.4001 18.7238 29.7879 19.1228C30.2604 19.6141 30.3677 19.8965 30.3658 20.5591C30.3601 22.1967 30.3281 23.3958 30.2246 24.3332C30.1173 25.2838 29.9366 25.9558 29.6505 26.5205C29.0188 27.7606 28.0106 28.8101 26.8849 29.4418C25.9918 29.9312 24.9245 30.1514 23.6106 30.2587C22.3174 30.3641 20.7022 30.3641 18.6318 30.3641H13.8682C11.7978 30.3641 10.1826 30.3641 8.88943 30.2587C7.57555 30.1514 6.50825 29.9293 5.61825 29.4418C4.49254 28.8101 3.48436 27.7606 2.85268 26.5205C2.56655 25.9558 2.38594 25.2838 2.27865 24.3332C2.17518 23.3958 2.14318 22.1967 2.13754 20.5591C2.13566 19.8965 2.24296 19.6141 2.71546 19.1228C3.10322 18.7238 3.51728 18.2249 3.95778 17.6979C5.14553 16.2729 6.51212 14.6334 7.96728 14.1478C8.54586 13.9553 9.17128 13.9553 9.74986 14.1478C10.6139 14.4358 11.3535 15.264 12.003 15.9906C12.1799 16.1882 12.3512 16.3802 12.5149 16.5496L18.1678 22.4056C18.412 22.659 18.7069 22.8579 19.0333 22.9895C19.3588 23.1212 19.7093 23.1825 20.061 23.1695C20.4127 23.1565 20.7577 23.0696 21.0735 22.9143C21.3893 22.759 21.6688 22.5388 21.8938 22.2682C22.7014 21.3026 23.2659 20.6249 23.748 20.1412C24.2224 19.6631 24.5443 19.4466 24.8323 19.3431C25.4583 19.1142 26.1451 19.1142 26.7711 19.3431C27.0591 19.4466 27.3809 19.6631 27.8553 20.1412C27.977 20.2629 28.11 20.3928 28.2544 20.5308C29.1504 21.3948 30.3626 22.5656 30.2854 23.7478L30.2741 23.8795C30.2641 24.0087 30.2566 24.1342 30.2516 24.2559C30.1838 25.4475 30.1838 26.8892 30.1838 28.67V29.0551C30.1838 30.8358 30.1838 32.2776 30.1161 33.4692C30.0483 34.6608 29.8834 35.6571 29.5338 36.4821C28.7463 38.3252 27.2559 39.8156 25.4128 40.6031C24.5878 40.9527 23.5915 41.1176 22.3998 41.1854C21.2082 41.2532 19.7665 41.2532 17.9858 41.2532H14.5142C12.7335 41.2532 11.2918 41.2532 10.1002 41.1854C8.90853 41.1176 7.91224 40.9527 7.08724 40.6031C5.24407 39.8156 3.75371 38.3252 2.96621 36.4821C2.61659 35.6571 2.45171 34.6608 2.38394 33.4692C2.31618 32.2776 2.31618 30.8358 2.31618 29.0551V28.67C2.31618 26.8892 2.31618 25.4475 2.38394 24.2559L2.23212 23.8795Z"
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
              <img src={img.id} alt="preview" className="w-full h-full object-cover" />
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
        className="h-[48px] w-[191px] mt-6 mb-10 lg:hidden flex justify-center"
        type="button"
        isActive={isFormValid}
        onClick={isFormValid ? goNext : undefined}
      />
    </div>
  );
}
