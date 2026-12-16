import { serverAccount } from '../../../lib/server-account';
import { download } from '../../../lib/download-feed';
import { encryptFeed, decryptFeed } from '../../../lib/feed-crypto';
import { parseFeed } from '../../../lib/parse-feed';
import { isWorkspace } from '../../../lib/workspace';

export const runtime = 'nodejs';
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
  const session = await serverAccount(request);
  if (!session) return json({}, 401);
  const { data, error } = await session.db.from('calendar_feeds').select('id,calendar_id,last_synced_at').eq('user_id', session.user.id);
  return error ? json({}, 503) : json({ feeds: data });
}

export async function POST(request: Request) {
  const session = await serverAccount(request);
  if (!session) return json({}, 401);
  const { db, user } = session;
  try {
    const body = await request.text();
    if (body.length > 8192) return json({}, 413);
    const input = JSON.parse(body);
    const { data: workspace, error: workspaceError } = await db.from('workspaces').select('data').eq('user_id', user.id).maybeSingle();
    if (workspaceError || !isWorkspace(workspace?.data)) return json({}, 409);
    if (input.action === 'disconnect' && typeof input.id === 'string') {
      const { error } = await db.from('calendar_feeds').delete().eq('user_id', user.id).eq('id', input.id);
      return error ? json({}, 503) : json({ ok: true });
    }
    if (!['connect','refresh'].includes(input.action)) return json({}, 400);
    let feeds;
    if (input.action === 'connect') {
      if (typeof input.url !== 'string' || typeof input.calendar !== 'string' || !workspace.data.calendars.some(calendar => calendar.id === input.calendar)) return json({}, 400);
      const url = new URL(input.url.trim().replace(/^webcal:\/\//i, 'https://'));
      const raw = await download(url, AbortSignal.timeout(8000));
      parseFeed(raw, 'validation', input.calendar);
      const { data, error } = await db.from('calendar_feeds').upsert({
        user_id: user.id, calendar_id: input.calendar,
        url_cipher: encryptFeed(url.href, user.id, process.env.SUPABASE_SECRET_KEY!),
      }, { onConflict: 'user_id,calendar_id' }).select();
      if (error || !data) return json({}, 503);
      feeds = data;
    } else {
      const { data, error } = await db.from('calendar_feeds').select('*').eq('user_id', user.id);
      if (error || !data) return json({}, 503);
      feeds = data.filter(feed => input.force === true || !feed.last_synced_at || Date.parse(feed.last_synced_at) < Date.now() - 15 * 60000);
    }
    let count = 0;
    for (const feed of feeds) {
      const url = new URL(decryptFeed(feed.url_cipher, user.id, process.env.SUPABASE_SECRET_KEY!));
      const events = parseFeed(await download(url, AbortSignal.timeout(8000)), feed.id, feed.calendar_id);
      let saved = false;
      for (let attempt = 0; attempt < 3 && !saved; attempt++) {
        const { data, error } = await db.from('workspaces').select('data,revision').eq('user_id', user.id).single();
        if (error || !isWorkspace(data?.data)) return json({}, 409);
        if (!data.data.calendars.some(calendar => calendar.id === feed.calendar_id)) continue;
        const next = { ...data.data, events: [
          ...data.data.events.filter(event => event.feedId !== feed.id &&
            !(event.calendar === feed.calendar_id && event.source === 'Magister · ICS' && !event.feedId)),
          ...events,
        ] };
        const result = await db.from('workspaces').update({ data: next }).eq('user_id', user.id).eq('revision', data.revision).select('user_id');
        if (result.error) return json({}, 503);
        saved = !!result.data?.length;
      }
      if (!saved) return json({}, 409);
      const { error } = await db.from('calendar_feeds').update({ last_synced_at: new Date().toISOString() }).eq('id', feed.id).eq('user_id', user.id);
      if (error) return json({}, 503);
      count += events.length;
    }
    return json({ ok: true, count });
  } catch { return json({}, 422); }
}
