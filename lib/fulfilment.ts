export type Pickup = {
  business_hours?: import('@/lib/store-hours').BusinessHours;
  hours_timezone?: string;
  pickup_hours_policy?: string;
  enabled: boolean;
  physical_location_confirmed: boolean;
  address: string;
  fee_minor: number | null;
  ready_within_days: number | null;
  instructions: string;
};
export type Delivery = {
  delivery_estimate?: string;
  delivery_fee_locked_on_payment?: boolean;
  enabled: boolean;
  coverage: 'states' | 'nationwide';
  states: string[];
  fee_minor: number | null;
  dispatch_within_days: number | null;
  estimated_min_days: number | null;
  estimated_max_days: number | null;
  instructions: string;
};
export type FulfilmentData = {
  store_name: string;
  business_hours?: import('@/lib/store-hours').BusinessHours;
  hours_timezone?: string;
  revision: number;
  states: string[];
  accepting_orders?: boolean;
  terms: { pickup: Pickup; delivery: Delivery };
};
export type DeliveryAddress = {
  recipient: string;
  phone: string;
  line: string;
  landmark?: string;
  city: string;
  state: string;
  country: 'NG';
};
export type FulfilmentChoice = {
  method: 'pickup' | 'delivery';
  expected_settings_revision: number;
  expected_fee_minor: number | null;
  address?: DeliveryAddress;
  shipping_quote_id?: string;
  shipping_option_id?: string;
};
export const money = (amount: number) =>
  `₦${(BigInt(amount) / BigInt(100)).toLocaleString('en-NG')}.${(BigInt(amount) % BigInt(100)).toString().padStart(2, '0')}`;
export const feeInput = (value: number | null) =>
  value === null
    ? ''
    : `${BigInt(value) / BigInt(100)}.${(BigInt(value) % BigInt(100)).toString().padStart(2, '0')}`;
export function parseFee(value: string) {
  if (!value.trim()) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error('Enter an amount with at most two decimal places.');
  const [whole, fraction = ''] = value.split('.');
  const result = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('This amount is too large.');
  return Number(result);
}
