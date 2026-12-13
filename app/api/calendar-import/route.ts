import { download } from '../../../lib/download-feed';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > 8192) return Response.json({}, { status: 400, headers });
    const { url } = JSON.parse(body);
    if (typeof url !== 'string') return Response.json({}, { status: 400, headers });
    const target = new URL(url.trim().replace(/^webcal:\/\//i, 'https://'));
    const feed = await download(target, AbortSignal.timeout(8000));
    if (!/^\s*BEGIN:VCALENDAR\s*$/im.test(feed)) return Response.json({}, { status: 422, headers });
    return new Response(feed, { headers: { ...headers, 'Content-Type': 'text/calendar; charset=utf-8' } });
  } catch {
    return Response.json({}, { status: 422, headers });
  }
}
