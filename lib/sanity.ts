import {cache} from 'react';

// Public, published Sanity data only. No write token is shipped to the browser.
const project = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
const usable = !!project && /^[a-z0-9-]+$/.test(project) && /^[a-z0-9_-]+$/i.test(dataset);
export async function sanityFetch<T>(query: string, params: Record<string,string> = {}): Promise<T | null> {
  if (!usable) return null;
  const url = new URL(`https://${project}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}`);
  url.searchParams.set('query', query);
  Object.entries(params).forEach(([k,v]) => url.searchParams.set(`$${k}`, JSON.stringify(v)));
  try {
    const res = await fetch(url, {next:{revalidate:60}, signal:AbortSignal.timeout(4500)});
    if (!res.ok) return null;
    const data = await res.json();
    return data.result ?? null;
  } catch { return null; }
}
export const getTranslationOverrides = cache(async (locale:string):Promise<Record<string,string>> => {
  // Only the field marked approved is read. Draft values are deliberately ignored.
  const entries = await sanityFetch<Array<{key?:string;approvedValue?:string}>>(
    '*[_type == "translation" && locale == $locale][0].entries[]{key, approvedValue}', {locale}
  );
  const result: Record<string,string> = {};
  for (const e of entries ?? []) if (e.key && typeof e.approvedValue === 'string' && e.approvedValue.trim()) result[e.key] = e.approvedValue;
  return result;
});
