'use client';

import {useEffect,useRef} from 'react';
import {useGame} from '../runtime/game-context';
import {readBefore} from '../core/bellhaven.js';
import {waterCast,diveScene} from './bellhaven-water';

export const morskayaArt=(campaign:any)=>readBefore(campaign,'shore')
 ?'/art/morskaya-shore.png':'/art/morskaya-depths.png';

export function BellhavenDive({duration}:{duration:number}){
 const {campaign}=useGame();
 return <WaterFilm duration={duration} art={morskayaArt(campaign)} kind="morskaya_depths"/>;
}

export function WaterCast({frame}:{frame:{presentation:string;duration:number}}){
 return <WaterFilm duration={frame.duration} kind={frame.presentation}/>;
}

function WaterFilm({kind,duration,art}:{kind:string;duration:number;art?:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,c=canvas?.getContext('2d');
  if(!canvas||!c)return;
  const image=art?new Image():null;
  if(image&&art)image.src=art;
  const shore=art?.endsWith('shore.png')??false;
  let w=0,h=0,raf=0;
  const resize=()=>{
   w=canvas.clientWidth;h=canvas.clientHeight;
   const dpr=Math.min(devicePixelRatio,1.75,Math.sqrt(3200000/Math.max(1,w*h)));
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   c.setTransform(dpr,0,0,dpr,0,0);
  };
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const eddy=Array.from(canvas.parentElement?.dataset.actorId??'').reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
  const start=performance.now();
  const tick=(now:number)=>{
   const p=Math.min(1,Math.max(0,(now-start)/duration));
   c.clearRect(0,0,w,h);
   if(w&&h){
    if(image){
     canvas.style.opacity=String(Math.min(1,p/.1,(1-p)/.16));
     diveScene(c,w,h,p,image,shore);
    }else waterCast(c,w,h,p,kind==='morskaya_bubble',eddy);
   }
   if(p<1)raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(raf);observer.disconnect();};
 },[kind,duration,art]);
 return <canvas aria-hidden="true" ref={ref} data-morskaya={kind} data-illustration={art}
   className={art?'bellhaven-dive':'bellhaven-water-cast'}/>;
}
