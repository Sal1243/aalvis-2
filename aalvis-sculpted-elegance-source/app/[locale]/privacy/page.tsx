import {LegalPage} from '@/components/LegalPage';
import type {Locale} from '@/i18n/routing';
export default async function Page({params}:{params:Promise<{locale:Locale}>}){const {locale}=await params;return <LegalPage locale={locale} type="privacy"/>;}
