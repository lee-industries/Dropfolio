import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { CONTACT } from '@/content/contact';
export const metadata: Metadata = { title: 'Contact Dropfolio', description: 'Get in touch with Dropfolio for collecting questions, orders, and billing help.' };
export default function ContactPage() {
  return <><SiteHeader /><main className="profile-shell"><p className="eyebrow">Let’s talk cards</p><h1>Contact Dropfolio</h1><section className="profile-panel"><h2>Questions? Ideas? Say hello.</h2><p>For collecting questions, collaborations, or anything Dropfolio, email <a href={`mailto:${CONTACT.general}`}>{CONTACT.general}</a>.</p></section><section className="profile-panel"><h2>Order, account, or billing help</h2><p>Email <a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a>. For an order, include the email you checked out with and your order or receipt reference. Please don’t send payment-card details.</p><p>You can manage your subscription, update your payment method, and view invoices using <strong>Manage billing</strong> in your account menu.</p></section></main><SiteFooter /></>;
}
