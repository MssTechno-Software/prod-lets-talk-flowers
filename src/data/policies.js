import { ANALYTICS_ID } from '../utils/analytics.js';

// Store policies from the original site. Delivery fees are not quoted here: BigCommerce calculates
// them at checkout for the shopper's address. Please review this wording with the business.
export const POLICIES = {
  'delivery-information': {
    title: 'Delivery Price & Time',
    sections: [
      {
        heading: 'Same-Day Toronto & GTA Delivery',
        body: 'Orders placed before 2:00 PM EST qualify for same-day hand delivery across Toronto and the Greater Toronto Area. The delivery fee for your address is shown at checkout. All arrangements leave our studio at 803 Danforth Ave chilled in water.',
      },
    ],
  },
  'returns-policy': {
    title: 'Delivery & Return Policy',
    sections: [
      {
        heading: 'Freshness Guarantee',
        body: 'Because flowers are perishable natural artistry, please contact us within 24 hours of delivery with a photo if your stems arrive damaged and we will gladly replace them.',
      },
      {
        heading: 'Seasonal Substitutions',
        body: 'Occasionally, to uphold peak freshness, our florists may substitute a stem with an equal or higher-value bloom in the exact same colour palette and style.',
      },
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    // Wording from the previous site's Privacy Policy page.
    intro:
      'Your privacy is important to us. This policy explains how we collect, use, protect, and handle your personal information when you use our website.',
    sections: [
      {
        heading: 'What Personal Information Do We Collect?',
        body: 'When ordering or registering on our site, as appropriate, you may be asked to provide information such as your name, email address, mailing address, phone number, payment information, or other details needed to provide you with a better experience.',
      },
      {
        heading: 'When Do We Collect Information?',
        body: 'We collect information from you when you:',
        list: [
          'Register on our website.',
          'Place an order.',
          'Subscribe to our newsletter.',
          'Respond to a survey or marketing communication.',
          'Open a support ticket.',
          'Provide feedback about our products or services.',
          'Enter information on our website.',
        ],
      },
      {
        heading: 'How Do We Use Your Information?',
        body: 'We may use the information we collect when you register, make a purchase, subscribe to our newsletter, respond to a survey or marketing communication, browse our website, or use other site features for the following purposes:',
        list: [
          'To personalize your experience and provide content and product offerings that may be of interest to you.',
          'To improve our website and better serve our customers.',
          'To respond to customer service requests.',
          'To administer contests, promotions, surveys, or other site features.',
          'To quickly process your transactions.',
          'To request ratings and reviews of our services or products.',
          'To follow up with you after correspondence via email or phone.',
        ],
      },
      {
        heading: 'How Do We Protect Your Information?',
        list: [
          'Our website is regularly scanned for security issues and known vulnerabilities to help keep your visit secure.',
          'Personal information is stored behind secure networks and is accessible only to authorized personnel with special access rights who are required to keep the information confidential.',
          'Sensitive and payment information is encrypted using Secure Sockets Layer (SSL) technology.',
          'We implement security measures whenever a user places an order, submits information, or accesses their account.',
          'All transactions are processed through Moneris to help ensure the security and protection of payment information.',
          'We do not have access to your complete card number or PIN.',
        ],
      },
      // Shown only while Google Analytics is switched on (websiteConfig.googleAnalyticsId).
      ...(ANALYTICS_ID
        ? [
            {
              heading: 'Website Analytics',
              body: 'We use Google Analytics to understand how visitors use our website, such as which pages are viewed and how visitors reach us. Google Analytics uses cookies for this. We do not use it for advertising. You can block these cookies in your browser settings or with the Google Analytics opt-out add-on.',
            },
          ]
        : []),
    ],
    closing: {
      lead: 'Your privacy and security matter to us.',
      text: 'We take reasonable measures to protect the information you provide while using our website and services.',
    },
  },
  faqs: {
    title: 'Frequently Asked Questions',
    sections: [
      {
        heading: 'Do you offer Christmas Holiday pre-orders?',
        body: 'Yes! You can pre-order our Christmas Holiday arrangements and custom corporate holiday pieces directly online.',
      },
      {
        heading: 'Can I include a personalized card?',
        body: 'Every floral order includes a complimentary handwritten studio greeting card.',
      },
    ],
  },
};
