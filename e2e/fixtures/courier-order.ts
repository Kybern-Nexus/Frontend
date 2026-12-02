import type { MerchantOrderRecord } from '../../components/commerce/merchant-orders';
export const courierOrder: MerchantOrderRecord = {
  id: 'internal-order',
  reference: 'MP-2026-DELIVERY',
  store_name: 'Market Store',
  buyer_name: 'Buyer',
  known_total_minor: 120000,
  items: [
    {
      product_name: 'Rice',
      variant_name: 'Bag',
      quantity: '1',
      unit_name: 'bag',
      total_minor: 100000,
    },
  ],
  fulfilment: { method: 'delivery', terms: {} },
  tracking: {
    state: 'packed',
    method: 'delivery',
    revision: 1,
    scope_version: 'internal-scope',
    lifecycle_revision: 0,
    action_due_at: '2099-01-01T00:00:00Z',
    effective_due_at: '2099-01-01T00:00:00Z',
    deadline_missed: false,
    payment_blocked: false,
    handover_verified: false,
    handover_at: null,
    ready_notice_pending: false,
    pickup_ready_at: null,
    pickup_ready_notified: false,
    collection_deadline: null,
    collection_reminder_due: false,
    confirmation_due_at: null,
    release_clock_started: false,
    cancellation_requested: false,
    refund_execution_pending: false,
    extension: null,
    actions: ['dispatch'],
    buyer_actions: [],
    timeline: [],
    courier_booking: {
      state: 'not_booked',
      required_parcels: 2,
      booked_parcels: 0,
      can_book: true,
      can_record_collection: false,
      parcels: [],
    },
  },
};
export const bookedOrder: MerchantOrderRecord = {
  ...courierOrder,
  tracking: {
    ...courierOrder.tracking,
    courier_booking: {
      state: 'booked',
      required_parcels: 2,
      booked_parcels: 2,
      can_book: false,
      can_record_collection: true,
      parcels: [
        {
          number: 1,
          courier_name: 'Example Courier',
          courier_status: 'Courier confirmed',
          tracking_reference: 'TRACK-A',
          waybill_path: '/api/v1/commerce/shipping/bookings/internal-parcel/waybill',
          contents: [{ name: 'Rice', quantity: 1, weight_kg: '0.5' }],
          state: 'verified',
        },
        {
          number: 2,
          courier_name: 'Example Courier',
          courier_status: 'Courier confirmed',
          tracking_reference: 'TRACK-B',
          state: 'verified',
        },
      ],
    },
  },
};

export const cancelledOrder: MerchantOrderRecord = {
  ...bookedOrder,
  tracking: {
    ...bookedOrder.tracking,
    actions: [],
    cancellation_requested: true,
    refund_execution_pending: true,
    courier_booking: {
      ...bookedOrder.tracking.courier_booking!,
      state: 'cancelled',
      can_book: false,
      can_record_collection: false,
      parcels: bookedOrder.tracking.courier_booking!.parcels.map((p) => ({
        ...p,
        courier_status: 'Cancelled',
        waybill_path: null,
      })),
    },
  },
};
