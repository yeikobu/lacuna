// Byte ranges for the demo video (task 4.3): Safari only plays video served in ranges.

import { describe, expect, it } from 'vitest';
import { isMedia, withRanges } from '../src/worker/ranges';

const FILE = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
const asset = () => new Response(FILE, { headers: { 'Content-Type': 'video/mp4', ETag: '"v1"' } });
const get = (headers: Record<string, string> = {}, method = 'GET') =>
  new Request('https://lacuna.test/demo/lacuna-demo.mp4', { method, headers });

describe('withRanges', () => {
  it('answers a range with 206 and just those bytes', async () => {
    const res = await withRanges(get({ Range: 'bytes=10-19' }), asset());
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 10-19/100');
    expect(res.headers.get('Content-Length')).toBe('10');
    expect(res.headers.get('Content-Type')).toBe('video/mp4');
    expect([...new Uint8Array(await res.arrayBuffer())]).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  });

  it('handles open and suffix ranges, and ends past the file', async () => {
    expect((await withRanges(get({ Range: 'bytes=90-' }), asset())).headers.get('Content-Range')).toBe('bytes 90-99/100');
    expect((await withRanges(get({ Range: 'bytes=-5' }), asset())).headers.get('Content-Range')).toBe('bytes 95-99/100');
    expect((await withRanges(get({ Range: 'bytes=0-1000' }), asset())).headers.get('Content-Range')).toBe('bytes 0-99/100');
  });

  it('refuses a range past the end', async () => {
    const res = await withRanges(get({ Range: 'bytes=100-' }), asset());
    expect(res.status).toBe(416);
    expect(res.headers.get('Content-Range')).toBe('bytes */100');
  });

  it('sends the whole file without a range, with several ranges, or when the copy changed', async () => {
    for (const headers of [{}, { Range: 'bytes=0-1,5-6' }, { Range: 'bytes=0-9', 'If-Range': '"old"' }]) {
      const res = await withRanges(get(headers), asset());
      expect(res.status).toBe(200);
      expect(res.headers.get('Accept-Ranges')).toBe('bytes');
      expect((await res.arrayBuffer()).byteLength).toBe(100);
    }
  });

  it('answers HEAD whole, saying ranges are supported', async () => {
    const res = await withRanges(get({ Range: 'bytes=0-9' }, 'HEAD'), new Response(null, { headers: { ETag: '"v1"' } }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
  });

  it('leaves errors alone', async () => {
    const res = await withRanges(get({ Range: 'bytes=0-9' }), new Response('missing', { status: 404 }));
    expect(res.status).toBe(404);
  });

  it('only applies to media files', () => {
    expect(isMedia('/demo/lacuna-demo.mp4')).toBe(true);
    expect(isMedia('/')).toBe(false);
    expect(isMedia('/assets/index.js')).toBe(false);
  });
});
