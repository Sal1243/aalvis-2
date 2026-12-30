'use client';
import {useEffect,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {ArrowUpRight, MessageCircle} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {languages,type Locale} from '@/i18n/routing';
import {enquirySchema} from '@/lib/validation';
import {whatsappHref} from '@/lib/content';
import type {PresentedCollection,PresentedPiece} from '@/lib/presentation';

type FormData={name:string;email:string;phone:string;country:string;language:Locale;collection:string;piece:string;message:string;website:string};
export function EnquiryForm({collections,pieces,locale,number,deliveryReady}:{collections:PresentedCollection[];pieces:PresentedPiece[];locale:Locale;number:string;deliveryReady:boolean}){
  const t=useTranslations(), params=useSearchParams();
  const [data,setData]=useState<FormData>({name:'',email:'',phone:'',country:'',language:locale,collection:'',piece:'',message:'',website:''});
  const [errors,setErrors]=useState<Record<string,string>>({}); const [status,setStatus]=useState<'idle'|'sending'|'sent'|'demo'|'error'>('idle');
  useEffect(()=>{
    const piece=pieces.find(p=>p.slug===params.get('piece')); const collection=collections.find(c=>c.slug===params.get('collection'));
    setData(d=>({...d,language:locale,collection:collection?.title || '',piece:piece?.name||''}));
  },[params,locale,pieces,collections]);
  const set=(key:keyof FormData,value:string)=>{setData(d=>({...d,[key]:value}));setErrors(e=>({...e,[key]:''}));};
  async function submit(e:React.FormEvent){
    e.preventDefault(); setStatus('idle');
    const result=enquirySchema.safeParse(data);
    if(!result.success){
      const fields=result.error.flatten().fieldErrors;const next:Record<string,string>={};
      if(fields.name)next.name=t('e_name');if(fields.email)next.email=t('e_email');if(fields.message)next.message=t('e_msg');
      for(const key of Object.keys(fields)) if(!next[key])next[key]=t('e_generic');
      setErrors(next); return;
    }
    setStatus('sending');
    try {
      const res=await fetch('/api/enquiry',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(result.data)});
      const resultJson=await res.json();
      if(!res.ok || !resultJson.ok){setStatus('error');return;}
      if(resultJson.delivered){setStatus('sent');setData({name:'',email:'',phone:'',country:'',language:locale,collection:'',piece:'',message:'',website:''});}
      else setStatus('demo');
    }catch{setStatus('error');}
  }
  const waMessage=data.piece ? `${t('wa_msg')} “${data.piece}”${data.collection?` (${data.collection})`:''}.` : data.collection ? `${t('wa_msg')} ${data.collection}.` : t('wa_general');
  const field=(key:keyof FormData,label:string,type='text',autoComplete?:string)=> <div className="form-field"><label htmlFor={`field-${key}`}>{label}</label><input id={`field-${key}`} type={type} value={data[key]} required={key==='name'||key==='email'} autoComplete={autoComplete} onChange={e=>set(key,e.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key]?`error-${key}`:undefined} maxLength={key==='email'?254:key==='name'?120:key==='phone'?40:100}/>{errors[key]&&<span className="field-error" id={`error-${key}`}>{errors[key]}</span>}</div>;
  return <div className="enquiry-grid">
    <div className="enquiry-aside" data-reveal>
      <p className="enquiry-intro">{t('enq_p')}</p>
      <div className="contact-rule"/>
      <div className="whatsapp-line"><span className="whatsapp-icon"><MessageCircle size={20} strokeWidth={1.3}/></span><div><h3>{t('wa_t')}</h3><p>{t('wa_p')}</p><a href={whatsappHref(number,waMessage)} target="_blank" rel="noopener noreferrer" className="light-link">{t('wa_btn')} <ArrowUpRight size={15}/></a></div></div>
      {!number && <p className="demo-note">{t('wa_demo')}</p>}
      <div className="enquiry-seal" aria-hidden="true"><span>A</span><small>AALVIS · ART OF FORM</small></div>
    </div>
    <form className="enquiry-form" onSubmit={submit} noValidate>
      {!deliveryReady&&<p className="form-notice">{t('form_demo_notice')}</p>}
      <p className="required-hint">{t('required_hint')}</p>
      <div className="form-grid">
        {field('name',t('f_name'),'text','name')}{field('email',t('f_email'),'email','email')}
        {field('phone',t('f_phone'),'tel','tel')}{field('country',t('f_country'),'text','country-name')}
        <div className="form-field"><label htmlFor="field-language">{t('f_lang')}</label><select id="field-language" value={data.language} onChange={e=>set('language',e.target.value)}>{languages.map(l=><option value={l.code} key={l.code}>{l.name}</option>)}</select></div>
        <div className="form-field"><label htmlFor="field-collection">{t('f_coll')}</label><select id="field-collection" value={data.collection} onChange={e=>set('collection',e.target.value)}><option value="">{t('select_collection')}</option>{collections.map(c=><option value={c.title} key={c.slug}>{c.title}</option>)}</select></div>
        <div className="form-field form-span"><label htmlFor="field-piece">{t('f_piece')}</label><input id="field-piece" value={data.piece} onChange={e=>set('piece',e.target.value)} placeholder={t('selected_piece_placeholder')} maxLength={160}/>{errors.piece&&<span className="field-error">{errors.piece}</span>}</div>
        <div className="form-field form-span"><label htmlFor="field-message">{t('f_msg')}</label><textarea id="field-message" required rows={3} value={data.message} onChange={e=>set('message',e.target.value)} aria-invalid={!!errors.message} aria-describedby={errors.message?'error-message':undefined} maxLength={4000}/>{errors.message&&<span className="field-error" id="error-message">{errors.message}</span>}</div>
        <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" value={data.website} onChange={e=>set('website',e.target.value)}/></div>
      </div>
      {status==='demo'&&<p className="form-status success" role="status">{t('form_demo_success')}</p>}
      {status==='sent'&&<p className="form-status success" role="status">{t('form_success')}</p>}
      {status==='error'&&<p className="form-status error" role="alert">{t('form_fail')}</p>}
      <div className="form-footer"><p>{t('privacy_note')}</p><button type="submit" className="button button-light" disabled={status==='sending'}><span>{status==='sending'?t('sending'):t('f_send')}</span><ArrowUpRight size={16}/></button></div>
    </form>
  </div>;
}
