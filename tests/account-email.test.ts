import test from 'node:test';
import assert from 'node:assert/strict';
import { verifiedPrimaryEmail } from '../src/lib/account-email';
import { hasCompletedOnboarding } from '../src/lib/onboarding';
const profile={privateMetadata:{onboarding_completed:true,bandwagon_tokens:0},publicMetadata:{primary_team:'nfl:hou',secondary_team:'nba:hou'}};
const verified={id:'email_verified',emailAddress:'collector@example.com',verification:{status:'verified'}};
test('email comes from a verified primary Clerk record; missing, unverified and secondary-only addresses are not accepted',()=>{
 assert.equal(verifiedPrimaryEmail({}),null);
 assert.equal(verifiedPrimaryEmail({primaryEmailAddressId:verified.id,emailAddresses:[verified]}),verified.emailAddress);
 for(const state of ['unverified','failed','expired'])assert.equal(verifiedPrimaryEmail({primaryEmailAddressId:verified.id,emailAddresses:[{...verified,verification:{status:state}}]}),null);
 assert.equal(verifiedPrimaryEmail({primaryEmailAddressId:'missing',emailAddresses:[verified]}),null);
 assert.equal(verifiedPrimaryEmail({primaryEmailAddressId:verified.id,emailAddresses:[{...verified,verification:null}]}),null);
 assert.equal(verifiedPrimaryEmail({primaryEmailAddressId:verified.id,emailAddresses:[{...verified,emailAddress:' '}]}),null);
});
test('completed profiles also require verified email, without altering preferences or token balances',()=>{
 const user={...profile,primaryEmailAddressId:verified.id,emailAddresses:[verified]};const before=structuredClone(user);
 assert.equal(hasCompletedOnboarding(user),true);assert.deepEqual(user,before);
 assert.equal(hasCompletedOnboarding(profile),false);
 assert.equal(hasCompletedOnboarding({...user,emailAddresses:[{...verified,verification:{status:'unverified'}}]}),false);
 assert.equal(hasCompletedOnboarding({...user,primaryEmailAddressId:null}),false);
});
