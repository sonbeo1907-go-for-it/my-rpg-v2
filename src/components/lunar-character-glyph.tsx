type LunarGlyphProps = {
  presentation: string;
  element?: string;
  hitIndex: number;
  commanded: boolean;
  promise: boolean;
  boon?: boolean;
};

function Crescent({x, y, size, color = '#e6f2ff'}:{x:number;y:number;size:number;color?:string}) {
  return <g transform={`translate(${x} ${y}) scale(${size / 40})`}>
    <path d="M8-18A19 19 0 1 0 17 12 17 17 0 0 1 8-18Z" fill={color}/>
    <path d="M-15 2A16 16 0 0 0 4 17" fill="none" stroke="white" strokeWidth="1" opacity=".65"/>
  </g>;
}

function Star({x, y, size = 4}:{x:number;y:number;size?:number}) {
  return <path transform={`translate(${x} ${y}) scale(${size / 4})`} d="M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z" fill="currentColor"/>;
}

const petals = [
  [91,115,-20,1],[128,95,30,.9],[170,91,-35,1.45],[209,104,30,.8],[245,86,52,1.3],
  [270,111,-20,1.1],[303,82,-10,.75],[338,91,30,1.45],[372,109,70,.9],[414,86,40,1.3],
  [455,100,-25,1.05],[489,85,19,.75],[525,111,55,1.15],[559,100,-13,.9],
];

function Petals({promise, boon}:{promise:boolean;boon?:boolean}) {
  return <svg className="lunar-signature" viewBox="0 0 640 220" color={promise?'#a9e7ff':'#85bbfa'}>
    {!boon&&<g opacity=".58">
      <path d="M91 167V61Q123 34 155 61V167M105 52V164M123 45V158M141 52V155" fill="none" stroke="#a4c1ed" strokeWidth="1.6"/>
      <Crescent x={123} y={76} size={32}/>
    </g>}
    <g className={promise?'lunar-petals-rise':'lunar-petals-sweep'}>
      <path d={promise?'M65 137C202 156 325 75 568 80':'M65 113C204 73 304 142 568 114'} fill="none" stroke="currentColor" strokeWidth="2.4" opacity=".75"/>
      {petals.slice(0,boon?8:petals.length).map(([x,y,rotate,scale],index)=><path key={x}
        transform={`translate(${boon?x+111:x} ${promise?y-(x-320)*.095:y+10}) rotate(${rotate}) scale(${scale})`}
        d="M-6 2Q-4-6 6-4 5 3-6 2Z" fill={index%3?'currentColor':'#e8faff'} opacity={index%3?.8:1}/>)}
    </g>
  </svg>;
}

const horizonColors:Record<string,string>={thunder:'#adb7ff',earth:'#edcf8c',dark:'#d5a5fb',fire:'#ffad79'};

function Horizon({element}:{element?:string}) {
  return <svg className="lunar-signature" viewBox="0 0 640 220" color={horizonColors[element??'']??'#b6ddff'}>
    <g className="lunar-horizon-moon">
      <circle cx="320" cy="67" r="34" fill="#a5c8ff" fillOpacity=".18" stroke="currentColor" strokeWidth="1.2"/>
      <Crescent x={320} y={67} size={55}/>
    </g>
    <g className="lunar-horizon-wave" fill="none" stroke="currentColor">
      <ellipse cx="320" cy="126" rx="286" ry="43" strokeWidth="2.5"/>
      <ellipse cx="320" cy="126" rx="264" ry="33" strokeWidth="1" opacity=".58"/>
      <path d="M44 139Q320 198 596 139" stroke="#ebf7ff" strokeWidth="2" opacity=".92"/>
      {element==='thunder'&&<path d="m96 147 19-14 17 14 22-9m342 13 21-14 9 9 22-11" strokeWidth="1.8"/>}
      {element==='earth'&&<path d="M132 145v-11m0 8q-9-2-11-8m11 5q7-1 13-9m360 15v-11m0 8q-9-2-11-8m11 5q7-1 13-9" strokeWidth="1.8"/>}
      {element==='dark'&&<path d="M101 134q15 12 28 5m398 0q13 7 28-5" strokeWidth="3"/>}
      {element==='fire'&&<path d="M79 136Q104 148 126 143M514 143Q536 148 561 136" strokeWidth="4"/>}
    </g>
    <g className="lunar-petals-rise">
      {[102,178,234,395,461,537].map((x,index)=><path key={x} transform={`translate(${x} ${137+index%3*8}) rotate(${index*21-40})`} d="M-6 2Q-4-5 6-4 4 3-6 2Z" fill="#aee1ff"/>)}
    </g>
  </svg>;
}

function Rite() {
  return <svg className="lunar-signature" viewBox="0 0 640 220" color="#ffe6ae">
    <path className="lunar-rite-beam" d="M297 47H343L485 145Q320 177 155 145Z" fill="currentColor" opacity=".31"/>
    <Crescent x={320} y={48} size={47} color="#fff4cc"/>
    <g className="lunar-rite-ring" fill="none" stroke="currentColor">
      <ellipse cx="320" cy="139" rx="270" ry="41" strokeWidth="2"/>
      <ellipse cx="320" cy="139" rx="249" ry="30" strokeWidth="1" strokeDasharray="3 8"/>
      <path d="m94 137 32-10 33 10-33 10Zm130 21 28-10 28 10-28 10Zm136 0 28-10 28 10-28 10Zm121-21 33-10 32 10-32 10Z" strokeWidth="1.2"/>
    </g>
    <g className="lunar-petals-rise"><Star x={180} y={113}/><Star x={253} y={104}/><Star x={390} y={108}/><Star x={458} y={118}/></g>
  </svg>;
}

