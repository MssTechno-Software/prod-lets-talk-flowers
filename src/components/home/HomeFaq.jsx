import { Link } from 'react-router-dom';
import { ChevronRight, Phone, Plus } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/site.js';
import { HOME_FAQ, HOME_SUMMARY } from '../../seo/core.js';

/**
 * The home page's questions and answers. The same list feeds the FAQPage structured data
 * (homeMeta() in src/seo/core.js), so search engines and visitors always read the same answers.
 * Plain <details> elements: every answer is in the page even while it is closed.
 */
export function HomeFaq() {
  return (
    <section className="home-faq" aria-labelledby="home-faq-title">
      <div className="home-container home-faq-grid">
        <div className="home-faq-lead">
          <p className="home-kicker">Good to Know</p>
          <h2 id="home-faq-title" className="home-faq-h2">
            Flower Delivery in Toronto, <em>Answered</em>
          </h2>
          <p className="home-faq-text">{HOME_SUMMARY}</p>
          <div className="home-faq-ctas">
            <a href={BUSINESS_INFO.phoneHref} className="home-faq-btn">
              <Phone size={15} aria-hidden="true" />
              <span>{BUSINESS_INFO.phone}</span>
            </a>
            <Link to="/delivery-areas" className="home-faq-link">
              <span>See delivery areas</span>
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="home-faq-list">
          {HOME_FAQ.map((f, i) => (
            <details key={f.question} className="home-faq-item" open={i === 0}>
              <summary className="home-faq-q">
                <h3>{f.question}</h3>
                <Plus size={18} className="home-faq-plus" aria-hidden="true" />
              </summary>
              <div className="home-faq-a">
                <p>{f.answer}</p>
                {f.steps && (
                  <ol>
                    {f.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                )}
                {f.table && (
                  <table>
                    <caption className="ltf-sr-only">{f.table.caption}</caption>
                    <thead>
                      <tr>
                        {f.table.head.map((h) => (
                          <th key={h} scope="col">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {f.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell) => (
                            <td key={cell}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
