import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeAiChatMessages } from '../src/lib/ai-chat-cache.ts';

const message = (index, extra = {}) => ({ _id: String(index).padStart(24, '0'), role: index % 2 ? 'assistant' : 'user', content: `Message ${index}`, createdAt: new Date(Date.UTC(2026, 11, 4, 0, 0, index)).toISOString(), ...extra });

test('a stale 100-message history page cannot erase the latest user and assistant replies', () => {
  const stale = Array.from({ length: 100 }, (_, index) => message(index));
  const sent = [message(100), message(101, { content: 'Your current balance is ₹1,250.' })];
  const immediately = mergeAiChatMessages(stale, sent);
  const afterRefresh = mergeAiChatMessages(immediately, stale);
  assert.equal(afterRefresh.length, 100);
  assert.deepEqual(afterRefresh.slice(-2), sent);
  assert.equal(afterRefresh.at(-1).content, 'Your current balance is ₹1,250.');
});

test('a history refresh updates existing workflow cards without duplicating a reply', () => {
  const pending = message(1, { steps: [{ id: 'step-1', status: 'pending' }] });
  const confirmed = { ...pending, steps: [{ id: 'step-1', status: 'confirmed', resultSummary: 'Bill saved' }] };
  const result = mergeAiChatMessages([message(0), pending], [message(0), confirmed]);
  assert.equal(result.length, 2);
  assert.equal(result.at(-1).steps[0].status, 'confirmed');
});

test('latest messages stay ordered deterministically when timestamps match', () => {
  const rows = Array.from({ length: 110 }, (_, index) => message(index, { createdAt: '2026-12-04T00:00:00.000Z' }));
  const result = mergeAiChatMessages([], rows.toReversed());
  assert.deepEqual(result.map(row => row._id), rows.slice(-100).map(row => row._id));
});
