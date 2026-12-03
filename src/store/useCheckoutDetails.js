import { useCallback, useEffect, useState } from 'react';
import { useStore } from './StoreContext.jsx';

// Shopper details for checkout:
//   contact      — the CUSTOMER's own email, name and phone (the person ordering). Entered once and
//                  remembered in this browser for future orders, so it is never asked for again.
//   billingSame  — billing address = delivery address
//   billing      — a separate billing address (cleared after each order)
// The RECIPIENT (who receives the flowers: name, phone, delivery address) is different for each order
// and is kept on that order's BigCommerce checkout instead (see useDeliveryQuote) — never mixed with
// the customer's contact details.
//
// Stored in localStorage and tied to the signed-in account (`ownerId`): another account signing in on
// this browser never sees them, and signing out removes them (StoreContext logout). No card or payment
// data is ever stored.

export const CHECKOUT_DETAILS_KEY = 'ltf-checkout-details';

export const EMPTY_CONTACT = { email: '', firstName: '', lastName: '', phone: '' };
export const EMPTY_BILLING = {
  address1: '',
  address2: '',
  city: '',
  countryCode: 'CA',
  stateOrProvinceCode: '',
  stateOrProvince: '',
  postalCode: '',
};

const fresh = () => ({ ownerId: null, contact: { ...EMPTY_CONTACT }, billingSame: true, billing: { ...EMPTY_BILLING } });

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHECKOUT_DETAILS_KEY)) ?? {};
    return {
      ownerId: saved.ownerId ?? null,
      contact: { ...EMPTY_CONTACT, ...(saved.contact ?? {}) },
      billingSame: saved.billingSame !== false,
      billing: { ...EMPTY_BILLING, ...(saved.billing ?? {}) },
    };
  } catch {
    return fresh();
  }
}

/** Field errors for the contact details ({} when valid). */
export function validateContact(contact) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((contact.email || '').trim())) errors.email = 'Enter a valid email address.';
  if (!(contact.firstName || '').trim()) errors.firstName = 'Enter your first name.';
  if (!(contact.lastName || '').trim()) errors.lastName = 'Enter your last name.';
  if ((contact.phone || '').replace(/\D/g, '').length < 10) errors.phone = 'Enter your phone number with area code.';
  return errors;
}

export const isContactValid = (contact) => Object.keys(validateContact(contact)).length === 0;

/** Whether the delivery address saved on the checkout has the recipient's name and phone. */
export const hasRecipient = (address) => Boolean(address?.firstName && address?.lastName && address?.phone);

/** After an order: forget the one-off billing address, keep the customer's contact details. */
export function clearOrderOnlyDetails() {
  try {
    const saved = load();
    localStorage.setItem(CHECKOUT_DETAILS_KEY, JSON.stringify({ ...saved, billingSame: true, billing: { ...EMPTY_BILLING } }));
  } catch {
    // storage blocked
  }
}

export function useCheckoutDetails() {
  const { customer } = useStore();
  const [details, setDetails] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKOUT_DETAILS_KEY, JSON.stringify(details));
    } catch {
      // storage blocked or full: keep working in memory
    }
  }, [details]);

  // Signed in: details saved for a different account are dropped; details typed before signing in are
  // adopted by this account. Empty fields are filled from the account — never overwriting what was typed.
  useEffect(() => {
    if (!customer) return;
    setDetails((d) => {
      const base = d.ownerId && d.ownerId !== customer.entityId ? fresh() : d;
      return {
        ...base,
        ownerId: customer.entityId,
        contact: {
          email: base.contact.email || customer.email || '',
          firstName: base.contact.firstName || customer.firstName || '',
          lastName: base.contact.lastName || customer.lastName || '',
          phone: base.contact.phone || customer.phone || '',
        },
      };
    });
  }, [customer]);

  const setContact = useCallback((contact) => setDetails((d) => ({ ...d, contact: { ...EMPTY_CONTACT, ...contact } })), []);
  const setBillingSame = useCallback((billingSame) => setDetails((d) => ({ ...d, billingSame })), []);
  const setBilling = useCallback(
    (update) => setDetails((d) => ({ ...d, billing: typeof update === 'function' ? update(d.billing) : update })),
    [],
  );

  return { contact: details.contact, billingSame: details.billingSame, billing: details.billing, setContact, setBillingSame, setBilling };
}
