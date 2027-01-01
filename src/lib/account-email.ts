export type EmailAccount = {
  primaryEmailAddressId?: string | null;
  emailAddresses?: ReadonlyArray<{ id: string; emailAddress: string; verification?: { status: string } | null }>;
};
export function verifiedPrimaryEmail(user: EmailAccount): string | null {
  const email = user.emailAddresses?.find(address => address.id === user.primaryEmailAddressId);
  return email?.verification?.status === 'verified' && email.emailAddress.trim() ? email.emailAddress : null;
}
