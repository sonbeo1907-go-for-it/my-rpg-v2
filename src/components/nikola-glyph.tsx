// Two opposed phases feed a brass resonator, then light the filament.
const arcs = [
 'M-4 -33 L-33 -54 -29 -36 -72 -52 -59 -32 -103 -18',
 'M4 -33 L33 -47 27 -29 69 -41 57 -24 108 -6',
 'M-33 -54 L-41 -75 -59 -84 M-72 -52 L-89 -48 -102 -61',
 'M69 -41 L84 -59 83 -79 105 -91 M57 -24 L79 -8 75 8',
];
const wave = 'M-120 0 Q-105 -32 -90 0 T-60 0 -30 0 0 0 30 0 60 0 90 0 120 0';

export function NikolaGlyph({presentation}:{presentation:string}){
 const coil=presentation==='nikola_coil', dawn=presentation==='nikola_dawn', ray=presentation==='nikola_ray';
 return <svg viewBox="-120 -120 240 240" className="nikola-light" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <g className="nk-bloom">
   <circle r={ray?27:54} stroke="#ffda8e" strokeWidth=".8" strokeDasharray="22 3 2 3"/>
   {Array.from({length:dawn?32:16},(_,i)=><path key={i} transform={`rotate(${i*(dawn?11.25:22.5)})`} d={i%4===0?'M0 -16 L-2 -48 0 -112 2 -48Z':'M0 -30 L-1 -53 0 -77 1 -53Z'} fill={i%2?'#a7efff':'#ffedaf'}/>)}
  </g>
  <g className="nk-wave" strokeWidth="1.65">
   <path d={wave} stroke="#74dfff"/><path d={wave} transform="scale(1 -1)" stroke="#ffd18a"/>
  </g>
  {!ray&&<g className="nk-device">
   {coil?<g stroke="#f7dfad" strokeWidth="2">
    <path d="M-27 51H27L21 43H-21Z M-12 42V-20H12V42" fill="#192e51"/>
    {Array.from({length:11},(_,i)=><path key={i} transform={`translate(0 ${i*5-13})`} stroke="#ffb568" strokeWidth="3" d="M-14 2 Q0 4 14 -2"/>)}
    <ellipse cy="-26" rx="29" ry="9" fill="#2b5684"/><ellipse cy="-29" rx="18" ry="3" stroke="#abf5ff"/>
    <path d="M0 -33V-47" stroke="#fff"/><circle cy="-47" r="3" fill="white"/>
   </g>:dawn?<g stroke="#fff1bb" strokeWidth="2">
    <path d="M-13 23C-13 3 -35 3 -35 -24A35 35 0 0 1 35 -24C35 3 13 3 13 23Z" fill="#b1dfff" fillOpacity=".16"/>
    <path d="M-12 29L12 26M-12 36L12 33M-9 42H9L4 47H-4Z M-25 -26Q-24 -41 -12 -47"/>
    <path className="nk-filament" d="M-6 22L-14 -23 -7 -14 0 -23 7 -14 14 -23 6 22" stroke="#fff"/>
   </g>:<path d="M-12 -65L-4 -34 -26 -7 4 -12 -8 19 6 13 -6 61 26 -5 11 -1 25 -28 2 -23Z" stroke="#ffecb8" fill="#fff"/>}
  </g>}
  <g className="nk-arc" transform={ray?'scale(.78) translate(0 33)':coil?'translate(0 -12)':'translate(0 12)'}>
   {arcs.map((d,i)=><path key={i} d={d} pathLength="1" stroke={i%2?'#fff2bc':'#cefbff'} strokeWidth={i<2?2.6:1.1}/>)}
  </g>
 </svg>;
}
