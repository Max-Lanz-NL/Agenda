import { serverAccount } from '../../../lib/server-account';
import { validPushEndpoint } from '../../../lib/reminders';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function GET(request: Request) {
  const account = await serverAccount(request); if (!account) return json({}, 401);
  return json({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null, available: !!process.env.VAPID_PRIVATE_KEY && !!process.env.REMINDER_DISPATCH_SECRET });
}
export async function POST(request: Request) {
  const account = await serverAccount(request); if (!account) return json({}, 401);
  try {
    const text = await request.text(); if (text.length > 8192) return json({}, 413);
    const body = JSON.parse(text), subscription = body.subscription;
    if (!subscription || typeof subscription.endpoint !== 'string' || !validPushEndpoint(subscription.endpoint)) return json({}, 400);
    if (body.action === 'unsubscribe') {
      const { error } = await account.db.from('push_subscriptions').delete().eq('user_id', account.user.id).eq('endpoint', subscription.endpoint);
      return json({ ok: !error }, error ? 503 : 200);
    }
    if (!['subscribe','test'].includes(body.action) || !subscription.keys ||
      !/^[A-Za-z0-9_-]{80,160}$/.test(subscription.keys.p256dh || '') || !/^[A-Za-z0-9_-]{16,64}$/.test(subscription.keys.auth || '') ||
      ![5,10,15,30,60].includes(body.lead) || typeof body.details !== 'boolean') return json({}, 400);
    if (!process.env.VAPID_PRIVATE_KEY) return json({}, 503);
    const { error } = await account.db.from('push_subscriptions').upsert({ user_id: account.user.id, endpoint: subscription.endpoint, keys: subscription.keys, lead: body.lead, details: body.details }, { onConflict: 'endpoint' });
    if (error) return json({}, 503);
    if (body.action === 'test') {
      const { push } = await import('../../../lib/send-push');
      await push(subscription, { title: 'Morwin Agenda', body: 'Je herinneringen zijn goed ingesteld.', tag: 'morwin-test' });
    }
    return json({ ok: true });
  } catch { return json({}, 422); }
}
