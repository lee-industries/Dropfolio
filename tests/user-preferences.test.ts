import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPreferences, validatePreferencePatch } from '../src/lib/user-preferences';

test('missing preferences read as null without mutating or initializing metadata', () => {
  const metadata = { unrelated: 'preserve', primary_team: 'nba:hou' };
  assert.deepEqual(readPreferences(metadata), { primary_team: 'nba:hou', secondary_team: null });
  assert.deepEqual(metadata, { unrelated: 'preserve', primary_team: 'nba:hou' });
  assert.deepEqual(readPreferences({}), { primary_team: null, secondary_team: null });
});
test('existing team identifiers survive reads, including retired identifiers', () => {
  assert.deepEqual(readPreferences({ primary_team: 'legacy:team', secondary_team: 'nfl:hou' }), { primary_team: 'legacy:team', secondary_team: 'nfl:hou' });
});
test('updates accept only the two fields and stable registered identifiers or null', () => {
  assert.deepEqual(validatePreferencePatch({ primary_team: 'nba:hou' }), { primary_team: 'nba:hou' });
  assert.deepEqual(validatePreferencePatch({ secondary_team: null }), { secondary_team: null });
  assert.deepEqual(validatePreferencePatch({ primary_team: 'nfl:hou', secondary_team: 'mlb:hou' }), { primary_team: 'nfl:hou', secondary_team: 'mlb:hou' });
  for (const input of [null, [], {}, 'nba:hou', { userId: 'other' }, { primary_team: 'Houston Rockets' }, { primary_team: 'nba:fake' }, { secondary_team: 123 }, { primary_team: '' }, { primary_team: 'nba:hou', role: 'admin' }]) {
    assert.throws(() => validatePreferencePatch(input));
  }
});
test('clearing one preference does not add or reset the other', () => {
  const patch = validatePreferencePatch({ primary_team: null });
  assert.equal(Object.hasOwn(patch, 'secondary_team'), false);
  assert.deepEqual(readPreferences({ ...{ primary_team: 'nba:hou', secondary_team: 'nfl:hou' }, ...patch }), { primary_team: null, secondary_team: 'nfl:hou' });
});

import { TEAMS, filterTeams } from '../src/lib/teams';
import { onboardingState, validateOnboarding } from '../src/lib/onboarding';
test('team directory contains 32 NFL and 30 NBA teams with stable unique IDs', () => {
  assert.equal(TEAMS.filter(team => team.sport === 'nfl').length, 32);
  assert.equal(TEAMS.filter(team => team.sport === 'nba').length, 30);
  assert.equal(new Set(TEAMS.map(team => team.id)).size, 62);
});
test('picker filters by sport and searches city, nickname and abbreviation', () => {
  assert.deepEqual(filterTeams('nba', 'hou').map(team => team.id), ['nba:hou']);
  assert.deepEqual(filterTeams('nfl', 'texans').map(team => team.id), ['nfl:hou']);
  assert.equal(filterTeams('all', 'new york').length, 3);
  assert.equal(filterTeams('nba', 'not-a-team').length, 0);
  assert.equal(filterTeams('all', ' ').length, 62);
});
test('onboarding state no longer initializes or consumes legacy token data', () => {
  assert.deepEqual(onboardingState({}), { complete: false });
  const legacy = { onboarding_completed: true, bandwagon_tokens: 0 };
  assert.deepEqual(onboardingState(legacy), { complete: true });
  assert.equal(legacy.bandwagon_tokens, 0);
});
test('wizard validates profile and two distinct NFL/NBA choices and rejects token injection', () => {
  const data = { firstName: ' Dillon ', lastName: '', primary_team: 'nba:hou', secondary_team: 'nfl:hou' };
  assert.equal(validateOnboarding(data).firstName, 'Dillon');
  for (const patch of [{ firstName: ' ' }, { secondary_team: 'nba:hou' }, { primary_team: 'mlb:hou' }, { primary_team: null }, { bandwagon_tokens: 99 }, { onboarding_completed: true }, { userId: 'other' }]) assert.throws(() => validateOnboarding({ ...data, ...patch }));
});

import { hasCompletedOnboarding } from '../src/lib/onboarding';
test('access requires a completed wizard AND two valid distinct saved teams', () => {
  const valid = { primaryEmailAddressId: 'email_1', emailAddresses: [{ id: 'email_1', emailAddress: 'collector@example.com', verification: {status:'verified'} }], privateMetadata: { onboarding_completed: true }, publicMetadata: { primary_team: 'nba:hou', secondary_team: 'nfl:hou' } };
  assert.equal(hasCompletedOnboarding(valid), true);
  assert.equal(hasCompletedOnboarding({ ...valid, privateMetadata: {} }), false);
  assert.equal(hasCompletedOnboarding({ ...valid, privateMetadata: { onboarding_completed: 'true' } }), false);
  assert.equal(hasCompletedOnboarding({ ...valid, publicMetadata: {} }), false);
  assert.equal(hasCompletedOnboarding({ ...valid, publicMetadata: { primary_team: 'nba:hou' } }), false);
  assert.equal(hasCompletedOnboarding({ ...valid, publicMetadata: { primary_team: 'nba:hou', secondary_team: 'nba:hou' } }), false);
  assert.equal(hasCompletedOnboarding({ ...valid, publicMetadata: { primary_team: 'fake', secondary_team: 'nfl:hou' } }), false);
});

import { resumableTeamPreferences } from '../src/lib/onboarding';
test('incomplete saved profiles can resume without locking invalid or duplicate selections', () => {
  assert.deepEqual(resumableTeamPreferences({ primary_team: 'nba:hou', secondary_team: 'nba:hou' }), { primary_team: 'nba:hou', secondary_team: null });
  assert.deepEqual(resumableTeamPreferences({ primary_team: 'bad', secondary_team: 'nfl:hou' }), { primary_team: null, secondary_team: 'nfl:hou' });
  assert.deepEqual(resumableTeamPreferences({ primary_team: 'nba:hou', secondary_team: 'nfl:hou' }), { primary_team: 'nba:hou', secondary_team: 'nfl:hou' });
});

import { validateTeamChoices } from '../src/lib/onboarding';
test('prelaunch favorites accept only two distinct NFL/NBA IDs without token or completion changes', () => {
  const choices = { primary_team: 'nba:hou', secondary_team: 'nfl:hou' };
  assert.deepEqual(validateTeamChoices(choices), choices);
  for (const input of [null, [], {}, { ...choices, primary_team: 'mlb:hou' }, { ...choices, secondary_team: 'nba:hou' }, { ...choices, primary_team: null }, { ...choices, bandwagon_tokens: 99 }, { ...choices, onboarding_completed: true }, { ...choices, userId: 'another-user' }]) assert.throws(() => validateTeamChoices(input));
});

 test('collector usernames are optional and validated without accepting identity or email changes', () => {
 const data={firstName:'Collector',lastName:'',primary_team:'nba:hou',secondary_team:'nfl:hou'};
 assert.equal(validateOnboarding(data).username,undefined);
 assert.equal(validateOnboarding({...data,username:' card_fan23 '}).username,'card_fan23');
 assert.equal(validateOnboarding({...data,username:''}).username,'');
 for(const username of ['ab','x'.repeat(31),'has spaces','<script>',12,null]) assert.throws(()=>validateOnboarding({...data,username}));
 assert.throws(()=>validateOnboarding({...data,email:'other@example.com'}));
 });
