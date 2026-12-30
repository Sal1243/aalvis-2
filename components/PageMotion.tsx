'use client';
import {motion,useReducedMotion} from 'motion/react';
export function PageMotion({children}:{children:React.ReactNode}){
  const reduce=useReducedMotion();
  return <motion.div initial={reduce?false:{opacity:0.65}} animate={{opacity:1}} transition={{duration:.55,ease:[.22,1,.36,1]}}>{children}</motion.div>;
}
