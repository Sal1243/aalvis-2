'use client';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState} from 'react';
const Scene=dynamic(()=>import('./OrbitalScene'),{ssr:false});
export function HeroOrbital(){
  const [ready,setReady]=useState(false),[visible,setVisible]=useState(true);const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 767px)').matches) return;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
    if(!gl)return;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const id=window.setTimeout(()=>setReady(true),750);
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'150px'});
    if(ref.current)observer.observe(ref.current);
    return()=>{clearTimeout(id);observer.disconnect();};
  },[]);
  return <div ref={ref} className="hero-orbital" aria-hidden="true"><div className="orbital-fallback"/>{ready&&visible&&<Scene/>}</div>;
}
