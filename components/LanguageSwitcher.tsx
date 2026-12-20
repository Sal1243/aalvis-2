'use client';
import {useEffect, useRef, useState} from 'react';
import {ChevronDown, Globe2} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {usePathname, useRouter} from '@/i18n/navigation';
import {languages, type Locale} from '@/i18n/routing';

export function LanguageSwitcher({locale,footer=false}:{locale:Locale;footer?:boolean}) {
  const [open,setOpen]=useState(false); const ref=useRef<HTMLDivElement>(null);
  const router=useRouter(), path=usePathname(), t=useTranslations();
  useEffect(()=>{
    function click(e:MouseEvent){if(!ref.current?.contains(e.target as Node)) setOpen(false);}
    function key(e:KeyboardEvent){if(e.key==='Escape') setOpen(false);}
    document.addEventListener('click',click); document.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('click',click);document.removeEventListener('keydown',key);};
  },[]);
  function change(code:Locale){
    setOpen(false);
    const suffix=typeof window!=='undefined' ? window.location.search + window.location.hash : '';
    router.replace((path + suffix) as never,{locale:code});
  }
  return <div ref={ref} className={`language ${footer?'language-footer':''}`}>
    <button className="language-button" onClick={()=>setOpen(v=>!v)} aria-label={t('language_label')} aria-haspopup="menu" aria-expanded={open}>
      <Globe2 size={15} strokeWidth={1.3}/><span>{locale.toUpperCase()}</span><ChevronDown size={12} className={open?'rotate':''}/>
    </button>
    {open && <div className="language-menu" role="menu">
      {languages.map(l=><button key={l.code} role="menuitem" onClick={()=>change(l.code)} className={locale===l.code?'active':''}><span>{l.name}</span><span>{l.code===locale?'✓':''}</span></button>)}
    </div>}
  </div>;
}
