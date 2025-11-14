import React from 'react';
import { LocalProduct } from '@/app/(seller)/add-product/details/page';
import Btn from '../button/btn';

interface DeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  product?: LocalProduct | null;
}

export default function DeleteModal({ open, onClose, onConfirm, product }: DeleteModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 flex justify-center items-center bg-black/40 backdrop-blur-[1px] jakarta bg-opacity-40 z-50">
      <div className="bg-white p-6 w-[450px] rounded-xl w-[400px] shadow-lg">
        <h2 className="text-[20px] font-[600] text-(gray-900) mb-2 text-center">Delete Product</h2>
        <p className="text-[15px] text-(--gray-600) text-center mb-6">
          Are you sure you want to delete{' '}
          {product ? (
            <span className="font-[500] text-(--primary-600)">{product.name}</span>
          ) : (
            'these products'
          )}
          ?
        </p>
        <div className="flex justify-center gap-4">
          <Btn
            text="Cancel"
            onClick={onClose}
            hideIcon={true}
            className="border-[1px] border-(--primary-600) hover:text-(--primary-500) py-2 text-(--primary-600) px-6"
          />
          <Btn
            text="Delete"
            onClick={onConfirm}
            hideIcon={true}
            className="bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] py-2 to-100% text-white px-6"
          />
        </div>
      </div>
    </div>
  );
}
