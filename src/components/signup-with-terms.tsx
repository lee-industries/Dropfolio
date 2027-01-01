'use client';
import { SignUp, useUser } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ClubTermsCheckbox } from './club-terms-checkbox';
export function SignupWithTerms(){
 const {isLoaded}=useUser();
 const [accepted,setAccepted]=useState(false),path=usePathname();
 // Let Clerk finish email verification and OAuth callbacks. Onboarding separately
 // records authenticated acceptance before the account can complete setup.
 if(path.replace(/\/$/,'')!=='/sign-up')return <SignUp/>;
 return <div className="signup-with-terms"><section className="profile-panel"><p>Rookie accounts are free. Bronze subscriptions require a separate checkout.</p><ClubTermsCheckbox checked={accepted} onChange={setAccepted} disabled={!isLoaded}/>{!isLoaded&&<p className="fine" role="status">Loading secure signup…</p>}</section><div inert={!accepted} className={accepted?'':'signup-waiting-consent'}><SignUp/></div></div>;
}
