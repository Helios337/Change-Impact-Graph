import { describe, expect, it, vi } from 'vitest';

const { requestJira } = vi.hoisted(() => ({ requestJira: vi.fn() }));

vi.mock('@forge/api', () => ({
  default: { asUser: () => ({ requestJira }) },
  route: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw({ raw: strings }, ...values),
}));
vi.mock('@forge/kvs', () => ({ kvs: { get: vi.fn().mockResolvedValue(undefined), set: vi.fn() } }));

import { getAnalysis } from '../src/forge/analysis';

describe('demo fallback (REQ-016)', () => {
  it('says first why a work item without a kind-change label shows demo data', async () => {
    requestJira.mockResolvedValue(
      new Response(
        JSON.stringify({ key: 'BWCA-1', fields: { summary: 'Task', status: { name: 'Open' }, labels: [] } }),
        { status: 200 },
      ),
    );
    const analysis = await getAnalysis('BWCA-1', false);
    expect(analysis.mode).toBe('demo');
    expect(analysis.notes[0]).toMatch(/^BWCA-1 has no kind-change label.*Add kind-change and a ctype-\* label/);
  });
});
