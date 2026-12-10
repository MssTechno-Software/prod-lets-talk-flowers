import { Link, useParams } from 'react-router-dom';
import { PageTitle } from '../components/Common.jsx';
import { Breadcrumbs } from '../components/common/StateFeedback.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { POLICIES } from '../data/policies.js';
import { Seo } from '../seo/Seo.jsx';
import { policyMeta } from '../seo/core.js';

export default function PolicyPage() {
  const { slug } = useParams();
  const key = POLICIES[slug] ? slug : 'delivery-information';
  const policy = POLICIES[key];

  return (
    <div className="ltf pg-wrap is-policy animate-fade-up">
      <PageTitle title={policy.title} />
      <Seo meta={policyMeta(key)} />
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
        {policy.intro && <p className="pol-intro">{policy.intro}</p>}
        {policy.sections.map((sec) => (
          <section key={sec.heading} className="pol-sec">
            <h2 className="pol-h2">{sec.heading}</h2>
            {sec.body && <p>{sec.body}</p>}
            {sec.list && (
              <ul className="pol-list">
                {sec.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        {policy.closing && (
          <p className="pol-closing">
            <strong>{policy.closing.lead}</strong> {policy.closing.text}
          </p>
        )}
        <p className="pol-foot">
          Questions? Call us at <strong>{BUSINESS_INFO.phone}</strong> or visit <Link to="/contact-us">Contact Us</Link>.
        </p>
      </div>
    </div>
  );
}
