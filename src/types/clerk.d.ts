import type { UserMetadata } from '@/lib/user-preferences';
export {};
declare global {
  interface UserPublicMetadata extends Partial<UserMetadata> {}
}
