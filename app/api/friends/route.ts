import { handleFriends } from '../../../lib/local-friends';
import { localMode } from '../../../lib/local-identity';
import { onlineFriends } from '../../../lib/online-friends';

export const runtime = 'nodejs';
async function handler(request: Request) {
  try { return localMode() ? await handleFriends(request) : await onlineFriends(request); }
  catch { return Response.json({}, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
export const GET = handler;
export const POST = handler;
