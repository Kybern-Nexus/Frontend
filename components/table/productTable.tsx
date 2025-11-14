import { useEffect, useState } from 'react';
import { LocalProduct } from '@/app/(seller)/add-product/details/page';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Checkbox from '@/components/form/checkBox';
import ProductMenu from '../dropDownMenu/productMenu';
import DeleteModal from '../modal/deleteModal';
import Image from 'next/image';
import Negotiable from '../icon/negotiable';

interface ProductTableProps {
  products: LocalProduct[];
  onSelectionChange: (selectedProducts: LocalProduct[]) => void;
  onDeleteProduct: (id: string) => void;
  onEditProduct: (product: LocalProduct) => void;
  onSelectAllChange: (isAllSelected: boolean) => void;
  resetSelection?: boolean;
}
export default function ProductTable({
  products,
  onSelectionChange,
  onDeleteProduct,
  onSelectAllChange,
  onEditProduct,
  resetSelection,
}: ProductTableProps) {
  const [selectedProduct, setSelectedProduct] = useState<LocalProduct | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAllChecked, setSelectAllChecked] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<LocalProduct | null>(null);
  const [localProducts, setLocalProducts] = useState<LocalProduct[]>([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('localProducts') || '[]');
    setLocalProducts(stored);
  }, []);

  // reset checkbox
  useEffect(() => {
    if (resetSelection) {
      setSelected([]);
      setSelectAllChecked(false);
    }
  }, [resetSelection]);

  useEffect(() => {
    const selectedProducts = products.filter((p) => selected.includes(p.id));
    onSelectionChange(selectedProducts);
  }, [selected, products, onSelectionChange]);

  // Product Menu
  const handleOpenModal = (product: LocalProduct) => {
    setSelectedProduct(product);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedProduct(null);
  };

  // Delete Modal
  const handleOpenDeleteModal = (product: LocalProduct) => {
    setProductToDelete(product);
    setDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    setDeleteModalOpen(false);
    setProductToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!productToDelete) return;
    const updated = localProducts.filter((p) => p.id !== productToDelete.id);
    localStorage.setItem('localProducts', JSON.stringify(updated));
    setLocalProducts(updated);
    onDeleteProduct(productToDelete.id);
    handleCloseDeleteModal();
  };
  const handleSelectAll = (): void => {
    if (selectAllChecked) {
      setSelected([]);
      setSelectAllChecked(false);
      onSelectAllChange(false);
    } else {
      setSelected(products.map((p) => p.id));
      setSelectAllChecked(true);
      onSelectAllChange(true);
    }
  };

  // Handle single row select toggle
  const handleSelectOne = (id: string): void => {
    setSelected((prevSelected) => {
      const newSelected = prevSelected.includes(id)
        ? prevSelected.filter((itemId) => itemId !== id)
        : [...prevSelected, id];
      if (newSelected.length !== products.length) {
        setSelectAllChecked(false);
        onSelectAllChange(false);
      }
      if (newSelected.length === products.length) {
        setSelectAllChecked(true);
        onSelectAllChange(true);
      }
      return newSelected;
    });
  };

  useEffect(() => {
    const selectedProducts = products.filter((p) => selected.includes(p.id));
    onSelectionChange(selectedProducts);
  }, [selected, products]);

  return (
    <>
      <div className="">
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            boxShadow: 'none',
            marginTop: '30px',
          }}
        >
          <Table
            sx={{
              minWidth: 650,
              borderCollapse: 'collapse',
              '& .MuiTableCell-root': {
                border: 'none',
              },
            }}
            size="small"
          >
            <TableHead>
              <TableRow>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: '12px',
                  }}
                ></TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: '12px',
                  }}
                ></TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: '12px',
                  }}
                ></TableCell>
                <TableCell
                  align="center"
                  sx={{ textAlign: 'center', fontSize: '12px' }}
                ></TableCell>
              </TableRow>
            </TableHead>

            <TableHead>
              <TableRow
                sx={{
                  backgroundColor: '#ededed',
                  borderRadius: '8px',
                }}
              >
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: '16px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Checkbox
                    checked={selectAllChecked}
                    onChange={handleSelectAll}
                    checkedClassName="text-(--gray-400)"
                    uncheckedClassName="text-(--gray-400)"
                  />
                </TableCell>
                <TableCell
                  sx={{
                    fontSize: { xs: '14px', md: '16px' },
                    whiteSpace: 'nowrap',
                  }}
                >
                  Product name
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: '400',
                    fontFamily: `'Plus Jakarta Sans', sans-serif`,
                  }}
                >
                  Category
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: '400',
                    fontFamily: `'Plus Jakarta Sans', sans-serif`,
                  }}
                >
                  Quantity
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: '400',
                    fontFamily: `'Plus Jakarta Sans', sans-serif`,
                  }}
                >
                  Amount
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    textAlign: 'center',
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: '400',
                    whiteSpace: 'nowrap',
                    fontFamily: `'Plus Jakarta Sans', sans-serif`,
                  }}
                >
                  SKU (optional)
                </TableCell>
                <TableCell
                  sx={{
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: '400',
                    fontFamily: `'Plus Jakarta Sans', sans-serif`,
                  }}
                >
                  Action
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No products available.
                  </TableCell>
                </TableRow>
              )}
              {products.map((product) => (
                <TableRow
                  key={product.id}
                  sx={{
                    borderBottom: '1px solid #D1D1D1',
                    backgroundColor: 'white',
                    transition: 'background-color 0.2s ease-in-out',
                    '&:hover': {
                      backgroundColor: '#F9F9F9',
                    },
                  }}
                >
                  <TableCell
                    align="center"
                    sx={{
                      textAlign: 'center',
                      fontSize: '16px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Checkbox
                      checked={selected.includes(product.id)}
                      onChange={() => handleSelectOne(product.id)}
                      checkedClassName="text-(--gray-400)"
                      uncheckedClassName="text-(--gray-400)"
                    />
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      textAlign: 'center',
                    }}
                  >
                    <div className="grid grid-cols-2 items-center gap-[20px]">
                      <div>
                        <Image
                          src={product.image_url}
                          alt="image_url"
                          width={80}
                          height={80}
                          className="lg:w-[80px] lg:h-[80px] h-[40px] w-[40px] object-cover border-[1px] border-(--gray-300) rounded-[6px] bg-[#ededed]"
                        />
                      </div>
                      <div className="text-left">
                        <h2 className="jakarta font-[600] md:text-[16px] text-[12px] leading-[120%] py-2">
                          {product.name}
                        </h2>
                        <h6 className="">{product.description}</h6>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                    }}
                  >
                    <div className="jakarta font-[500] md:text-[16px] text-[12px]">
                      {product.category}
                    </div>
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                    }}
                  >
                    <div className="jakarta font-[500] md:text-[16px] text-[12px]">
                      {product.stock}
                    </div>
                  </TableCell>
                  <TableCell
                    sx={{
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <div className="jakarta font-[500] md:text-[16px] text-[12px] flex flex-col items-center">
                      <h2 className=""> &#8358;{product.price}</h2>
                      {product.negotiable && (
                        <p>
                          <Negotiable bgColor="#FBF0E6" textColor="#C56205" width={91} height={23} />
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                    }}
                  >
                    <div className="jakarta font-[500] md:text-[16px] text-[12px] ">
                      {product.sku}
                    </div>
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                    }}
                  >
                    <div className="" onClick={() => handleOpenModal(product)}>
                      <div className="md:w-[26px] md:h-[6px] w-[15px] h-[4px]">
                        <svg viewBox="0 0 26 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect width="6" height="6" rx="3" fill="#696969" />
                          <rect x="10" width="6" height="6" rx="3" fill="#696969" />
                          <rect x="20" width="6" height="6" rx="3" fill="#696969" />
                        </svg>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {showModal && selectedProduct?.id === product.id && (
                      <ProductMenu
                        open={showModal}
                        product={selectedProduct}
                        productId={product.id}
                        onClose={handleCloseModal}
                        onEdit={onEditProduct}
                        onDelete={() => handleOpenDeleteModal(product)}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
      {deleteModalOpen && productToDelete && (
        <DeleteModal
          open={deleteModalOpen}
          onClose={handleCloseDeleteModal}
          onConfirm={handleConfirmDelete}
          product={productToDelete}
        />
      )}
    </>
  );
}
