'use client';
import {Canvas, useFrame} from '@react-three/fiber';
import {useRef} from 'react';
import * as THREE from 'three';
function Orb(){
  const group=useRef<THREE.Group>(null);
  useFrame((state)=>{
    if(!group.current) return;
    const scroll=Math.min(window.scrollY/window.innerHeight,1);
    group.current.rotation.x=0.35 + Math.sin(state.clock.elapsedTime*.25)*.12 + scroll*.35;
    group.current.rotation.y=state.clock.elapsedTime*.18 + state.pointer.x*.10 + scroll*.65;
    group.current.position.y=Math.sin(state.clock.elapsedTime*.7)*.05;
  });
  return <group ref={group}>
    <mesh rotation={[.35,.2,.45]}><torusGeometry args={[1.05,.026,16,120]}/><meshStandardMaterial color="#b18b5c" metalness={.83} roughness={.24}/></mesh>
    <mesh rotation={[1.2,.15,-.4]}><torusGeometry args={[.90,.018,16,120]}/><meshStandardMaterial color="#dfc9a1" metalness={.78} roughness={.28}/></mesh>
    <mesh rotation={[.7,1.1,.5]}><torusGeometry args={[.73,.012,16,120]}/><meshStandardMaterial color="#8d6d43" metalness={.83} roughness={.25}/></mesh>
    <mesh position={[.83,.56,.07]}><sphereGeometry args={[.045,16,16]}/><meshStandardMaterial color="#dec591" metalness={.8} roughness={.18}/></mesh>
  </group>;
}
export default function OrbitalScene(){
  return <Canvas aria-hidden="true" dpr={[1,1.4]} camera={{position:[0,0,4],fov:38}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}}>
    <ambientLight intensity={1.5}/><directionalLight position={[2,4,5]} intensity={4} color="#fff0d0"/><directionalLight position={[-3,-1,2]} intensity={2} color="#9d8055"/><Orb/>
  </Canvas>;
}
