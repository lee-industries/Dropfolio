import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookingFor, validateLookingFor, dropMembership } from '../src/lib/drop-profile';
import { validateOnboarding } from '../src/lib/onboarding';

test('collecting note defaults safely and validates freeform text at the server boundary', () => {
  assert.equal(lookingFor({}), '');
  assert.equal(lookingFor({ looking_for: 'Amen Thompson' }), 'Amen Thompson');
  assert.equal(validateLookingFor('  Amen Thompson  '), 'Amen Thompson');
  assert.equal(validateLookingFor(''), '');
  assert.throws(() => validateLookingFor('x'.repeat(161)));
  assert.throws(() => validateLookingFor({ tier: 'paid' }));
  assert.equal(validateLookingFor('Rookies\nPrizm parallels'), 'Rookies Prizm parallels');
  assert.equal(validateLookingFor('x'.repeat(160)).length, 160);
  assert.throws(() => validateLookingFor('Bad\u0000note'));
  assert.equal(lookingFor({ favorite_player: 'Amen Thompson' }), 'Amen Thompson');
  assert.equal(lookingFor({ looking_for: '', favorite_player: 'Amen Thompson' }), '');
  assert.equal(lookingFor({ looking_for: 'Rookies', favorite_player: 'Amen Thompson' }), 'Rookies');
});
test('membership starts at Rookie with zero received drops', () => {
  assert.deepEqual(dropMembership(), { tier: 'Rookie', dropsReceived: 0 });
});
test('collecting note is optional for existing onboarding submissions and cannot set billing or drop count', () => {
  const data = { firstName: 'Collector', lastName: '', primary_team: 'nfl:hou', secondary_team: 'nba:hou' };
  assert.equal(validateOnboarding(data).lookingFor, '');
  assert.equal(validateOnboarding({ ...data, lookingFor: 'Amen Thompson' }).lookingFor, 'Amen Thompson');
  assert.throws(() => validateOnboarding({ ...data, dropsReceived: 99 }));
  assert.throws(() => validateOnboarding({ ...data, tier: 'paid' }));
});
