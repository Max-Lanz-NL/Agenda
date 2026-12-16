import * as webpush from 'web-push';
export async function push(subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: object) {
  return webpush.sendNotification(subscription, JSON.stringify(payload), {
    TTL: 180, timeout: 8000,
    vapidDetails: { subject: 'https://agenda-schoolpulse.vercel.app', publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, privateKey: process.env.VAPID_PRIVATE_KEY! },
  });
}
