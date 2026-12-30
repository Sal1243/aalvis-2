import {headers} from 'next/headers';
import {routing} from '@/i18n/routing';
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) { try { return new URL(process.env.NEXT_PUBLIC_SITE_URL).origin; } catch {} }
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.includes('localhost') ? 'http':'https');
  return `${proto}://${host}`;
}
export async function alternateMetadata(locale:string, path='') {
  const origin=await siteOrigin();
  return {metadataBase:new URL(origin), alternates:{canonical:`/${locale}${path}`,languages:Object.fromEntries([...routing.locales.map(l=>[l,`/${l}${path}`]),['x-default',`/en${path}`]])}};
}
