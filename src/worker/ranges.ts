// Byte ranges for media files. Static assets reached through the Worker come back whole (200) even when the
// browser asks for a range, and Safari won't play a video without 206 answers. The files are small (a few MB),
// so the Worker reads the asset and answers the range itself.

const MEDIA = /\.(mp4|webm|m4a|mp3)$/i;

export function isMedia(pathname: string): boolean {
  return MEDIA.test(pathname);
}

/** The asset response, cut to the requested range when a GET asks for one (one range; anything else gets it whole). */
export async function withRanges(request: Request, response: Response): Promise<Response> {
  if (response.status !== 200) return response;
  const range = request.headers.get('Range');
  const ifRange = request.headers.get('If-Range');
  const etag = response.headers.get('ETag');
  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  // No usable range, or the browser's copy is out of date: the whole file, saying ranges are supported.
  if (request.method !== 'GET' || !match || (!match[1] && !match[2]) || (ifRange && ifRange !== etag)) {
    const whole = new Response(response.body, response);
    whole.headers.set('Accept-Ranges', 'bytes');
    return whole;
  }

  const body = new Uint8Array(await response.arrayBuffer());
  const size = body.byteLength;
  let start: number;
  let end: number;
  if (match[1] === '') {
    // "bytes=-500": the last 500 bytes
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } });
  }

  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}
