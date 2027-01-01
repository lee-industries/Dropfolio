import 'server-only';
import Stripe from 'stripe';
import { clerkClient } from '@clerk/nextjs/server';
import { createBillingService } from '@/lib/billing-service';
export const bronzePriceId = () => process.env.STRIPE_BRONZE_PRICE_ID || 'price_1UsueKFbWecGDNdYVOEWpPhR';
export function billingStripe() { if (!process.env.STRIPE_SECRET_KEY) throw Error('Stripe is not configured.'); return new Stripe(process.env.STRIPE_SECRET_KEY,{timeout:15000,maxNetworkRetries:1}); }
async function service(){return createBillingService(billingStripe(),(await clerkClient()).users,bronzePriceId());}
export async function bronzePrice(){return (await service()).bronzePrice();}
export async function customerFor(userId:string){return (await service()).customerFor(userId);}
export async function syncMembership(userId:string,customerId?:string){return (await service()).syncMembership(userId,customerId);}
export async function createBronzeCheckout(userId:string,origin:string,input:unknown){return (await service()).createBronzeCheckout(userId,origin,input);}
export async function resolveCheckout(userId:string,sessionId:string){return (await service()).resolveCheckout(userId,sessionId);}
