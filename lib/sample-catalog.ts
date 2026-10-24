export interface FeedStore {
  id: number | string;
  name: string;
  initials: string;
  location: string;
  description: string;
  address: string;
  rating: string;
  reviews: number;
  verified?: boolean;
  logo?: string;
}

export interface FeedProduct {
  id: number | string;
  name: string;
  storeId: number | string;
  price: number;
  stock: number;
  category: string;
  image: string;
  images?: string[];
  negotiable: boolean;
  likes: number;
  description: string;
  caption: string;
  variants: string[];
  unit: string;
  mediaUrl?: string;
}

export const APPROVED_STORES: FeedStore[] = [
  {
    id: 1,
    name: 'Everyday Living',
    initials: 'EL',
    location: 'Ikeja, Lagos',
    description:
      'Thoughtful essentials for the spaces you call home. Find practical pieces, ask us anything, and make yourself a good deal.',
    address: '18 Allen Avenue, Ikeja, Lagos',
    rating: '4.8',
    reviews: 124,
    verified: true,
  },
  {
    id: 2,
    name: 'The Good Thread',
    initials: 'GT',
    location: 'Yaba, Lagos',
    description:
      'Easy pieces for your everyday rotation. Good fits, considered details and plenty of room to make them yours.',
    address: '24 Herbert Macaulay Way, Yaba, Lagos',
    rating: '4.9',
    reviews: 86,
    verified: true,
  },
  {
    id: 3,
    name: 'Pocket Tech',
    initials: 'PT',
    location: 'Lekki, Lagos',
    description:
      'Useful tech and little upgrades for a more connected day. Clear product information and friendly service.',
    address: '12 Admiralty Way, Lekki, Lagos',
    rating: '4.7',
    reviews: 59,
    verified: true,
  },
];

export const FEED_CATEGORIES = [
  { label: 'All finds', icon: 'grid' },
  { label: 'Fashion', icon: 'shirt' },
  { label: 'Home & living', icon: 'home' },
  { label: 'Electronics', icon: 'phone' },
  { label: 'Food & groceries', icon: 'leaf' },
  { label: 'Beauty', icon: 'spark' },
  { label: 'Books & more', icon: 'book' },
] as const;

export const INITIAL_FEED_PRODUCTS: FeedProduct[] = [
  {
    id: 1,
    name: 'Breeze standing fan',
    storeId: 1,
    price: 38500,
    stock: 12,
    category: 'Home & living',
    image: '/assets/fan.jpg',
    images: ['/assets/fan.jpg', '/assets/fan.jpg'],
    negotiable: true,
    likes: 42,
    description:
      'A practical standing fan for your living room, workspace or bedroom. Choose your preferred setting and keep the air moving.',
    caption:
      'A little more breeze for your everyday. A quiet corner, a good book, and this fan? That’s our kind of afternoon.',
    variants: ['Black'],
    unit: 'item',
  },
  {
    id: 2,
    name: 'The everyday cotton tee',
    storeId: 2,
    price: 12500,
    stock: 24,
    category: 'Fashion',
    image: '/assets/t-shirt.jpg',
    negotiable: true,
    likes: 67,
    description:
      'The easy-going staple your wardrobe will thank you for. A regular-fit cotton tee with a clean neckline and a comfortable everyday feel.',
    caption:
      'Meet the tee you’ll reach for again and again. Simple, easy, and ready for whatever your day brings.',
    variants: ['S', 'M', 'L', 'XL'],
    unit: 'item',
  },
  {
    id: 3,
    name: 'Classic white low-top sneakers',
    storeId: 2,
    price: 24000,
    stock: 8,
    category: 'Fashion',
    image: '/assets/image-34.jpg',
    negotiable: true,
    likes: 93,
    description:
      'Clean lines, a versatile white finish and an easy everyday silhouette. Pair them with your favourite jeans or dress them up your own way.',
    caption:
      'Fresh steps, your way. These clean white classics go with just about everything in your rotation.',
    variants: ['39', '40', '41', '42', '43'],
    unit: 'pair',
  },
  {
    id: 4,
    name: 'Clear magnetic phone case',
    storeId: 3,
    price: 8500,
    stock: 18,
    category: 'Electronics',
    image: '/assets/image-32.jpg',
    negotiable: false,
    likes: 31,
    description:
      'A clear protective case with a magnetic ring. Check the exact phone model before ordering; the selected model is included in your order.',
    caption: 'Let your phone do the talking. A clear case for the everyday things you keep close.',
    variants: ['iPhone 14 Pro', 'iPhone 15 Pro'],
    unit: 'item',
  },
  {
    id: 5,
    name: 'Syinix electric kettle · 2.2 L',
    storeId: 1,
    price: 18500,
    stock: 7,
    category: 'Home & living',
    image: '/assets/image-33.jpg',
    negotiable: true,
    likes: 24,
    description:
      'A 2.2-litre electric kettle for your daily tea, coffee and kitchen routine. The listing photo shows the merchant-supplied model and packaging.',
    caption:
      'For your first cup, your third cup, and the conversations in between. Make a little room on your kitchen counter.',
    variants: ['Black / steel'],
    unit: 'item',
  },
  {
    id: 6,
    name: 'DuraVolt solar power kit',
    storeId: 3,
    price: 95000,
    stock: 4,
    category: 'Electronics',
    image: '/assets/duravolt.jpg',
    negotiable: true,
    likes: 56,
    description:
      'A portable solar kit for everyday backup needs. Ask the merchant to confirm the included accessories and power requirements before ordering.',
    caption:
      'A little backup for the everyday. Ask us about the kit and let’s find the right fit for your setup.',
    variants: ['Standard kit'],
    unit: 'kit',
  },
];

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}
