type GlyphId = { id: string };

export function NoelleGearGlyph({id}:GlyphId){
 const key='noelle-'+id.replace(/[^a-zA-Z0-9_-]/g,'');
 return <svg className="noelle-gear-glyph" viewBox="0 0 200 200" aria-hidden="true">
  <defs>
   <radialGradient id={`${key}-light`}><stop stopColor="#abcaff" stopOpacity=".42"/><stop offset="1" stopColor="#5962cc" stopOpacity="0"/></radialGradient>
   <linearGradient id={`${key}-metal`} x1="0" x2="1" y1="1" y2="0"><stop stopColor="#615aba"/><stop offset=".55" stopColor="#9bd7ff"/><stop offset="1" stopColor="#fff2d5"/></linearGradient>
  </defs>
  <circle className="noelle-gear-halo" cx="100" cy="100" r="91" fill={`url(#${key}-light)`}/>
  <g className="noelle-gear-ring" stroke={`url(#${key}-metal)`} fill="none">
   <circle cx="100" cy="100" r="62" strokeWidth="8"/>
   <circle cx="100" cy="100" r="50" strokeWidth="1.8" strokeDasharray="4 5"/>
   {Array.from({length:12},(_,i)=><path key={i} d="M90 40l3-15h14l3 15M100 53v13" strokeWidth="3" strokeLinecap="square" transform={`rotate(${i*30} 100 100)`}/>) }
  </g>
  <g className="noelle-gear-moon">
   <path d="M120 62a40 40 0 1 0 19 63 38 38 0 0 1-19-63Z" fill="#f9edc8" stroke="#fffbe6" strokeWidth="2"/>
   <path d="m98 64 7 22 21 8-21 6-7 21-6-21-20-6 20-8Z" fill="#bbf0ff"/>
   <path d="m42 98 12-9-8 20 14-5m84-22 10-12-4 21 13-7" fill="none" stroke="#ccecff" strokeWidth="2"/>
  </g>
 </svg>;
}

const lightningPath='M10 0 59-8 80 6 113-2 116 9 152-13 175-3 193-9 211 10 222 4 260 12 278-9 303-4 326-13 352 1 369-8 387 8 419-6 442-2 465 7 502 0';

export function FlynnStrikeGlyph({id,presentation}:GlyphId&{presentation:string}){
 const key='flynn-'+id.replace(/[^a-zA-Z0-9_-]/g,'');
 const right=presentation!=='moonlight_flynn_left';
 const left=presentation!=='moonlight_flynn_right';
 return <svg className="flynn-strike-glyph" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <linearGradient id={`${key}-rim`} x1="0" x2=".85" y1="0" y2="1"><stop stopColor="#6954db"/><stop offset=".5" stopColor="#365fda" stopOpacity=".86"/><stop offset="1" stopColor="#aee9fc" stopOpacity=".56"/></linearGradient>
   <linearGradient id={`${key}-core`} x1="0" x2=".88" y1="0" y2="1"><stop stopColor="#d4d5ff" stopOpacity=".76"/><stop offset=".45" stopColor="#87eaff"/><stop offset="1" stopColor="#fff5d9"/></linearGradient>
   <radialGradient id={`${key}-impact`}><stop stopColor="#b4d9ff" stopOpacity=".66"/><stop offset="1" stopColor="#6156ee" stopOpacity="0"/></radialGradient>
   <g id={`${key}-glaive`}>
    <g className="flynn-strike-body">
     <g transform="translate(520 17) rotate(38.2)">
      <path d="M-18 0 76-29 346-29 502 0 346 29 76 29Z" fill={`url(#${key}-rim)`} stroke="#87a4ff" strokeOpacity=".7" strokeWidth="1.8"/>
      <path d="M12 0 98-16 368-16 502 0 368 16 98 16Z" fill={`url(#${key}-core)`} opacity=".32"/>
      <path d="M24-30H353L494-2M24 30H353L494 2" fill="none" stroke="#d8e5ff" strokeWidth="2.4" strokeOpacity=".82" strokeLinecap="round"/>
      <path d="M48-39H331M48 39H331" fill="none" stroke="#b7ccff" strokeWidth="1.9" strokeOpacity=".69" strokeDasharray="2 8" strokeLinecap="round"/>
      <g className="flynn-strike-electric" fill="none" strokeLinejoin="miter" strokeLinecap="round">
       <path d={lightningPath} stroke="#39a9ff" strokeWidth="15" opacity=".34"/>
       <path d={lightningPath} stroke="#7ceaff" strokeWidth="7"/>
       <path d={lightningPath} stroke="#effbff" strokeWidth="2.3"/>
       <path d="M116 9l-10 24 32-12-6 19 27-2M222 4l6-31 17 8 10-25 25 8M352 1l-6 29 32-7 9 15 30-5M442-2l-6-24 19 5 10-13 15 14" stroke="#9deaff" strokeWidth="2.4"/>
      </g>
     </g>
    </g>
    <g className="flynn-strike-contact">
     <ellipse cx="910" cy="325" rx="79" ry="28" fill={`url(#${key}-impact)`}/>
     <ellipse cx="910" cy="329" rx="60" ry="12" fill="none" stroke="#e9dfff" strokeWidth="2"/>
     <path d="m854 329 14-5 12 4 19-13 14 11 21-4 27 8m-51-9 0-25m-7 27-31-17m52 16 26-19" fill="none" stroke="#bcddff" strokeWidth="2"/>
     <path d="M811 111a16 16 0 1 0 14 22 15 15 0 0 1-14-22Zm40 145a20 20 0 1 0 23 25 19 19 0 0 1-23-25Z" fill="#fff0bb"/>
     <path d="m800 205 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm111 42 3 7 7 3-7 3-3 8-3-8-7-3 7-3Z" fill="#dcf8ff"/>
    </g>
   </g>
  </defs>
  {right&&<use data-flynn-side="right" href={`#${key}-glaive`}/>}
  {left&&<use data-flynn-side="left" href={`#${key}-glaive`} transform="translate(1060 0) scale(-1.13 1.06)"/>}
 </svg>;
}
