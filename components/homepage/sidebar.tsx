import { ChevronRight } from 'lucide-react';
export default function Sidebar() {
  const categories: string[] = [
    'Appliances',
    'Phones & Tablets',
    'Electronics',
    'Fashion',
    'Computer & Accessories',
    'Home & Office',
    'Groceries & Drinks',
    'Baby, Kids & Toys',
    'Beauty & Health',
    'Other Categories',
  ];
  return (
    <>
      <div className="">
        <div className="w-[250px] h-[335px] px-4 bg-white rounded-[4px] jakarta leading-[120%] text-(--gray-900)">
          <h2 className="text-[16px] font-[600] py-2">Categories</h2>
          <ul className="">
            {categories.map((item: string, index: number) => (
              <li
                key={index}
                className="flex items-center justify-between font-[400] text-[14px] hover:bg-gray-100 p-[5px] rounded-md cursor-pointer transition-all"
              >
                <span>{item}</span>
                <ChevronRight size={18} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
