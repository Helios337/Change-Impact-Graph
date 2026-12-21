/**
 * The only module that talks to @forge/bridge. Views call these helpers, so the
 * local preview (?preview=1) can run the same components with no Forge host.
 */

export type HostView = 'panel' | 'portfolio';

export type HostContext = {
  view: HostView;
  issueKey?: string;
};

const params = () => new URLSearchParams(window.location.search);

export function isPreview(): boolean {
  return params().has('preview');
}

/** Follow Jira's light/dark theme. In the preview, ?theme=dark simulates it. */
export async function enableTheme(): Promise<void> {
  if (isPreview()) {
    document.documentElement.dataset.colorMode = params().get('theme') === 'dark' ? 'dark' : 'light';
    return;
  }
  try {
    const { view } = await import('@forge/bridge');
    await view.theme.enable();
  } catch {
    // Theming is cosmetic. The light fallbacks in styles.css still render correctly.
  }
}

export async function getHostContext(): Promise<HostContext> {
  if (isPreview()) {
    return params().get('view') === 'portfolio'
      ? { view: 'portfolio' }
      : { view: 'panel', issueKey: 'CHG-101' };
  }
  const { view } = await import('@forge/bridge');
  const context = (await view.getContext()) as {
    extension?: { type?: string; issue?: { key?: string } };
  };
  if (context.extension?.type === 'jira:globalPage') {
    return { view: 'portfolio' };
  }
  return { view: 'panel', issueKey: context.extension?.issue?.key };
}

export async function call<T>(name: string, payload: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@forge/bridge');
  return (await invoke<T>(name, payload)) as T;
}

/** Opens a Jira issue in a new tab. Relative URLs never trigger the external-link prompt. */
export async function openIssue(issueKey: string): Promise<void> {
  if (isPreview()) {
    return;
  }
  const { router } = await import('@forge/bridge');
  await router.open(`/browse/${encodeURIComponent(issueKey)}`);
}

export const PORTFOLIO_MODULE_KEY = 'change-impact-portfolio';

export async function openPortfolio(): Promise<void> {
  if (isPreview()) {
    const next = new URL(window.location.href);
    next.searchParams.set('view', 'portfolio');
    window.location.assign(next.toString());
    return;
  }
  const { router } = await import('@forge/bridge');
  await router.open({ target: 'module', moduleKey: PORTFOLIO_MODULE_KEY });
}

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
  }
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
