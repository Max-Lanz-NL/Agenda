import { createClient } from '@supabase/supabase-js';
import { isWorkspace } from '../../../lib/workspace';

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function account(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!url || !key || !token) return null;
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data, error } = await db.auth.getUser(token);
  return error || !data.user ? null : { db, id: data.user.id };
}
export async function GET(request: Request) {
  const session = await account(request);
  if (!session) return json({}, 401);
  const { data, error } = await session.db.from('workspaces').select('data,revision').eq('user_id', session.id).maybeSingle();
  return error ? json({}, 503) : json(data);
}
export async function POST(request: Request) {
  const session = await account(request);
  if (!session) return json({}, 401);
  let input;
  try {
    const text = await request.text();
    if (text.length > 4 * 1024 * 1024) return json({}, 413);
    input = JSON.parse(text);
    if (!isWorkspace(input?.data) || (input.revision !== null && (!Number.isSafeInteger(input.revision) || input.revision < 1))) return json({}, 400);
  } catch { return json({}, 400); }
  const result = input.revision === null
    ? await session.db.from('workspaces').insert({ user_id: session.id, data: input.data }).select('data,revision')
    : await session.db.from('workspaces').update({ data: input.data }).eq('user_id', session.id).eq('revision', input.revision).select('data,revision');
  if (result.error?.code === '23505' || (!result.error && !result.data?.length)) return json({}, 409);
  return result.error ? json({}, 503) : json(result.data![0]);
}
