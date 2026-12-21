import { useEffect, useState } from 'react';
import { ErrorState, Loading } from './components/States';
import { enableTheme, errorMessage, getHostContext, type HostContext } from './lib/host';
import { IssuePanel } from './views/IssuePanel';
import { PortfolioPage } from './views/PortfolioPage';

/**
 * One Custom UI bundle serves both modules. The Forge context says which module
 * rendered it: the issue panel or the portfolio global page.
 */
export default function App() {
  const [host, setHost] = useState<HostContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void enableTheme();
    getHostContext()
      .then(setHost)
      .catch((contextError: unknown) =>
        setError(errorMessage(contextError, 'Could not read the Jira context.')),
      );
  }, []);

  useEffect(() => {
    if (host) {
      document.body.dataset.view = host.view;
    }
  }, [host]);

  if (error) {
    return <ErrorState title="Change Impact Graph unavailable" message={error} onRetry={() => window.location.reload()} />;
  }
  if (!host) {
    return <Loading label="Loading Change Impact Graph" />;
  }
  return host.view === 'portfolio' ? <PortfolioPage /> : <IssuePanel issueKey={host.issueKey} />;
}
