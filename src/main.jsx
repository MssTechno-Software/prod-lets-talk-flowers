import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ErrorBoundary, reloadForNewVersion } from './components/common/ErrorBoundary.jsx';
import { StoreProvider } from './store/StoreContext.jsx';
import { startAnalytics } from './utils/analytics.js';
import './index.css';
import './styles/pages.css';
import './styles/ltf-base.css';
import './styles/ltf-layout.css';
import './styles/ltf-hero.css';
import './styles/ltf-home.css';
import './styles/ltf-newyear.css';
import './styles/ltf-default.css';
import './styles/ltf-shop.css';
import './styles/ltf-pages.css';

// After a new deployment, an old tab may request page chunks that no longer exist: reload once
// to pick up the new version (see ErrorBoundary.jsx).
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

startAnalytics();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* Last-resort boundary (header, footer, overlays); pages have their own inside App. */}
      <ErrorBoundary message="Something went wrong while loading Let’s Talk Flowers. Please refresh the page.">
        <StoreProvider>
          <App />
        </StoreProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
