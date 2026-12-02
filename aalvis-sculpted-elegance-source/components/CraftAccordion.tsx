'use client';
import {useState} from 'react';
import {Plus,Minus} from 'lucide-react';
import {useTranslations} from 'next-intl';
export function CraftAccordion(){
  const [active,setActive]=useState<number|null>(0); const t=useTranslations();
  return <div className="craft-accordion">{[1,2,3].map(i=><div className={`craft-row ${active===i-1?'active':''}`} key={i}>
    <button onClick={()=>setActive(active===i-1?null:i-1)} aria-expanded={active===i-1} aria-controls={`craft-panel-${i}`}><span className="craft-row-num">0{i}</span><span className="craft-row-title">{t(`craft_step${i}`)}</span>{active===i-1?<Minus size={16}/>:<Plus size={16}/>}</button>
    <div id={`craft-panel-${i}`} className="craft-row-panel" hidden={active!==i-1}><p>{t(`craft_step${i}_body`)}</p></div>
  </div>)}</div>;
}
