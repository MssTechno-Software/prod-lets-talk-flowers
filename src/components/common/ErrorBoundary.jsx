import { Component } from 'react';
import { ErrorState } from './StateFeedback.jsx';

// Catches render errors so one broken component shows the site's existing error panel instead of
// unmounting the whole app (a blank white page).
//
// It also handles the classic SPA deployment problem: after a new release, an open tab still
// references the previous build's page chunks, which no longer exist, so navigating fails with
// "Failed to fetch dynamically imported module". In that case the page is reloaded once to pick up
// the new build (guarded so it can never loop).

const RELOAD_KEY = 'ltf-new-version-reload';
const RELOAD_GUARD_MS = 60_000;

export const isChunkLoadError = (error) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i.test(
    String(error?.message ?? error ?? ''),
  );

/** Reloads the page to load a newly deployed version, at most once per minute. Returns true if reloading. */
export function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_GUARD_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // storage blocked: don't risk a reload loop
  }
  window.location.reload();
  return true;
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (isChunkLoadError(error) && reloadForNewVersion()) return;
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Navigating to another page clears the error so the new page can render.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="ltf-page-fallback">
        <ErrorState
          message={this.props.message ?? 'This page couldn’t be displayed right now. Please try again.'}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }
}
