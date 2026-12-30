import Link from 'next/link';
import promotion from '@/content/promotion-settings.json';
import { TeamBadge } from './team-badge';
import { teamName } from '@/lib/teams';
import type { UserMetadata } from '@/lib/user-preferences';
import { LAUNCH_DATE } from '@/lib/coming-soon';

type SignupState = 'guest' | 'incomplete' | 'complete';
export function ComingSoonView({ state, artwork = null, favorites = null }: { state: SignupState; artwork?: string | null; favorites?: UserMetadata | null }) {
  const hasFavorites = Boolean(favorites?.primary_team && favorites?.secondary_team);
  return <main className="launch-page">
    <section className="launch-hero" aria-labelledby="launch-title">
      <div className="launch-copy"><p className="eyebrow">Dropfolio / Monthly sports-card drops</p><p className="launch-date"><span aria-hidden="true" />Official launch · <time dateTime={LAUNCH_DATE.dateTime}>{LAUNCH_DATE.label}</time></p><h1 id="launch-title">Your team.<br /><span>Your monthly drop.</span></h1><p className="launch-lead">3 cards. Every month. One flat monthly fee.</p><p className="launch-description">Monthly subscriptions launch February 1. Save your favorite teams now. Choose your subscription at launch and let your collection grow, one drop at a time.</p>
        {state !== 'guest' && hasFavorites && favorites ? <section className="launch-favorites" aria-labelledby="launch-favorites-title"><div className="launch-favorites-heading"><h2 id="launch-favorites-title">Your favorite teams</h2><Link className="button ghost" href="/onboarding/teams" aria-label="Edit favorite teams">Edit <span aria-hidden="true">↗</span></Link></div><div className="launch-favorite-teams">{(['primary', 'secondary'] as const).map(slot => <div className="launch-favorite-team" key={slot}><TeamBadge id={favorites[`${slot}_team`]} preference={slot === 'primary' ? 'Primary' : 'Secondary'} /><div><span>{slot === 'primary' ? 'Primary' : 'Secondary'}</span><strong>{teamName(favorites[`${slot}_team`])}</strong></div></div>)}</div>{state === 'incomplete' && <Link className="launch-finish-profile" href="/onboarding">Finish your collector profile →</Link>}</section> : <div className="launch-signup"><Link className="button" href={state === 'guest' ? '/sign-up' : '/onboarding'}>{state === 'guest' ? 'Create your collector profile' : 'Set your favorite teams'} <span aria-hidden="true">↗</span></Link>{state === 'guest' ? <p>Free to create. Ready for launch. <Link href="/sign-in">Already a member? Sign in</Link></p> : <p>Pick your teams now. Make your first drop personal.</p>}</div>}

      </div>
      <div className={`launch-art ${artwork ? 'has-image' : ''}`}>
        {artwork ? <img className="launch-custom-art" src={artwork} alt="Dropfolio sports cards launch artwork" fetchPriority="high" /> : <div className="launch-brand-art"><span className="launch-art-kicker">YOUR TEAM. YOUR NEXT DROP.</span><img src="/brand/dropfolio-profile.jpg" width={256} height={256} alt="Dropfolio Sports Cards" fetchPriority="high" /><span className="launch-art-date">FEB <strong>01</strong><span>2027</span></span></div>}
        <span className="launch-art-caption">OFFICIAL LAUNCH · FEBRUARY 1, 2027</span>
      </div>
    </section>
    <section className="launch-how" aria-labelledby="launch-how-title">
      <div className="launch-how-heading"><p className="eyebrow">How your monthly drop works · starting at launch</p><h2 id="launch-how-title">Pick your team. We handle the drop.</h2></div>
      <ol className="launch-steps">
        <li><span className="launch-step-number" aria-hidden="true">01</span><div><h3>Your team. Your subscription.</h3><p>Save your favorite NFL or NBA team now. Choose your monthly subscription when Dropfolio launches.</p></div></li>
        <li><span className="launch-step-number" aria-hidden="true">02</span><div><h3>We find your three cards.</h3><p>We find and obtain the cards, then build a custom three-card set around your favorite team and subscription.</p></div></li>
        <li><span className="launch-step-number" aria-hidden="true">03</span><div><h3>Three cards, mailed monthly.</h3><p>We pack and ship your set for free. You get three cards in the mail each month for one flat monthly fee.</p></div></li>
      </ol>
      <div className="launch-minimums"><h3>Guaranteed card minimums.</h3><ul aria-label="Card features covered by subscription minimums"><li>Team rookies</li><li>Signatures</li><li>Jersey patches</li><li>Serial-numbered cards</li></ul><p>Minimums depend on your subscription. Full details at launch.</p></div>
      <p className="launch-how-summary"><strong>3 cards per drop.</strong> Custom-selected for your team. Free shipping, every month.</p>
    </section>
    <section className="launch-whatnot" aria-labelledby="launch-whatnot-title"><div><p className="eyebrow">Until then, catch the live table</p><h2 id="launch-whatnot-title">Live drops. $1 starts.</h2><p>While you wait for the February 1 launch, join our Whatnot live auctions with starting bids of $1.</p><span className="launch-stream-time">{promotion.streamSchedule}</span></div><div className="launch-auction-cta"><div className="launch-starting-bid"><strong>${promotion.startingBid}</strong><span>AUCTIONS START HERE<small>Starting bids · final prices vary</small></span></div><a className="button" href={promotion.whatnotUrl} target="_blank" rel="noopener noreferrer">Catch us on Whatnot <span aria-hidden="true">↗</span></a></div></section>
    <p className="launch-bottom-note">Football. Basketball. Baseball. Always sports cards.</p>
  </main>;
}
