'use client';
import { useQuery } from '@tanstack/react-query';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import SellerNavbar from '@/components/seller/sellerNavbar';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Image from 'next/image';
import AddProductBtn from '@/components/addProduct/addProductBtn';
import Btn from '@/components/button/btn';
import Link from 'next/link';
import Checkbox from '@/components/form/checkBox';
import ProtectedRoute from '@/components/protectedRoute';
import { useState } from 'react';
import ProductModal from '@/components/productModal';

interface Product {
  id: string;
  name: string;
  image_url: string;
  price: number;
  description: string;
  category: string;
  stock: string;
  sku: string;
}
export default function Details() {
  const [showModal, setShowModal] = useState(false);
  const { data, isLoading, isError } = useQuery<Product[]>({
    queryKey: ['/api/v1/product/all'],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/product/all`);
      if (!res.ok) throw new Error('Failed to fetch products');
      return res.json();
    },
  });
  const handleEdit = () => {
    console.log('Edit clicked');
  };

  const handleRemove = () => {
    console.log('Remove clicked');
  };
  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="background">
          <div className="lg:px-[2rem] xl:px-[7rem] py-[7rem]">
            <div className="md:p-10 px-4 bg-white rounded-[24px] h-[431px]">
              <div>
                {/* product header */}
                <div className="flex items-center justify-between">
                  <AddProductHeader showSkip={false} />
                  <div className="flex items-center justify-end gap-[21px] pt-6">
                    <Link href="/add-product">
                      <AddProductBtn className="h-[56px] md:w-[240px] w-full" type="button" />
                    </Link>

                    <Btn
                      text="Continue to my store"
                      type="button"
                      className="border-[1px] bg-transparent border-(--primary-600) md:w-[209px] h-[56px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                    />
                  </div>
                </div>

                {/* upload button */}
                <div className="flex items-center gap-[24px] mt-8">
                  <button className="jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%] w-[193px] h-[46px] rounded-[8px] text-white bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M20 14V18C20 18.5304 19.7893 19.0391 19.4142 19.4142C19.0391 19.7893 18.5304 20 18 20H4C3.46957 20 2.96086 19.7893 2.58579 19.4142C2.21071 19.0391 2 18.5304 2 18V14M16 7L11 2M11 2L6 7M11 2V14"
                        stroke="white"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <h5>Upload Product</h5>
                  </button>
                  <Btn
                    text="Discard"
                    type="button"
                    className="border-[1px] bg-transparent border-(--primary-600) w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                  />
                </div>
                <div className="">
                  <TableContainer
                    component={Paper}
                    elevation={0}
                    sx={{
                      boxShadow: 'none',
                      marginTop: '30px',
                      borderBottom: '0.8px solid #D1D1D1',
                    }}
                  >
                    <Table
                      sx={{
                        minWidth: 650,
                        borderCollapse: 'collapse',
                        '& .MuiTableCell-root': {
                          border: 'none',
                        },
                        '& .MuiTableRow-root': {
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
                            backgroundColor: '#f7f7f7',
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
                              checkedClassName="text-(--gray-400)"
                              uncheckedClassName="text-(--gray-400)"
                            />
                          </TableCell>
                          <TableCell
                            align="center"
                            sx={{
                              textAlign: 'center',
                              fontSize: '16px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Product name
                          </TableCell>
                          <TableCell
                            align="center"
                            sx={{
                              textAlign: 'center',
                              fontSize: '16px',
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
                              fontSize: '16px',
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
                              fontSize: '16px',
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
                              fontSize: '16px',
                              fontWeight: '400',
                              whiteSpace: 'nowrap',
                              fontFamily: `'Plus Jakarta Sans', sans-serif`,
                            }}
                          >
                            SKU (optional)
                          </TableCell>
                          <TableCell
                            align="center"
                            sx={{
                              textAlign: 'center',
                              fontSize: '16px',
                              fontWeight: '400',

                              fontFamily: `'Plus Jakarta Sans', sans-serif`,
                            }}
                          >
                            Action
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {isLoading && (
                          <TableRow>
                            <TableCell colSpan={8} sx={{ fontSize: '12px' }}>
                              Loading...
                            </TableCell>
                          </TableRow>
                        )}
                        {isError && (
                          <TableRow>
                            <TableCell
                              colSpan={8}
                              align="center"
                              sx={{ fontSize: '12px', color: 'red' }}
                            >
                              Failed to load products.
                            </TableCell>
                          </TableRow>
                        )}
                        {!isLoading && !isError && data?.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={8} align="center" sx={{ fontSize: '12px' }}>
                              No products found.
                            </TableCell>
                          </TableRow>
                        )}
                        {data?.map((product) => (
                          <TableRow
                            key={product.id}
                            sx={{
                              paddingBottom: '30px',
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
                                checkedClassName="text-(--gray-400)"
                                uncheckedClassName="text-(--gray-400)"
                              />
                            </TableCell>
                            <TableCell
                              align="center"
                              sx={{
                                textAlign: 'center',
                                width: '100%',
                              }}
                            >
                              <div className="flex items-center">
                                <div className="w-full ">
                                  <Image
                                    src={product.image_url}
                                    alt=""
                                    className="w-[80px] h-[80px] object-cover border-[1px] border-(--gray-300) rounded-[6px] bg-[#ededed]"
                                  />
                                </div>
                                <div className="text-left">
                                  <h2 className="jakarta font-[600] text-[16px] leading-[120%] py-2">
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
                              <div className="jakarta font-[500] text-[16px]">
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
                              <div className="jakarta font-[500] text-[16px]">{product.stock}</div>
                            </TableCell>
                            <TableCell
                              align="center"
                              sx={{
                                whiteSpace: 'nowrap',
                                textAlign: 'center',
                              }}
                            >
                              <div className="jakarta font-[500] text-[16px]">
                                <h2>{product.price}</h2>
                                <p>
                                  <svg
                                    width="91"
                                    height="23"
                                    viewBox="0 0 91 23"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                  >
                                    <rect width="91" height="23" rx="11.5" fill="#FBF0E6" />
                                    <path
                                      d="M22.456 7.27273V16H21.6804L16.5241 8.69176H16.456V16H15.6591V7.27273H16.4304L21.6037 14.5895H21.6719V7.27273H22.456ZM27.2649 16.1364C26.6541 16.1364 26.1257 15.9943 25.6797 15.7102C25.2337 15.4233 24.8885 15.027 24.6442 14.5213C24.4027 14.0128 24.282 13.4276 24.282 12.7656C24.282 12.1065 24.4027 11.5213 24.6442 11.0099C24.8885 10.4957 25.2251 10.0937 25.6541 9.80398C26.0859 9.51136 26.5845 9.36506 27.1499 9.36506C27.505 9.36506 27.8473 9.4304 28.1768 9.56108C28.5064 9.68892 28.8018 9.88636 29.0632 10.1534C29.3274 10.4176 29.5362 10.7514 29.6896 11.1548C29.843 11.5554 29.9197 12.0298 29.9197 12.5781V12.9531H24.8061V12.2841H29.1442C29.1442 11.8636 29.0589 11.4858 28.8885 11.1506C28.7209 10.8125 28.4865 10.5455 28.1854 10.3494C27.8871 10.1534 27.5419 10.0554 27.1499 10.0554C26.7351 10.0554 26.37 10.1662 26.0547 10.3878C25.7393 10.6094 25.4922 10.902 25.3132 11.2656C25.1371 11.6293 25.0476 12.027 25.0447 12.4588V12.8594C25.0447 13.3793 25.1342 13.8338 25.3132 14.223C25.495 14.6094 25.7521 14.9091 26.0845 15.1222C26.4169 15.3352 26.8104 15.4418 27.2649 15.4418C27.5746 15.4418 27.8459 15.3935 28.0788 15.2969C28.3146 15.2003 28.5121 15.071 28.6712 14.9091C28.8331 14.7443 28.9553 14.5639 29.0376 14.3679L29.7578 14.6023C29.6584 14.8778 29.495 15.1321 29.2678 15.3651C29.0433 15.598 28.7621 15.7855 28.424 15.9276C28.0888 16.0668 27.7024 16.1364 27.2649 16.1364ZM34.0884 18.5909C33.6424 18.5909 33.2518 18.5327 32.9165 18.4162C32.5813 18.3026 32.2987 18.1463 32.0685 17.9474C31.8384 17.7486 31.6594 17.5256 31.5316 17.2784L32.1538 16.8693C32.2475 17.0341 32.3725 17.196 32.5288 17.3551C32.6879 17.5142 32.8938 17.6463 33.1467 17.7514C33.4023 17.8565 33.7163 17.9091 34.0884 17.9091C34.668 17.9091 35.1353 17.7642 35.4904 17.4744C35.8484 17.1847 36.0273 16.7344 36.0273 16.1236V14.6491H35.9592C35.8711 14.848 35.7447 15.0469 35.5799 15.2457C35.4151 15.4418 35.1992 15.6051 34.9322 15.7358C34.668 15.8665 34.3398 15.9318 33.9478 15.9318C33.4251 15.9318 32.9606 15.8026 32.5543 15.544C32.1509 15.2855 31.8327 14.9162 31.5998 14.4361C31.3697 13.9531 31.2546 13.3778 31.2546 12.7102C31.2546 12.0483 31.3668 11.4659 31.5913 10.9631C31.8185 10.4602 32.1353 10.0682 32.5415 9.78693C32.9478 9.50568 33.4208 9.36506 33.9606 9.36506C34.3612 9.36506 34.6935 9.43608 34.9577 9.57812C35.2219 9.71733 35.4336 9.89062 35.5927 10.098C35.7546 10.3054 35.881 10.5071 35.9719 10.7031H36.0487V9.45455H36.7901V16.1705C36.7901 16.7244 36.6722 17.1804 36.4364 17.5384C36.2006 17.8963 35.8796 18.1605 35.4734 18.331C35.0671 18.5043 34.6055 18.5909 34.0884 18.5909ZM34.0373 15.2372C34.4577 15.2372 34.8171 15.1364 35.1154 14.9347C35.4137 14.7301 35.6424 14.4375 35.8015 14.0568C35.9606 13.6761 36.0401 13.223 36.0401 12.6974C36.0401 12.1861 35.962 11.733 35.8058 11.3381C35.6495 10.9403 35.4222 10.6278 35.1239 10.4006C34.8285 10.1705 34.4663 10.0554 34.0373 10.0554C33.5998 10.0554 33.2305 10.1733 32.9293 10.4091C32.6282 10.6449 32.4009 10.9631 32.2475 11.3636C32.0941 11.7614 32.0174 12.206 32.0174 12.6974C32.0174 13.1974 32.0955 13.6392 32.2518 14.0227C32.408 14.4034 32.6367 14.7017 32.9379 14.9176C33.239 15.1307 33.6055 15.2372 34.0373 15.2372ZM41.3423 16.1364C40.777 16.1364 40.277 15.9929 39.8423 15.706C39.4105 15.419 39.0724 15.0227 38.8281 14.517C38.5838 14.0085 38.4616 13.4219 38.4616 12.7571C38.4616 12.0866 38.5838 11.4972 38.8281 10.9886C39.0724 10.4773 39.4105 10.0795 39.8423 9.79545C40.277 9.50852 40.777 9.36506 41.3423 9.36506C41.9077 9.36506 42.4062 9.50852 42.8381 9.79545C43.2699 10.0824 43.608 10.4801 43.8523 10.9886C44.0994 11.4972 44.223 12.0866 44.223 12.7571C44.223 13.4219 44.1009 14.0085 43.8565 14.517C43.6122 15.0227 43.2727 15.419 42.8381 15.706C42.4062 15.9929 41.9077 16.1364 41.3423 16.1364ZM41.3423 15.4418C41.7969 15.4418 42.1818 15.3196 42.4972 15.0753C42.8125 14.831 43.0511 14.5057 43.2131 14.0994C43.3778 13.6932 43.4602 13.2457 43.4602 12.7571C43.4602 12.2685 43.3778 11.8196 43.2131 11.4105C43.0511 11.0014 42.8125 10.6733 42.4972 10.4261C42.1818 10.179 41.7969 10.0554 41.3423 10.0554C40.8906 10.0554 40.5057 10.179 40.1875 10.4261C39.8722 10.6733 39.6321 11.0014 39.4673 11.4105C39.3054 11.8196 39.2244 12.2685 39.2244 12.7571C39.2244 13.2457 39.3054 13.6932 39.4673 14.0994C39.6321 14.5057 39.8722 14.831 40.1875 15.0753C40.5028 15.3196 40.8878 15.4418 41.3423 15.4418ZM48.4663 9.45455V10.1151H45.3427V9.45455H48.4663ZM46.3185 7.88636H47.0813V14.2912C47.0813 14.5639 47.1282 14.7784 47.2219 14.9347C47.3157 15.0881 47.4379 15.1974 47.5884 15.2628C47.739 15.3253 47.8995 15.3565 48.07 15.3565C48.1694 15.3565 48.2546 15.3509 48.3256 15.3395C48.3967 15.3253 48.4592 15.3111 48.5131 15.2969L48.6751 15.983C48.6012 16.0114 48.5103 16.0369 48.4023 16.0597C48.2944 16.0852 48.1609 16.098 48.0018 16.098C47.7234 16.098 47.4549 16.0369 47.1964 15.9148C46.9407 15.7926 46.7305 15.6108 46.5657 15.3693C46.4009 15.1278 46.3185 14.8281 46.3185 14.4702V7.88636ZM50.1974 16V9.45455H50.9602V16H50.1974ZM50.5852 8.32955C50.429 8.32955 50.2955 8.27699 50.1847 8.17188C50.0739 8.06392 50.0185 7.93466 50.0185 7.78409C50.0185 7.63352 50.0739 7.50568 50.1847 7.40057C50.2955 7.29261 50.429 7.23864 50.5852 7.23864C50.7415 7.23864 50.875 7.29261 50.9858 7.40057C51.0966 7.50568 51.152 7.63352 51.152 7.78409C51.152 7.93466 51.0966 8.06392 50.9858 8.17188C50.875 8.27699 50.7415 8.32955 50.5852 8.32955ZM54.7944 16.1491C54.3995 16.1491 54.0387 16.0724 53.712 15.919C53.3853 15.7628 53.1254 15.5384 52.9322 15.2457C52.739 14.9503 52.6424 14.5923 52.6424 14.1719C52.6424 13.848 52.7035 13.5753 52.8256 13.3537C52.9478 13.1321 53.1211 12.9503 53.3455 12.8082C53.57 12.6662 53.8356 12.554 54.1424 12.4716C54.4492 12.3892 54.7873 12.3253 55.1566 12.2798C55.5231 12.2344 55.8327 12.1946 56.0856 12.1605C56.3413 12.1264 56.5359 12.0724 56.6694 11.9986C56.8029 11.9247 56.8697 11.8054 56.8697 11.6406V11.4872C56.8697 11.0412 56.7362 10.6903 56.4691 10.4347C56.2049 10.1761 55.8242 10.0469 55.3271 10.0469C54.8555 10.0469 54.4705 10.1506 54.1722 10.358C53.8768 10.5653 53.6694 10.8097 53.5501 11.0909L52.8299 10.831C52.9776 10.473 53.1822 10.1875 53.4435 9.97443C53.7049 9.75852 53.9975 9.60369 54.3214 9.50994C54.6452 9.41335 54.9734 9.36506 55.3058 9.36506C55.5558 9.36506 55.8157 9.39773 56.0856 9.46307C56.3583 9.52841 56.6112 9.64205 56.8441 9.80398C57.0771 9.96307 57.266 10.1861 57.4109 10.473C57.5558 10.7571 57.6282 11.1179 57.6282 11.5554V16H56.8697V14.9645H56.8228C56.7319 15.1577 56.5969 15.3452 56.418 15.527C56.239 15.7088 56.0146 15.858 55.7447 15.9744C55.4748 16.0909 55.158 16.1491 54.7944 16.1491ZM54.8967 15.4545C55.3001 15.4545 55.6495 15.3651 55.945 15.1861C56.2404 15.0071 56.4677 14.7699 56.6268 14.4744C56.7887 14.1761 56.8697 13.848 56.8697 13.4901V12.544C56.8129 12.598 56.7177 12.6463 56.5842 12.6889C56.4535 12.7315 56.3015 12.7699 56.1282 12.804C55.9577 12.8352 55.7873 12.8622 55.6168 12.8849C55.4464 12.9077 55.293 12.9276 55.1566 12.9446C54.7873 12.9901 54.4719 13.0611 54.2106 13.1577C53.9492 13.2543 53.7489 13.3878 53.6097 13.5582C53.4705 13.7259 53.4009 13.9418 53.4009 14.206C53.4009 14.6037 53.543 14.9119 53.8271 15.1307C54.1112 15.3466 54.4677 15.4545 54.8967 15.4545ZM59.8036 16V7.27273H60.5664V10.7031H60.6346C60.7198 10.5071 60.842 10.3054 61.0011 10.098C61.163 9.89062 61.3746 9.71733 61.636 9.57812C61.9002 9.43608 62.2326 9.36506 62.6332 9.36506C63.1701 9.36506 63.6417 9.5071 64.0479 9.79119C64.4542 10.0724 64.771 10.4673 64.9982 10.9759C65.2255 11.4815 65.3391 12.071 65.3391 12.7443C65.3391 13.4205 65.2255 14.0128 64.9982 14.5213C64.7738 15.0298 64.4585 15.4261 64.0522 15.7102C63.6488 15.9943 63.18 16.1364 62.646 16.1364C62.2482 16.1364 61.9158 16.0653 61.6488 15.9233C61.3846 15.7812 61.1715 15.6065 61.0096 15.3991C60.8477 15.1889 60.7227 14.9844 60.6346 14.7855H60.5408V16H59.8036ZM60.5536 12.7315C60.5536 13.2599 60.6317 13.7287 60.788 14.1378C60.9471 14.544 61.1744 14.8636 61.4698 15.0966C61.7681 15.3267 62.1289 15.4418 62.5522 15.4418C62.9869 15.4418 63.3548 15.3224 63.6559 15.0838C63.957 14.8423 64.1857 14.517 64.342 14.108C64.4982 13.6989 64.5763 13.2401 64.5763 12.7315C64.5763 12.2287 64.4982 11.7756 64.342 11.3722C64.1886 10.9687 63.9613 10.6491 63.6602 10.4134C63.359 10.1747 62.9897 10.0554 62.5522 10.0554C62.1261 10.0554 61.7638 10.1705 61.4656 10.4006C61.1701 10.6278 60.9442 10.9432 60.788 11.3466C60.6317 11.7472 60.5536 12.2088 60.5536 12.7315ZM67.7638 7.27273V16H67.0053V7.27273H67.7638ZM72.4173 16.1364C71.8065 16.1364 71.2781 15.9943 70.832 15.7102C70.386 15.4233 70.0408 15.027 69.7965 14.5213C69.555 14.0128 69.4343 13.4276 69.4343 12.7656C69.4343 12.1065 69.555 11.5213 69.7965 11.0099C70.0408 10.4957 70.3775 10.0937 70.8065 9.80398C71.2383 9.51136 71.7369 9.36506 72.3022 9.36506C72.6573 9.36506 72.9996 9.4304 73.3292 9.56108C73.6587 9.68892 73.9542 9.88636 74.2156 10.1534C74.4798 10.4176 74.6886 10.7514 74.842 11.1548C74.9954 11.5554 75.0721 12.0298 75.0721 12.5781V12.9531H69.9585V12.2841H74.2965C74.2965 11.8636 74.2113 11.4858 74.0408 11.1506C73.8732 10.8125 73.6388 10.5455 73.3377 10.3494C73.0394 10.1534 72.6942 10.0554 72.3022 10.0554C71.8874 10.0554 71.5224 10.1662 71.207 10.3878C70.8917 10.6094 70.6445 10.902 70.4656 11.2656C70.2894 11.6293 70.1999 12.027 70.1971 12.4588V12.8594C70.1971 13.3793 70.2866 13.8338 70.4656 14.223C70.6474 14.6094 70.9045 14.9091 71.2369 15.1222C71.5692 15.3352 71.9627 15.4418 72.4173 15.4418C72.7269 15.4418 72.9982 15.3935 73.2312 15.2969C73.467 15.2003 73.6644 15.071 73.8235 14.9091C73.9854 14.7443 74.1076 14.5639 74.19 14.3679L74.9102 14.6023C74.8107 14.8778 74.6474 15.1321 74.4201 15.3651C74.1957 15.598 73.9144 15.7855 73.5763 15.9276C73.2411 16.0668 72.8548 16.1364 72.4173 16.1364Z"
                                      fill="#C56205"
                                    />
                                  </svg>
                                </p>
                              </div>
                            </TableCell>
                            <TableCell
                              align="center"
                              sx={{
                                whiteSpace: 'nowrap',
                                textAlign: 'center',
                              }}
                            >
                              <div className="jakarta font-[500] text-[16px]">{product.sku}</div>
                            </TableCell>
                            <TableCell align="center">
                              <div className="" onClick={() => setShowModal((prev) => !prev)}>
                                <svg
                                  width="26"
                                  height="6"
                                  viewBox="0 0 26 6"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <rect width="6" height="6" rx="3" fill="#696969" />
                                  <rect x="10" width="6" height="6" rx="3" fill="#696969" />
                                  <rect x="20" width="6" height="6" rx="3" fill="#696969" />
                                </svg>
                              </div>
                            </TableCell>
                            {showModal && (
                              <ProductModal
                                onEdit={handleEdit}
                                onRemove={handleRemove}
                                onClose={() => setShowModal(false)}
                              />
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}
