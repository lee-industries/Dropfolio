export const SUGGESTION_LIMIT = 300;
export const SUGGESTION_TOPICS = ['Player', 'Team', 'Other'] as const;
export type SuggestionTopic = (typeof SUGGESTION_TOPICS)[number];
export type SuggestionInput = { topic: SuggestionTopic; text: string; requestId: string };

export function validateSuggestion(input: unknown): SuggestionInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Enter a suggestion.');
  const data = input as Record<string, unknown>;
  if (Object.keys(data).some(key => !['topic', 'text', 'requestId'].includes(key))) throw new Error('Unexpected suggestion field.');
  if (!SUGGESTION_TOPICS.includes(data.topic as SuggestionTopic)) throw new Error('Choose Player, Team, or Other.');
  if (typeof data.text !== 'string' || !data.text.trim() || data.text.length > SUGGESTION_LIMIT) throw new Error(`Enter a suggestion of 1–${SUGGESTION_LIMIT} characters.`);
  if (typeof data.requestId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.requestId)) throw new Error('Invalid submission. Please refresh and try again.');
  return { topic: data.topic as SuggestionTopic, text: data.text.trim(), requestId: data.requestId };
}

export function readSuggestionCount(metadata: Record<string, unknown>) {
  const count = metadata.suggestion_count;
  return typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

type MetadataStore = {
  read: (userId: string) => Promise<Record<string, unknown>>;
  merge: (userId: string, patch: Record<string, unknown>) => Promise<unknown>;
};

// Serializes writes for a user within this server instance. Clerk metadata has no
// atomic increment across Vercel instances; this is a lightweight engagement count.
export function createSuggestionRecorder(store: MetadataStore) {
  const pending = new Map<string, Promise<number>>();
  return async (userId: string, input: SuggestionInput) => {
    const previous = pending.get(userId) ?? Promise.resolve();
    const task = previous.catch(() => {}).then(async () => {
      const metadata = await store.read(userId);
      const latest = metadata.latest_suggestion as Record<string, unknown> | undefined;
      const count = readSuggestionCount(metadata);
      // A retry after a lost response should not count the same submission twice.
      if (latest?.request_id === input.requestId) return count;
      if (count === Number.MAX_SAFE_INTEGER) throw new Error('Suggestion counter limit reached.');
      await store.merge(userId, {
        suggestion_count: count + 1,
        latest_suggestion: { topic: input.topic, text: input.text, request_id: input.requestId, submitted_at: new Date().toISOString() },
      });
      return count + 1;
    });
    pending.set(userId, task);
    try { return await task; }
    finally { if (pending.get(userId) === task) pending.delete(userId); }
  };
}
