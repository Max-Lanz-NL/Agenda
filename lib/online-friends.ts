import { add, busyBlocks, key, type Event } from './calendar';
import { isWorkspace } from './workspace';
import { serverAccount } from './server-account';

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export async function onlineFriends(request: Request) {
  const session = await serverAccount(request);
  if (!session) return json({}, 401);
  const { db, user } = session;
  if (request.method === 'GET') {
    const { data: edges, error } = await db.from('friendships').select('*').or('first_id.eq.' + user.id + ',second_id.eq.' + user.id);
    if (error) return json({}, 503);
    const otherIds = edges.map(row => row.first_id === user.id ? row.second_id : row.first_id);
    const { data: workspaces, error: workspaceError } = otherIds.length ? await db.from('workspaces').select('user_id,data').in('user_id', otherIds) : { data: [], error: null };
    if (workspaceError) return json({}, 503);
    const { data: appointments, error: appointmentError } = otherIds.length ? await db.from('appointment_proposals')
      .select('id,owner_id,sender_id,day,starts,ends').eq('status', 'accepted')
      .or(otherIds.flatMap(id => ['owner_id.eq.' + id, 'sender_id.eq.' + id]).join(',')) : { data: [], error: null };
    if (appointmentError) return json({}, 503);
    const { data: invites, error: inviteError } = await db.from('friend_invitations').select('id,name').eq('owner_id', user.id).gt('expires_at', new Date().toISOString());
    if (inviteError) return json({}, 503);
    const inviteId = new URL(request.url).searchParams.get('invite');
    let invitation = null;
    if (inviteId && uuid.test(inviteId)) {
      const { data } = await db.from('friend_invitations').select('name').eq('id', inviteId).neq('owner_id', user.id).gt('expires_at', new Date().toISOString()).maybeSingle();
      invitation = data;
    }
    const today = key(new Date());
    const friends = edges.map(edge => {
      const first = edge.first_id === user.id;
      const otherId = first ? edge.second_id : edge.first_id;
      const calendars: string[] = first ? edge.second_calendars : edge.first_calendars;
      const ownCalendars: string[] = first ? edge.first_calendars : edge.second_calendars;
      const otherPaused: boolean = first ? edge.second_paused : edge.first_paused;
      const workspace = workspaces?.find(row => row.user_id === otherId)?.data;
      const events: Event[] = isWorkspace(workspace) ? workspace.events.filter(event => calendars.includes(event.calendar)) : [];
      if (calendars.includes('personal')) for (const appointment of appointments || []) {
        if (appointment.owner_id === otherId || appointment.sender_id === otherId) events.push({
          id: 'proposal:' + appointment.id, title: '', calendar: 'personal', day: appointment.day,
          start: appointment.starts.slice(0, 5), end: appointment.ends.slice(0, 5),
        });
      }
      return {
        id: edge.id, name: first ? edge.second_name : edge.first_name,
        paused: first ? edge.first_paused : edge.second_paused, calendars: ownCalendars, otherPaused,
        days: otherPaused || !isWorkspace(workspace) ? [] : Array.from({ length: 35 }, (_, index) => {
          const day = add(today, index);
          return { day, busy: true, slots: busyBlocks(events, day) };
        }),
      };
    });
    return json({ friends, invites, invitation });
  }
  let input;
  try {
    const text = await request.text();
    if (text.length > 262144) return json({}, 413);
    input = JSON.parse(text);
    if (!input || !['invite','accept','revoke','share','remove'].includes(input.action)) return json({}, 400);
    if (!['invite'].includes(input.action) && (typeof input.id !== 'string' || !uuid.test(input.id))) return json({}, 400);
    if (input.action === 'share' && (typeof input.paused !== 'boolean' || !Array.isArray(input.calendars) || input.calendars.length > 100 ||
      !input.calendars.every((item: unknown) => typeof item === 'string'))) return json({}, 400);
  } catch { return json({}, 400); }
  const { data: workspace } = await db.from('workspaces').select('data').eq('user_id', user.id).maybeSingle();
  const profile = isWorkspace(workspace?.data) ? workspace.data.preferences.displayName?.trim() : '';
  const { data, error } = await db.rpc('agenda_friend_action', {
    actor: user.id, action: input.action, target: input.id || null,
    label: (profile || 'Agenda-gebruiker').slice(0, 60),
    paused: input.paused ?? null, calendars: input.calendars || [],
  });
  return error ? json({}, 409) : json(data);
}
