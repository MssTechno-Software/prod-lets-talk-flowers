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
  hours: [
    { days: 'Monday – Saturday', time: '9:30 AM – 7:00 PM' },
    { days: 'Sunday', time: '10:00 AM – 5:00 PM' },
  ],
};
