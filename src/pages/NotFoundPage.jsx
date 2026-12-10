import { PageTitle } from '../components/Common.jsx';
import { useLocation } from 'react-router-dom';
import { Seo } from '../seo/Seo.jsx';
import { notFoundMeta } from '../seo/core.js';
import { EmptyState } from '../components/common/StateFeedback.jsx';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <div className="ltf pg-wrap is-404">
      <PageTitle title="Page Not Found" />
      <Seo meta={notFoundMeta(pathname)} />
      <EmptyState
        title="Page Not Found"
        description="The floral collection you are looking for has moved or is no longer available."
        actionLabel="Back to Home"
        actionTo="/"
      />
    </div>
  );
}
