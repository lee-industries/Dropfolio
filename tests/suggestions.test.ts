import test from 'node:test';
import assert from 'node:assert/strict';
import { createSuggestionRecorder, readSuggestionCount, validateSuggestion } from '../src/lib/suggestions';

const input = { topic: 'Player', text: '  Amen Thompson  ', requestId: '713c353b-3ac0-423d-8a09-c52abb527283' };
const second = { ...input, requestId: '313c353b-3ac0-423d-8a09-c52abb527283' };

test('suggestions accept only bounded text, supported topics and a retry ID; clients cannot choose counts or users', () => {
  assert.equal(validateSuggestion(input).text, 'Amen Thompson');
  for (const invalid of [null, [], { ...input, text: ' ' }, { ...input, text: 'a'.repeat(301) }, { ...input, topic: 'Sport' }, { ...input, requestId: 'bad' }, { ...input, count: 99 }, { ...input, userId: 'another-user' }]) {
    assert.throws(() => validateSuggestion(invalid));
  }
});

test('missing and malformed counts read as zero without modifying metadata', () => {
  for (const value of [undefined, null, -1, 1.2, '12', Number.MAX_SAFE_INTEGER + 1]) assert.equal(readSuggestionCount({ suggestion_count: value }), 0);
  const metadata = { looking_for: 'Rockets' };
  assert.equal(readSuggestionCount(metadata), 0);
  assert.deepEqual(metadata, { looking_for: 'Rockets' });
  assert.equal(readSuggestionCount({ suggestion_count: 12 }), 12);
});

test('saved feedback and count persist, preserve unrelated fields and deduplicate response retries', async () => {
  let metadata: Record<string, unknown> = { onboarding_completed: true, bandwagon_tokens: 0, looking_for: 'Rockets' };
  const record = createSuggestionRecorder({ read: async () => structuredClone(metadata), merge: async (_, patch) => { metadata = { ...metadata, ...patch }; } });
  const data = validateSuggestion(input);
  assert.equal(await record('user-one', data), 1);
  assert.equal(await record('user-one', data), 1);
  assert.equal(await record('user-one', validateSuggestion(second)), 2);
  assert.equal(metadata.bandwagon_tokens, 0);
  assert.equal(metadata.looking_for, 'Rockets');
  assert.equal(metadata.onboarding_completed, true);
  assert.equal((metadata.latest_suggestion as { text: string }).text, 'Amen Thompson');
  assert.ok(!Number.isNaN(Date.parse((metadata.latest_suggestion as { submitted_at: string }).submitted_at)));
  // A fresh server instance reads the saved count instead of resetting it.
  const another = createSuggestionRecorder({ read: async () => structuredClone(metadata), merge: async (_, patch) => { metadata = { ...metadata, ...patch }; } });
  assert.equal(await another('user-one', validateSuggestion(second)), 2);
});

test('failed saves do not increment; queued same-user submissions retain both increments', async () => {
  let metadata: Record<string, unknown> = {}, fail = true;
  const record = createSuggestionRecorder({ read: async () => structuredClone(metadata), merge: async (_, patch) => { if (fail) throw new Error('Provider unavailable'); metadata = { ...metadata, ...patch }; } });
  await assert.rejects(record('user-one', validateSuggestion(input)));
  assert.deepEqual(metadata, {});
  fail = false;
  assert.deepEqual(await Promise.all([record('user-one', validateSuggestion(input)), record('user-one', validateSuggestion(second))]), [1, 2]);
  assert.equal(readSuggestionCount(metadata), 2);
});

test('users have independent counters and the metadata patch never touches public team preferences', async () => {
  const users = new Map<string, Record<string, unknown>>();
  const record = createSuggestionRecorder({ read: async id => users.get(id) ?? {}, merge: async (id, patch) => { assert.deepEqual(Object.keys(patch).sort(), ['latest_suggestion', 'suggestion_count']); users.set(id, patch); } });
  assert.deepEqual(await Promise.all([record('one', validateSuggestion(input)), record('two', validateSuggestion(input))]), [1, 1]);
});
