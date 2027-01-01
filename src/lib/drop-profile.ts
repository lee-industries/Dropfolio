export const LOOKING_FOR_LIMIT = 160;
export function lookingFor(metadata: Record<string, unknown>) {
  // An explicitly cleared note must not bring back the previous favorite-player value.
  const value = Object.hasOwn(metadata, 'looking_for') ? metadata.looking_for : metadata.favorite_player;
  return typeof value === 'string' ? value.slice(0, LOOKING_FOR_LIMIT) : '';
}
export function validateLookingFor(input: unknown) {
  if (typeof input !== 'string' || input.length > LOOKING_FOR_LIMIT || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input)) throw new Error(`Keep your collecting note to ${LOOKING_FOR_LIMIT} characters or fewer.`);
  return input.trim().replace(/\s+/g, ' ');
}
// Subscription and fulfillment adapters will replace these defaults when connected.
// Neither tier nor received count can be changed through profile forms.
export function dropMembership(metadata: Record<string, unknown> = {}) {
  return { tier: metadata.membership_tier === 'bronze' && metadata.stripe_subscription_status === 'active' ? 'Collector’s Club Bronze' : 'Rookie', dropsReceived: 0 };
}
