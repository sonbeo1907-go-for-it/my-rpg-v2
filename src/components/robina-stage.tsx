"use client";

import {useEffect,useId,useState,type CSSProperties} from 'react';
import styles from './robina-stage.module.css';

type StageScene={ownerId:string;background:string};

const EXIT_MS=1460;
const AUDIENCE=Array.from({length:2},(_,row)=>Array.from({length:row===0?25:21},(_,i)=>{
  const x=(i+(row===0?.16:.45))*(row===0?68:81)-25;
  const y=(row===0?731:827)-Math.abs(x-800)*.018+((i*19)%5)*6;
  return {x,y,row,scale:(row===0?.75:1.12)+(i%4)*.08,stick:row===0?i%4!==2:i%3===0,side:i%4<2?-1:1,delay:-(i%7)*.31,duration:2.4+(i%5)*.22,color:['#9fe9fb','#b9abfa','#f5aacd','#fed3a4'][(i+row)%4]};
})).flat();

function Curtain({id,side}:{id:string;side:'left'|'right'}){
  return <g transform={side==='right'?'translate(1600 0) scale(-1 1)':undefined}>
    <g className={styles.curtainPanel}>
      <path d="M-35-12H812C804 155 810 319 815 477S813 709 801 770C605 811 377 755 145 777L-35 798Z" fill={`url(#${id}-velvet)`}/>
      <path d="M-35 795C156 755 275 774 399 780S670 806 801 770" fill="none" stroke="#a27785" strokeWidth="3" opacity=".55"/>
      <path d="M18 0C-13 223 49 442 24 788M141 0C110 274 178 498 148 775M306 0C323 237 296 530 324 778M466 0C457 266 486 579 468 789M607 0C625 278 598 557 618 791M744 0C732 224 757 530 747 779" fill="none" stroke="#896183" strokeWidth="5" opacity=".19"/>
    </g>
  </g>;
}

function Spotlight({id,side}:{id:string;side:'left'|'right'}){
  return <g transform={side==='right'?'translate(1600 0) scale(-1 1)':undefined}>
    <g transform="rotate(-22 322 119)">
      <path d="M302 88h40v35h-40z" fill="#201b2f" stroke="#a67e97" strokeWidth="2"/>
      <path d="M298 119h48v10h-48z" fill="#40374d"/>
    </g>
    <g className={styles.lightLevel} data-stage-light={side}>
      <g className={side==='left'?styles.blueLight:styles.roseLight}>
        <ellipse cx="615" cy="678" rx="353" ry="103" fill={`url(#${id}-pool)`} opacity=".56"/>
        <path d="M301 125Q322 137 344 117L967 671Q638 774 278 682Z" fill={`url(#${id}-beam)`}/>
        <path d="M314 123 336 120 811 678Q620 724 422 681Z" fill={`url(#${id}-beam)`} opacity=".34"/>
        <ellipse cx="322" cy="125" rx="79" ry="64" fill={`url(#${id}-pool)`} opacity=".75"/>
        <ellipse cx="322" cy="125" rx="19" ry="6.5" transform="rotate(-22 322 125)" fill="#d2eeff"/>
      </g>
    </g>
  </g>;
}

export function RobinaStage({scene,opacity=1}:{scene?:StageScene;opacity?:number}){
  const [retained,setRetained]=useState<StageScene>();
  const id='robina-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const ownerId=scene?.ownerId;
  const background=scene?.background;

  useEffect(()=>{
    if(ownerId&&background){
      if(retained?.ownerId!==ownerId||retained.background!==background)setRetained({ownerId,background});
      return;
    }
    if(!retained)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches){setRetained(undefined);return;}
    const finish=()=>setRetained(undefined);
    const end=window.setTimeout(finish,EXIT_MS);
    const reduce=()=>{if(motion.matches)finish();};
    motion.addEventListener('change',reduce);
    return()=>{window.clearTimeout(end);motion.removeEventListener('change',reduce);};
  },[ownerId,background,retained]);

  const shown=scene??retained;
  if(!shown)return null;
  return <div className={styles.stage} data-scene-owner={shown.ownerId} data-scene-mode="capital_stage" data-robina-stage={scene?'playing':'leaving'} aria-hidden="true" style={{'--stage-opacity':opacity} as CSSProperties}>
    <svg key={shown.ownerId} className={styles.art} viewBox="0 0 1600 900" preserveAspectRatio="none" focusable="false">
      <defs>
        <linearGradient id={`${id}-velvet`}>
          <stop stopColor="#190d24"/><stop offset=".09" stopColor="#342043"/><stop offset=".18" stopColor="#1b122d"/><stop offset=".25" stopColor="#3f2850"/><stop offset=".33" stopColor="#22132f"/><stop offset=".43" stopColor="#4a2c53"/><stop offset=".53" stopColor="#20132d"/><stop offset=".62" stopColor="#492846"/><stop offset=".71" stopColor="#291830"/><stop offset=".81" stopColor="#4d2a52"/><stop offset=".91" stopColor="#2a1734"/><stop offset=".98" stopColor="#452648"/><stop offset="1" stopColor="#201327"/>
        </linearGradient>
        <linearGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" x1="322" y1="123" x2="615" y2="698">
          <stop stopColor="#b0d8ff" stopOpacity=".71"/><stop offset=".37" stopColor="#83adf5" stopOpacity=".35"/><stop offset=".83" stopColor="#82a5fa" stopOpacity=".12"/><stop offset="1" stopColor="#728ed6" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id={`${id}-pool`}><stop stopColor="#b4d5ff"/><stop offset=".48" stopColor="#7eaff7" stopOpacity=".52"/><stop offset="1" stopColor="#7eaff7" stopOpacity="0"/></radialGradient>
      </defs>
      <g className={styles.house}>
        <image href={shown.background} width="1600" height="900" preserveAspectRatio="none"/>
        <Spotlight id={id} side="left"/>
        <Spotlight id={id} side="right"/>
      </g>
      <g className={styles.curtains} data-stage-curtains>
        <Curtain id={id} side="left"/>
        <Curtain id={id} side="right"/>
      </g>
      <g className={styles.audience}>
        {AUDIENCE.map((p,i)=><g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}>
          <path d="M-48 114V34c0-18 12-27 27-33l4-7c-7-5-12-12-12-23 0-16 12-28 29-28 16 0 28 12 28 28 0 10-4 18-12 23l4 7c15 5 28 15 28 33v80Z" fill={p.row===0?'#151224':'#0a0a16'} stroke={p.row===0?'#44324d':'#211931'} strokeWidth="1.5"/>
          {p.stick&&<g transform={`translate(${p.side*26} 9) scale(${p.side} 1)`}>
            <g className={styles.fanArm} style={{'--sway-delay':`${p.delay}s`,'--sway-duration':`${p.duration}s`,color:p.color} as CSSProperties}>
              <path d="m0 4 17-23 8-26" fill="none" stroke={p.row===0?'#1d172a':'#110e1e'} strokeWidth="10" strokeLinecap="round"/>
              <path d="m24-40 4-24" fill="none" stroke="#271c36" strokeWidth="7" strokeLinecap="round"/>
              <g className={styles.stickGlow} data-stage-stick>
                <path d="m25-53 6-34" fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" opacity=".2"/>
                <path d="m25-53 6-34" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
                <path d="m26-58 4-26" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".78"/>
              </g>
            </g>
          </g>}
        </g>)}
      </g>
    </svg>
  </div>;
}
