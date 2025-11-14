export const formatPrice = (price: number | string): string => {
  const numericPrice = Number(price);

  if (isNaN(numericPrice)) {
    return '₦0.00';
  }

  return numericPrice.toLocaleString('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};
