'use client';
import {useEffect, useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
export function Preloader(){
  const [show,setShow]=useState(false); const reduced=useReducedMotion();
  useEffect(()=>{
    if(reduced || sessionStorage.getItem('aalvis:intro')) return;
    setShow(true); sessionStorage.setItem('aalvis:intro','seen');
    const timer=setTimeout(()=>setShow(false),800);return()=>clearTimeout(timer);
  },[reduced]);
  return <AnimatePresence>{show && <motion.div className="preloader" aria-hidden="true" initial={{opacity:1}} exit={{opacity:0,transition:{duration:.65}}}>
    <div className="preloader-mark">AALVIS</div><span>SCULPTED ELEGANCE</span><div className="preloader-line"><i/></div>
  </motion.div>}</AnimatePresence>;
}
