import { Link, useParams } from 'react-router-dom';
import { PageTitle } from '../components/Common.jsx';
import { Breadcrumbs } from '../components/common/StateFeedback.jsx';
import { BUSINESS_INFO } from '../data/site.js';

// Store policies from the original site. Delivery fees are not quoted here: BigCommerce calculates
// them at checkout for the shopper's address. Please review this wording with the business.
const POLICIES = {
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
    sections: [
      {
        heading: 'Your Data Security',
        body: 'We collect only the delivery name, Canadian address, postal code, and contact details required to craft and hand-deliver your floral order across Canada.',
      },
    ],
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

export default function PolicyPage() {
  const { slug } = useParams();
  const key = POLICIES[slug] ? slug : 'delivery-information';
  const policy = POLICIES[key];

  return (
    <div className="ltf pg-wrap is-policy animate-fade-up">
      <PageTitle title={policy.title} />
      <Breadcrumbs items={[{ label: policy.title }]} />

      <div className="pol-tabs">
        {Object.entries(POLICIES).map(([k, item]) => (
          <Link key={k} to={`/policies/${k}`} className={`pol-tab${key === k ? ' is-active' : ''}`}>
            {item.title}
          </Link>
        ))}
      </div>

      <div className="pol-card">
        <h1 className="pol-h1">{policy.title}</h1>
        {policy.sections.map((sec) => (
          <div key={sec.heading} className="pol-sec">
            <h2 className="pol-h2">{sec.heading}</h2>
            <p>{sec.body}</p>
          </div>
        ))}
        <p className="pol-foot">
          Questions? Call us at <strong>{BUSINESS_INFO.phone}</strong> or visit <Link to="/contact-us">Contact Us</Link>.
        </p>
      </div>
    </div>
  );
}
