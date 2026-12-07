import { afterEach, describe, expect, it, vi } from 'vitest';
import { calculate } from './api';

afterEach(() => vi.unstubAllGlobals());

describe('API response validation', () => {
  it.each(['{}', '{"result":"8"}', 'Unexpected service response'])(
    'rejects a malformed successful response: %s', async body => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
      await expect(calculate('add', [3, 5], new AbortController().signal)).rejects.toThrow('invalid result');
    },
  );

  it('handles a non-JSON error from a proxy', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Unavailable', { status: 503 })));
    await expect(calculate('add', [3, 5], new AbortController().signal)).rejects.toThrow('calculation failed');
  });
});
