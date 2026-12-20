'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
export function MotionSystem(){
  const pathname=usePathname();
  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let disposed=false; let cleanup:undefined|(()=>void);
    const buttons=[...document.querySelectorAll<HTMLElement>('.button')];
    const pointerHandlers=buttons.map(button=>{
      const move=(e:PointerEvent)=>{if(e.pointerType!=='mouse')return;const r=button.getBoundingClientRect();button.style.setProperty('--mx',`${(e.clientX-r.left-r.width/2)*.08}px`);button.style.setProperty('--my',`${(e.clientY-r.top-r.height/2)*.08}px`);};
      const leave=()=>{button.style.removeProperty('--mx');button.style.removeProperty('--my');};
      button.addEventListener('pointermove',move);button.addEventListener('pointerleave',leave);
      return ()=>{button.removeEventListener('pointermove',move);button.removeEventListener('pointerleave',leave);leave()};
    });
    (async()=>{
      const {gsap}=await import('gsap'); const {ScrollTrigger}=await import('gsap/ScrollTrigger');
      if(disposed)return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx=gsap.context(()=>{
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el)=>{
          gsap.from(el,{y:35,opacity:0,duration:1.05,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 91%',once:true}});
        });
        const mm=gsap.matchMedia();
        mm.add('(min-width: 950px)',()=>{
          gsap.utils.toArray<HTMLElement>('[data-parallax-image]').forEach((el)=>{
            gsap.fromTo(el,{yPercent:-5},{yPercent:5,ease:'none',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
          });
          const section=document.querySelector<HTMLElement>('[data-campaign-stage]');
          const track=document.querySelector<HTMLElement>('[data-campaign-track]');
          const windowEl=document.querySelector<HTMLElement>('[data-campaign-window]');
          if(section&&track&&windowEl){
            windowEl.classList.add('is-pinned');
            const travel=()=>Math.max(0,track.scrollWidth-windowEl.clientWidth);
            const tween=gsap.to(track,{x:()=>-travel(),ease:'none',scrollTrigger:{id:'campaign',trigger:section,start:'top top',end:()=>`+=${Math.max(travel(),1)}`,pin:true,scrub:.7,invalidateOnRefresh:true}});
            const go=(e:Event)=>{const detail=(e as CustomEvent<number>).detail; const st=tween.scrollTrigger; if(st){window.scrollTo({top:st.start+(st.end-st.start)*Math.max(0,Math.min(1,detail)),behavior:'smooth'});}};
            window.addEventListener('aalvis:campaign-go',go);
            return ()=>{window.removeEventListener('aalvis:campaign-go',go);windowEl.classList.remove('is-pinned');};
          }
        });
      });
      cleanup=()=>ctx.revert();
    })();
    return ()=>{disposed=true;cleanup?.();pointerHandlers.forEach(fn=>fn());};
  },[pathname]);
  return null;
}
