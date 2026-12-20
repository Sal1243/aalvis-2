'use client';
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {ArrowUpRight, Menu, X} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {LanguageSwitcher} from './LanguageSwitcher';
import type {Locale} from '@/i18n/routing';

export function Logo({locale,light=false}:{locale:Locale;light?:boolean}){
  const t=useTranslations();
  return <Link href={`/${locale}`} className={`logo ${light?'logo-light':''}`} aria-label={`AALVIS — ${t('nav_home')}`}><span>AALVIS</span><small>{t('brandsub')}</small></Link>;
}
export function Header({locale}:{locale:Locale}) {
  const t=useTranslations(); const [scrolled,setScrolled]=useState(false), [menu,setMenu]=useState(false);
  const pathname=usePathname();
  // Global Presence no longer has its own page or menu item — it lives inside Our Story.
  const sections=[
    {key:'nav_home',id:'home',label:t('nav_home')},
    {key:'nav_collections',id:'collections',label:'What We Do'},
    {key:'nav_signature',id:'signature',label:t('nav_signature')},
    {key:'nav_story',id:'story',label:'About Us'},
    {key:'nav_craft',id:'craft',label:'Services'},
    {key:'nav_gallery',id:'campaign',label:t('nav_gallery')}
  ] as const;
  const mobileItems=[
    ...sections.map((section)=>({key:section.key,label:section.label,href:`/${locale}/#${section.id}`})),
    {key:'nav_contact',label:'Contact Us',href:`/${locale}/#enquiry`}
  ];
  useEffect(()=>{
    const fn=()=>setScrolled(window.scrollY>28);fn();window.addEventListener('scroll',fn,{passive:true});
    return ()=>window.removeEventListener('scroll',fn);
  },[]);
  useEffect(()=>{
    const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};
    document.addEventListener('keydown',fn); document.body.classList.toggle('menu-is-open',menu);
    return ()=>{document.removeEventListener('keydown',fn);document.body.classList.remove('menu-is-open')};
  },[menu]);
  useEffect(()=>{setMenu(false)},[pathname]);
  return <>
    <header className={`site-header ${scrolled?'is-scrolled':''} ${menu?'is-menu-open':''} `}>
      <div className="header-inner">
        <Logo locale={locale}/>
        <nav className="desktop-nav" aria-label={t('foot_nav')}>
          {sections.map((section)=><Link href={`/${locale}/#${section.id}`} key={section.key}>{section.label}</Link>)}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher locale={locale}/>
          <Link className="nav-contact" href={`/${locale}/#enquiry`}><span>Contact Us</span><ArrowUpRight size={14}/></Link>
          <button className="menu-toggle" onClick={()=>setMenu(!menu)} aria-label={menu?t('close_menu'):t('open_menu')} aria-expanded={menu} aria-controls="mobile-navigation">{menu?<X size={25} strokeWidth={1.3}/>:<Menu size={26} strokeWidth={1.25}/>}</button>
        </div>
      </div>
    </header>
    <div id="mobile-navigation" className={`mobile-nav ${menu?'open':''}`} aria-hidden={!menu} inert={!menu}>
      <span className="mobile-nav-kicker">AALVIS / {t('tagline')}</span>
      <nav aria-label={t('foot_nav')}>{mobileItems.map((item,i)=><Link key={item.key} onClick={()=>setMenu(false)} href={item.href}><small>0{i+1}</small>{item.label}<ArrowUpRight size={19}/></Link>)}</nav>
      <div className="mobile-nav-footer"><span>{t('concept_badge')}</span><LanguageSwitcher locale={locale}/></div>
    </div>
  </>;
}
