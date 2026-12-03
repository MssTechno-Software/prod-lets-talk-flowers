// Turns a BigCommerce order (see getCustomerOrderDetails) into customer-friendly tracking info.
// It only rewords what BigCommerce returns — order status, shipments, carrier and tracking — and
// never invents a status, carrier or tracking number.

const STEPS = ['Order placed', 'Being prepared', 'Shipped', 'Completed'];

// BigCommerce order status value -> progress step (index in STEPS) + message.
const STATUS = {
  PENDING: { step: 1, message: 'Your order is being prepared.' },
  AWAITING_FULFILLMENT: { step: 1, message: 'Your order is being prepared.' },
  AWAITING_SHIPMENT: { step: 1, message: 'Your order is being prepared and will be on its way soon.' },
  MANUAL_VERIFICATION_REQUIRED: { step: 1, message: 'Your order is being reviewed by our team before it is prepared.' },
  AWAITING_PAYMENT: { step: 0, message: 'We’re waiting for your payment to be confirmed.' },
  AWAITING_PICKUP: { step: 2, message: 'Your order is ready for pickup.' },
  PARTIALLY_SHIPPED: { step: 2, message: 'Part of your order is on its way.' },
  SHIPPED: { step: 2, message: 'Your order is on its way.' },
  COMPLETED: { step: 3, message: 'Your order is complete.' },
  CANCELLED: { closed: true, message: 'This order was cancelled.' },
  DECLINED: { closed: true, message: 'The payment for this order was declined.' },
  REFUNDED: { closed: true, message: 'This order was refunded.' },
  PARTIALLY_REFUNDED: { step: 3, message: 'Part of this order was refunded.' },
  DISPUTED: { closed: true, message: 'This order is under review. Please contact us if you have questions.' },
  INCOMPLETE: { closed: true, message: 'This order was not completed.' },
};

const nodes = (conn) => conn?.edges?.map((e) => e.node) ?? [];

/** Only real web links are shown as tracking links. */
function safeTrackingUrl(url) {
  try {
    const u = new URL(String(url || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

export function describeOrder(order) {
  const value = order?.status?.value;
  const known = STATUS[value];
  const consignments = nodes(order?.consignments?.shipping).map((c) => ({
    id: c.entityId,
    methodName: c.shippingMethodName || '',
    address: c.shippingAddress || null,
    items: nodes(c.lineItems),
    shipments: nodes(c.shipments).map((s) => ({
      id: s.entityId,
      shippedAt: s.shippedAt?.utc || null,
      provider: s.shippingProviderName || '',
      method: s.shippingMethodName || '',
      trackingNumber: s.tracking?.number || '',
      trackingUrl: safeTrackingUrl(s.tracking?.url),
    })),
  }));
  const shipments = consignments.flatMap((c) => c.shipments);
  const hasTracking = shipments.some((s) => s.trackingNumber || s.trackingUrl);

  let message = known?.message ?? `Status: ${order?.status?.label || 'Received'}`;
  if (!known?.closed && known?.step >= 2 && !hasTracking && value !== 'AWAITING_PICKUP') {
    message += ' No tracking number has been added for this delivery.';
  }

  return {
    statusLabel: order?.status?.label || 'Received',
    message,
    closed: Boolean(known?.closed),
    step: known?.closed ? -1 : known?.step ?? 0,
    steps: STEPS,
    consignments,
    shipments,
    hasTracking,
  };
}

export const formatOrderDate = (utc) =>
  utc ? new Date(utc).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
