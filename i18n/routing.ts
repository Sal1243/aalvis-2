import {defineRouting} from 'next-intl/routing';
export const routing = defineRouting({locales: ['en', 'fr', 'de', 'es', 'it', 'pt', 'nl'], defaultLocale: 'en', localePrefix: 'always', localeCookie: false, localeDetection: false});
export type Locale = (typeof routing.locales)[number];
export const languages: {code: Locale; name: string}[] = [
  {code:'en',name:'English'}, {code:'fr',name:'Français'}, {code:'de',name:'Deutsch'}, {code:'es',name:'Español'}, {code:'it',name:'Italiano'}, {code:'pt',name:'Português'}, {code:'nl',name:'Nederlands'}
];