function WaxSeal({hitIndex}:{hitIndex:number}) {
  return <svg className="lunar-signature" viewBox="0 0 200 200" color="#9ce6cb">
    {hitIndex===0&&<g className="lunar-wax-stamp">
      <path d="m100 54 15 5 17 1 8 12 14 10-2 15 5 14-12 11-7 15-16 2-14 8-16-6-16 1-8-12-14-8 1-17-6-13 11-13 7-14 17-3Z" fill="#163b37" fillOpacity=".88" stroke="currentColor" strokeWidth="2.5"/>
      <circle cx="100" cy="101" r="34" fill="none" stroke="#e3fbeb" strokeWidth="1" strokeDasharray="1 3"/>
      <Crescent x={99} y={92} size={40} color="#d8f2e7"/>
    </g>}
    <g className="lunar-wax-sprout">
      <path d="M100 139q-6-20 4-38m-5 22q-19-5-19-21 15 2 20 14m0-4q12-21 27-18-8 16-27 18" fill="#458b71" stroke="currentColor" strokeWidth="2"/>
      <path d="m70 131 15-9m38 5 13 9m-35-42 3-13" stroke="#e4fbda" strokeWidth="2"/>
      <Star x={104} y={98} size={6+hitIndex}/>
    </g>
  </svg>;
}

function Vigil({hitIndex}:{hitIndex:number}) {
  return <svg className="lunar-signature" viewBox="0 0 640 220" color="#d7c5ff">
    <Crescent x={320} y={55} size={45} color="#f2d7ff"/>
    {hitIndex===0&&<g className="lunar-vigil-lamp">
      <path d="M35 128H604" stroke="#ffd68b" strokeWidth="2.4"/><path d="M35 134H604" stroke="#e8ae66" strokeWidth="7" opacity=".22"/>
      <circle cx="96" cy="128" r="7" fill="#ffda98"/>
    </g>}
    <g className="lunar-vigil-spears">
      {[143,277,412,545].map(x=><g key={x} transform={`translate(${x+(hitIndex-1)*17} 120)`}>
        <path d="m-29-39 55 66 6 18-15-9L-41-32Z" fill="currentColor" fillOpacity=".27" stroke="currentColor" strokeWidth="1.2"/>
        <path d="m-27-31 53 64" stroke="#fff3ff" strokeWidth="2.1"/>
      </g>)}
    </g>
  </svg>;
}

function Lantern() {
  return <svg className="lunar-signature" viewBox="0 0 640 220" color="#ffe4ae">
    <g className="lunar-lantern-light" fill="none" stroke="currentColor">
      <path d="M319 116Q190 151 73 117M321 116Q450 151 567 117" strokeWidth="2.5"/>
      <path d="M308 105Q193 136 93 107M332 105Q447 136 547 107" strokeWidth="1" opacity=".6"/>
      <Star x={136} y={126}/><Star x={221} y={133}/><Star x={419} y={133}/><Star x={504} y={126}/>
    </g>
    <g className="lunar-lantern-sway">
      <circle cx="320" cy="108" r="27" fill="#e8b966" fillOpacity=".15"/>
      <path d="M312 87v-9a8 8 0 0 1 16 0v9m-21 5 7-8h12l7 8-4 29h-18Z" fill="#30251f" stroke="currentColor" strokeWidth="2"/>
      <Crescent x={320} y={104} size={23} color="#fff0c8"/>
      <path d="M305 122h30" stroke="currentColor" strokeWidth="2.5"/>
    </g>
  </svg>;
}

function Sinner({commanded}:{commanded:boolean}) {
  return <svg className="lunar-signature" viewBox="0 0 200 200" color="#ffad73">
    <g className="lunar-sin-eclipse">
      <circle cx="100" cy="94" r="39" fill="#401d25" fillOpacity=".45" stroke="currentColor" strokeWidth={commanded?3:1.4}/>
      <circle cx="100" cy="94" r="34" fill="none" stroke="#ffd3a4" strokeWidth="1" strokeDasharray={commanded?'95 30':'18 10'}/>
      <Crescent x={100} y={94} size={42} color="#ffd9ae"/>
    </g>
    {commanded?<g className="lunar-sin-lance">
      <path d="m46 20 23 6 81 142-18-7Z" fill="#ff873d" opacity=".52"/>
      <path d="m58 24 88 145-16-14Z" fill="#fff1cf"/>
      <path d="m57 33 18 46 13 8 18 41 26 15 8 17" fill="none" stroke="currentColor" strokeWidth="2"/>
    </g>:<g className="lunar-sin-embers">
      <path d="m76 58 12 18 6 4 10 27 10 4 14 25" fill="none" stroke="#ffd6a2" strokeWidth="2.4"/>
      <Star x={73} y={103} size={3}/><Star x={129} y={76}/><Star x={118} y={131} size={3}/>
    </g>}
  </svg>;
}

export function LunarCharacterGlyph({presentation, element, hitIndex, commanded, promise, boon}:LunarGlyphProps) {
  switch(presentation) {
    case 'lunar_petals': return <Petals promise={promise||Boolean(boon)} boon={boon}/>;
    case 'lunar_horizon': return <Horizon element={element}/>;
    case 'lunar_rite': return <Rite/>;
    case 'lunar_wax': return <WaxSeal hitIndex={hitIndex}/>;
    case 'lunar_vigil': return <Vigil hitIndex={hitIndex}/>;
    case 'lunar_lantern': return <Lantern/>;
    case 'lunar_sin': return <Sinner commanded={commanded}/>;
    default: return null;
  }
}
