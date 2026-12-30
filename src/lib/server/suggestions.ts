import 'server-only';
import { clerkClient } from '@clerk/nextjs/server';
import { createSuggestionRecorder } from '../suggestions';

export const recordSuggestion = createSuggestionRecorder({
  read: async userId => (await (await clerkClient()).users.getUser(userId)).privateMetadata,
  merge: async (userId, patch) => (await clerkClient()).users.updateUserMetadata(userId, { privateMetadata: patch }),
});
