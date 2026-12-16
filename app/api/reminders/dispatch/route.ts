import { createClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'node:crypto';
import { isWorkspace } from '../../../../lib/workspace';
import { dueReminders } from '../../../../lib/reminders';
import { push } from '../../../../lib/send-push';
import type { Event } from '../../../../lib/calendar';

export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) {
  const expected = process.env.REMINDER_DISPATCH_SECRET, actual = request.headers.get('authorization')?.replace(/^Bearer /, '');
  const provided = Buffer.from(actual || ''), required = Buffer.from(expected || '');
  if (!expected || !actual || provided.length !== required.length || !timingSafeEqual(provided,required)) return Response.json({}, { status: 401 });
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: subscriptions, error } = await db.from('push_subscriptions').select('*').limit(1000);
  if (error) return Response.json({}, { status: 503 });
  if (!subscriptions.length) return Response.json({ sent: 0 });
  const ids = [...new Set(subscriptions.map(item => item.user_id))];
  const [workspaces, proposals] = await Promise.all([
    db.from('workspaces').select('user_id,data').in('user_id',ids),
    db.from('appointment_proposals').select('id,owner_id,sender_id,day,starts,ends').eq('status','accepted').or(ids.flatMap(id=>['owner_id.eq.'+id,'sender_id.eq.'+id]).join(',')),
  ]);
  if (workspaces.error || proposals.error) return Response.json({}, { status: 503 });
  let sent = 0;
  for (const subscription of subscriptions) {
    const workspace = workspaces.data.find(item => item.user_id === subscription.user_id)?.data;
    if (!isWorkspace(workspace)) continue;
    const events: Event[] = [...workspace.events, ...proposals.data.filter(item=>item.owner_id===subscription.user_id||item.sender_id===subscription.user_id).map(item=>({ id:'proposal:'+item.id, title:'Gedeelde afspraak',day:item.day,start:item.starts.slice(0,5),end:item.ends.slice(0,5),calendar:'personal' }))].filter(event=>workspace.calendars.some(calendar=>calendar.id===event.calendar&&calendar.visible));
    for (const event of dueReminders(events, subscription.lead)) {
      const claim = await db.rpc('agenda_claim_reminder', { subscription: subscription.id, event_key: event.reminderKey });
      if (claim.error || !claim.data) continue;
      try {
        await push(subscription, { title: 'Morwin Agenda', body: subscription.details ? `${event.start} · ${event.title}${event.location ? ' · '+event.location : ''}` : `Je hebt om ${event.start} een afspraak.`, tag: event.reminderKey, day: event.day });
        await db.from('reminder_deliveries').update({ status:'sent' }).eq('subscription_id',subscription.id).eq('event_key',event.reminderKey); sent++;
      } catch (error) {
        if ([404,410].includes((error as {statusCode:number}).statusCode)) await db.from('push_subscriptions').delete().eq('id',subscription.id);
        else await db.from('reminder_deliveries').update({status:'failed'}).eq('subscription_id',subscription.id).eq('event_key',event.reminderKey);
      }
    }
  }
  return Response.json({ sent },{headers:{'Cache-Control':'no-store'}});
}
