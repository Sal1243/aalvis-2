import {hasLocale} from 'next-intl';
import {getRequestConfig} from 'next-intl/server';
import {routing} from './routing';
import {getTranslationOverrides} from '@/lib/sanity';
export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const english = (await import(`../messages/en.json`)).default;
  const translated = (await import(`../messages/${locale}.json`)).default;
  const approved = await getTranslationOverrides(locale);
  return {locale, messages: {...english, ...translated, ...approved}};
});
