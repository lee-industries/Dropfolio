import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUB_TERMS } from '../src/content/club-terms';
import { validateEnrollment,validateTermsAcceptance } from '../src/lib/club-enrollment';
const enrollment={primary_team:'nfl:hou',secondary_team:'nba:hou',termsAccepted:true,termsVersion:CLUB_TERMS.version};
test('enrollment requires explicit current consent, valid distinct teams, and no injected status',()=>{
 assert.equal(validateEnrollment(enrollment).termsVersion,CLUB_TERMS.version);
 for(const patch of [{termsAccepted:false},{termsAccepted:'true'},{termsVersion:'old'},{primary_team:'Houston'},{secondary_team:'nfl:hou'},{membership_tier:'bronze'}])assert.throws(()=>validateEnrollment({...enrollment,...patch}));
 assert.throws(()=>validateTermsAcceptance({}));
});
