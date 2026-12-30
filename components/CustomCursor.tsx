'use client';
import {useEffect,useRef} from 'react';
export function CustomCursor(){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(window.matchMedia('(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)').matches) return;
    const el=ref.current;if(!el)return;
    const move=(event:MouseEvent)=>{el.style.left=`${event.clientX}px`;el.style.top=`${event.clientY}px`;el.style.transform='translate(-50%, -50%)';el.classList.add('is-visible');const target=event.target instanceof Element?event.target:null;el.classList.toggle('is-active',!!target?.closest('a,button,input,textarea,select'));};
    const leave=()=>el.classList.remove('is-visible');
    window.addEventListener('mousemove',move,{passive:true});document.addEventListener('mouseleave',leave);
    return()=>{window.removeEventListener('mousemove',move);document.removeEventListener('mouseleave',leave)};
  },[]);
  return <div ref={ref} className="custom-cursor" aria-hidden="true"/>;
}
