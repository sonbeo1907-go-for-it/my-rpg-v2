import type {CSSProperties} from 'react';

// Local origin = point of contact. The twin cuts share the steel edge but cross in opposite directions.
export function AresCleave({id,impact,twin=false,reverse=false}:{id:string;impact:boolean;twin?:boolean;reverse?:boolean}){
 const uid='cut-'+id.replace(/[^\w-]/g,'-');
 const paint=(layer:string)=>'url(#'+uid+'-'+layer+')';
 return <svg className="ares-cut" viewBox="-170 -180 340 310" fill="none" aria-hidden="true">
  <defs>
   <linearGradient id={uid+'-steel'} x1="0" y1="0" x2="1" y2=".5">
    <stop stopColor="#091224" stopOpacity=".1"/><stop offset=".4" stopColor="#273d53"/>
    <stop offset=".72" stopColor="#8ba9bd"/><stop offset=".84" stopColor="#e2f8ff"/><stop offset="1" stopColor="#f5a24c"/>
   </linearGradient>
   <radialGradient id={uid+'-flare'}>
    <stop stopColor="#fff"/><stop offset=".17" stopColor="#fff7c2"/><stop offset=".42" stopColor="#ffac4e" stopOpacity=".7"/><stop offset="1" stopColor="#f48236" stopOpacity="0"/>
   </radialGradient>
  </defs>
  <g transform={twin?'scale('+(reverse?-.74:.74)+' .68) rotate(18)':'rotate(-6)'}>
   <g className="ares-windup">
    <path d="M36 -161 L111 -159 L192 -175 L119 -153 L98 -65 L104 -153Z" fill="#ffda85"/>
    <circle cx="110" cy="-156" r="49" fill={paint('flare')}/>
   </g>
   <g className="ares-edge">
    <path d="M153 -206 Q7 -133 -37 29 L-108 110 L-25 49 L-55 89 Q70 -11 153 -206Z" fill="#081023" opacity=".88"/>
    <path d="M149 -234 Q105 -116 -40 16 L2 -12 L-106 118 Q51 8 149 -234Z" fill={paint('steel')}/>
    <path d="M149 -234 Q79 -55 -106 118 Q71 -16 149 -234Z" fill="#ffac52"/>
    <path d="M152 -241 Q64 -31 -106 118 Q65 -27 152 -241Z" fill="white" className="ares-bevel"/>
    <path d="M133 -200 Q64 -88 -64 29 L-3 -36Z M186 -199 Q100 -38 -52 98 L53 -9Z" fill="#ffe7ac"/>
    <path d="M95 -181 Q40 -69 -103 51 M128 -133 Q70 -7 -92 114" stroke="#e3f6ff" strokeWidth="1.5"/>
   </g>
  </g>
  {impact&&<>
   {!twin&&<g className="ares-ground">
    <ellipse cy="4" rx="152" ry="32" stroke="#ffe2a6" strokeWidth="2"/>
    <path d="M-210 17 Q-155 -55 103 -28 Q-123 -46 -210 17 M195 -6 Q158 63 -121 31 Q141 48 195 -6" fill="#ffc873"/>
   </g>}
   <g className="ares-contact">
    <circle r={twin?66:112} fill={paint('flare')}/>
    <path d="M-163 5 L-17 -6 L-64 -63 L-6 -11 L27 -82 L12 -6 L135 -18 L19 4 L73 50 L3 9 L-28 65 L-12 6Z" fill="#fff7cf"/>
   </g>
   {Array.from({length:twin?10:23},(_,i)=>{
    const angle=i*137.51,reach=74+(i*23)%97;
    return <g key={i} transform={'rotate('+angle+')'}>
     <path className="ares-spark" d={'M'+reach+' 0 l-'+(i%3?32:69)+' -1.5 l-17 2Z'} fill={i%3?'#ffbd64':'#fff6c2'}/>
    </g>;
   })}
   {!twin&&[-159,-84,-126,-51,42,113,146,76].map((x,i)=>
    <g key={x} className="ares-rubble" style={{'--x':x+'px','--y':(-40-i*41%96)+'px'} as CSSProperties}>
     <g transform={'rotate('+i*79+') scale('+(i%3===0?1.2:.72)+')'}>
      <path d="M-8 3 L-2 -10 L6 -5 L5 5 L-2 9Z" fill="#142335" stroke="#d59c60"/>
      <path d="M-8 3 L-2 -10 L6 -5 L-2 -2Z" fill="#ffda8b"/>
     </g>
    </g>)}
  </>}
 </svg>;
}
