'use client';

import { LocalProduct } from '@/types/legacyProduct';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';

interface DeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  product?: LocalProduct | null;
}

export default function DeleteModal({ open, onClose, onConfirm, product }: DeleteModalProps) {
  return (
    <ConfirmationDialog
      open={open}
      title="Delete Product"
      description={
        <>
          Are you sure you want to delete <strong>{product?.name || 'these products'}</strong>?
        </>
      }
      confirmLabel="Delete"
      destructive
      onCancel={onClose}
      onConfirm={onConfirm}
    />
  );
}
