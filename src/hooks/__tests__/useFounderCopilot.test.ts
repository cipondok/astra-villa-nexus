import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
const mocks = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
import { useFounderCopilot } from '../useFounderCopilot';
describe('founder assistant authentication', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()));
  it('does not call the privileged endpoint without a session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    const { result } = renderHook(() => useFounderCopilot());
    await act(() => result.current.sendMessage('Help'));
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.isStreaming).toBe(false);
  });
  it('uses the signed-in session rather than a publishable key as identity', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'synthetic-test-session' } } });
    vi.mocked(fetch).mockResolvedValue({ ok: false, json: async () => ({ error: 'Unavailable' }) } as Response);
    const { result } = renderHook(() => useFounderCopilot());
    await act(() => result.current.sendMessage('Help'));
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer synthetic-test-session' }) }));
  });
});
