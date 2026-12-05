import { expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ preview: null as string | null, error: null as unknown, args: {} as Record<string, unknown> }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => ({
  inputValidator: (validate: (input: unknown) => unknown) => ({
    handler: (handler: (arg: { data: unknown }) => unknown) => (arg: { data: unknown }) => handler({ data: validate(arg.data) }),
  }),
}) }));
vi.mock('@tanstack/react-start/server', () => ({ setResponseHeader: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({
  rpc: vi.fn(async (_name: string, args: Record<string, unknown>) => {
    state.args = args;
    return { data: state.preview, error: state.error };
  }),
}) }));
import { readPublicPreview } from '@/lib/public-preview.functions';

it('rechecks saved preview access and returns nothing after revocation', async () => {
  vi.stubEnv('SUPABASE_URL', 'https://backend.invalid');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'publishable-test-value');
  const token = '000102030405060708090a0b0c0d0e0f';
  try {
    state.preview = 'saved-preview';
    expect(await readPublicPreview({ data: { token } })).toBe('saved-preview');
    expect(state.args).toEqual({ _id: token });
    state.preview = null;
    expect(await readPublicPreview({ data: { token } })).toBeNull();
    state.preview = 'saved-preview';
    state.error = new Error('Denied');
    expect(await readPublicPreview({ data: { token } })).toBeNull();
  } finally { state.error = null; state.preview = null; vi.unstubAllEnvs(); }
});