import { PageTitle } from '../components/Common.jsx';
import { EmptyState } from '../components/common/StateFeedback.jsx';

export default function NotFoundPage() {
  return (
    <div className="ltf pg-wrap is-404">
      <PageTitle title="Page Not Found" />
      <EmptyState
        title="Page Not Found"
        description="The floral collection you are looking for has moved or is no longer available."
        actionLabel="Back to Home"
        actionTo="/"
      />
    </div>
  );
}
