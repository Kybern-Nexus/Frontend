import { useEffect, useRef } from 'react';
import { LocalProduct } from '@/app/(seller)/add-product/details/page';
import DeleteModal from './deleteModal';

interface ProductActionModalProps {
  open: boolean;
  onClose: () => void;
  product: LocalProduct;
  onDelete: (id: string) => void;
  onEdit: (product: LocalProduct) => void;
}

export default function ProductModal({
  open,
  onClose,
  product,
  onDelete,
  onEdit,
}: ProductActionModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  // click outside modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  

  if (!open) return null;

  return (
    <>
      <div
        ref={modalRef}
        className="absolute md:right-[7rem] xl:right-[12rem] mt-6 w-[109px] h-[58px] bg-white border border-(--gray-200) rounded-[6px] shadow-lg"
      >
        <ul className="flex flex-col text-[14px] font-[400] leading-[140%] jakarta px-2">
          {/* Edit */}
          <div
            className="flex items-center gap-[10px] text-(--gray-800) pt-[5px] cursor-pointer"
            onClick={() => {
              onEdit(product);
              onClose();
            }}
          >
            <span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9.94501 2.69992L3.78751 9.21742C3.55501 9.46492 3.33001 9.95242 3.28501 10.2899L3.00751 12.7199C2.91001 13.5974 3.54001 14.1974 4.41001 14.0474L6.82501 13.6349C7.16251 13.5749 7.63501 13.3274 7.86751 13.0724L14.025 6.55492C15.09 5.42992 15.57 4.14742 13.9125 2.57992C12.2625 1.02742 11.01 1.57492 9.94501 2.69992Z"
                  stroke="#3A3A3A"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.91748 3.7876C9.23998 5.8576 10.92 7.4401 13.005 7.6501"
                  stroke="#3A3A3A"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M2.25 16.5H15.75"
                  stroke="#3A3A3A"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <li>Edit</li>
          </div>

          {/* Remove */}
          <div
            className="flex items-center py-[5px] gap-[10px] text-[#CF0A32] cursor-pointer"
            onClick={() => {
              onDelete(product.id);
              onClose();
              
            }}
          >
            <span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.75 4.48486C13.2525 4.23736 10.74 4.10986 8.235 4.10986C6.75 4.10986 5.265 4.18486 3.78 4.33486L2.25 4.48486"
                  stroke="#CF0A32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M6.375 3.7275L6.54 2.745C6.66 2.0325 6.75 1.5 8.0175 1.5H9.9825C11.25 1.5 11.3475 2.0625 11.46 2.7525L11.625 3.7275"
                  stroke="#CF0A32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.1373 6.85498L13.6498 14.4075C13.5673 15.585 13.4998 16.5 11.4073 16.5H6.5923C4.4998 16.5 4.4323 15.585 4.3498 14.4075L3.8623 6.85498"
                  stroke="#CF0A32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7.74756 12.375H10.2451"
                  stroke="#CF0A32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7.125 9.375H10.875"
                  stroke="#CF0A32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <li>Remove</li>
          </div>
        </ul>
      </div>
    </>
  );
}
