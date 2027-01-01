import { CONTACT } from '@/content/contact';
export function SupportContact() {
  return <p className="fine support-contact">Need help with an order, your account, or billing? <a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a></p>;
}
