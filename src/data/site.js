// Business details shown in the header, footer and info pages (from the original Let's Talk Flowers site).
// Store data (products, prices, categories, cart, customers) comes from BigCommerce, not from here.

export const BUSINESS_INFO = {
  brandName: "Let's Talk Flowers",
  website: 'https://letstalkflowers.ca',
  // Must match the verified Google Business Profile exactly (name, address, phone = "NAP").
  address: '803 Danforth Ave, Toronto, ON M4J 4N5, Canada',
  street: '803 Danforth Ave',
  // Map pin of the shop (structured data only). Source: the "Let's Talk Flowers" florist entry on
  // OpenStreetMap at 803 Danforth Ave. Replace with the Google Business Profile pin if it differs.
  geo: { latitude: 43.67945, longitude: -79.34143 },
  // "Write a review" link of the verified Google Business Profile (from the profile's review QR
  // code; tracking parameters removed). Leave empty to hide the review button.
  googleReviewUrl: 'https://g.page/r/CXQxaEtC03asEBM/review',
  phone: '+1 (437) 247-2958',
  phoneHref: 'tel:+14372472958',
  email: 'info@letstalkflowers.ca',
  emailHref: 'mailto:info@letstalkflowers.ca',
  // As on the Google listing on 28 December 2026 (its regular week; holidays are not listed here). `Closed` for a day
  // without hours. Change public/llms.txt together with this.
  hours: [
    { days: 'Monday – Friday', time: '10:00 AM – 6:00 PM' },
    { days: 'Saturday', time: '12:00 PM – 6:00 PM' },
    { days: 'Sunday', time: 'Closed' },
  ],
};
