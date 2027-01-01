import { CLUB_TERMS } from '@/content/club-terms';
export function ClubTermsCheckbox({checked,onChange,disabled=false}:{checked?:boolean;onChange?:(accepted:boolean)=>void;disabled?:boolean}) {
 return <label className="club-terms-consent"><input type="checkbox" name="termsAccepted" value="true" required disabled={disabled} checked={checked} onChange={onChange?event=>onChange(event.target.checked):undefined}/><span>I agree to the <a href={CLUB_TERMS.href} target="_blank" rel="noopener noreferrer">Collector’s Club Terms and Conditions <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>.</span><input type="hidden" name="termsVersion" value={CLUB_TERMS.version}/></label>;
}
