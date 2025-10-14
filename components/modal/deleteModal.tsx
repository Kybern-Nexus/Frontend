
interface DeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (productId: string) => void; // ✅ Pass the product ID to delete
  productId: string;
  productName: string;
}

export default function DeleteModal({
  open,
  onClose,
  onConfirm,
  productId,
  productName,
}: DeleteModalProps) {
  if (!open) return null;

  const handleDelete = () => {
    onConfirm(productId); // ✅ Call parent delete function with the product ID
    onClose(); // ✅ Close modal afterward
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-[350px] text-center shadow-lg">
        <h2 className="text-lg font-semibold text-gray-800">Delete Product</h2>
        <p className="text-gray-500 mt-2">
          Are you sure you want to delete <strong className="text-gray-700">{productName}</strong>?
        </p>

        <div className="flex justify-center gap-4 mt-6">
          <button onClick={onClose} className="bg-gray-200 px-4 py-2 rounded-md hover:bg-gray-300">
            Cancel
          </button>
          <button
            onClick={handleDelete}
            className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
