'use client';
import {useState} from 'react';
import {Plus,Minus} from 'lucide-react';
import {useTranslations} from 'next-intl';

export type CraftStep = {number: string; title: string; copy: string};

/**
 * Accordion used by the process section. Steps can be supplied (the company
 * process) or fall back to the translated craft copy when none are given.
 */
export function CraftAccordion({steps}:{steps?: CraftStep[]}){
  const [active,setActive]=useState<number|null>(0); const t=useTranslations();
  const items:CraftStep[] = steps ?? [1,2,3].map((i)=>({number:`0${i}`,title:t(`craft_step${i}`),copy:t(`craft_step${i}_body`)}));
  return <div className="craft-accordion">{items.map((item,i)=><div className={`craft-row ${active===i?'active':''}`} key={item.number}>
    <button onClick={()=>setActive(active===i?null:i)} aria-expanded={active===i} aria-controls={`craft-panel-${i}`}><span className="craft-row-num">{item.number}</span><span className="craft-row-title">{item.title}</span>{active===i?<Minus size={16}/>:<Plus size={16}/>}</button>
    <div id={`craft-panel-${i}`} className="craft-row-panel" hidden={active!==i}><p>{item.copy}</p></div>
  </div>)}</div>;
}
