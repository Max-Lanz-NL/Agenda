import assert from 'node:assert/strict';
import test from 'node:test';
import { encryptFeed, decryptFeed } from '../lib/feed-crypto.ts';
import { parseFeed } from '../lib/parse-feed.ts';

const feed = (start, end, extra = '') => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:test-lesson',
  'DTSTART:' + start, 'DTEND:' + end, 'SUMMARY:Les', extra, 'END:VEVENT', 'END:VCALENDAR',
].filter(Boolean).join('\r\n');

test('feed URL encryption is bound to its owner and detects tampering', () => {
  const cipher = encryptFeed('https://example.com/private.ics', 'owner', 'test-secret');
  assert.equal(decryptFeed(cipher, 'owner', 'test-secret'), 'https://example.com/private.ics');
  assert.throws(() => decryptFeed(cipher, 'another-owner', 'test-secret'));
  assert.throws(() => decryptFeed(cipher, 'owner', 'wrong-secret'));
});

test('floating lesson times stay local and UTC uses Amsterdam winter/summer time', () => {
  assert.equal(parseFeed(feed('20261127T084000','20261127T093000'), 'feed', 'school')[0].start, '08:40');
  assert.equal(parseFeed(feed('20261127T074000Z','20261127T083000Z'), 'feed', 'school')[0].start, '08:40');
  assert.equal(parseFeed(feed('20260627T064000Z','20260627T073000Z'), 'feed', 'school')[0].start, '08:40');
});
test('lesson identifiers survive rescheduling and cancelled lessons are removed', () => {
  assert.equal(parseFeed(feed('20261127T084000','20261127T093000'), 'feed', 'school')[0].id,
    parseFeed(feed('20261127T094000','20261127T103000'), 'feed', 'school')[0].id);
  assert.deepEqual(parseFeed(feed('20261127T084000','20261127T093000','STATUS:CANCELLED'), 'feed', 'school'), []);
});
