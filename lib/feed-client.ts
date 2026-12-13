import { cloud } from './proposals';

export async function feedRequest(body?: object) {
  const { data } = await cloud!.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Login required');
  const response = await fetch('/api/calendar-feeds', {
    method: body ? 'POST' : 'GET', cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error('Feed unavailable');
  return response.json();
}
