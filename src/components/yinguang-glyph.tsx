import type {CSSProperties} from 'react';

function TaijiSeal(){
  return <g>
    <circle cx="50" cy="50" r="46" stroke="#c5d3df" strokeWidth="1" strokeDasharray="44 5 8 5"/>
    <circle cx="50" cy="50" r="39" fill="#eaf8ff"/>
    <path d="M50 11a39 39 0 0 1 0 78 19.5 19.5 0 0 1 0-39 19.5 19.5 0 0 0 0-39Z" fill="#141b27"/>
    <circle cx="50" cy="30.5" r="5.5" fill="#141b27"/>
    <circle cx="50" cy="69.5" r="5.5" fill="#eaf8ff"/>
    <circle cx="50" cy="50" r="39" stroke="#e3f0f6" strokeWidth="1.2"/>
  </g>;
}

export function SilverTaiji(){
  return <svg className="silver-taiji" viewBox="0 0 100 100" fill="none" aria-hidden="true"><TaijiSeal/></svg>;
}

type EchoRingTiming={gatherAt:number;releaseAt:number;impactAt:number};
const echoRingShapes=[
  {rx:142,ry:18,count:7,color:'#effcff',direction:1},
  {rx:247,ry:30,count:11,color:'#b9dcf5',direction:-1},
  {rx:362,ry:43,count:15,color:'#cedcf5',direction:1},
];

const sealX=400,sealY=78;

function orbitPoint(rx:number,ry:number,angle:number){
  return [sealX+rx*Math.cos(angle),sealY+ry*Math.sin(angle)].map(n=>Number(n.toFixed(2))).join(' ');
}

export function SilverEchoGlyph({id,rings}:{id:string;rings:EchoRingTiming[]}){
  const bladeId='silver-echo-blade-'+id.replace(/[^\w-]/g,'_');
  return <svg className="silver-echo-array" viewBox="0 0 800 330" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={bladeId} x2="1" y2=".35">
        <stop stopColor="#7296be"/><stop offset=".47" stopColor="#d5f0ff"/>
        <stop offset=".57" stopColor="#fbffff"/><stop offset="1" stopColor="#819bb8"/>
      </linearGradient>
    </defs>
    <g className="silver-echo-seal" fill="none">
      <g transform="translate(292 48) scale(2.16 .60) rotate(90 50 50)"><TaijiSeal/></g>
    </g>
    {echoRingShapes.map(({rx,ry,count,color,direction},index)=>{
      const {gatherAt,releaseAt,impactAt}=rings[index];
      const airborne=releaseAt>gatherAt;
      const fallDuration=impactAt-releaseAt;
      const ringStyle={
        color,'--echo-gather':gatherAt+'ms','--echo-release':releaseAt+'ms','--echo-impact':impactAt+'ms',
        '--echo-orbit-time':releaseAt-gatherAt+'ms','--echo-drop-time':fallDuration+'ms',
      } as CSSProperties;
      return <g className="silver-echo-ring" data-silver-ring={index+1} key={rx} style={ringStyle}>
        <g className="silver-echo-orbit">
          <ellipse className="silver-echo-track" cx={sealX} cy={sealY} rx={rx} ry={ry}/>
          <ellipse className="silver-echo-stream" cx={sealX} cy={sealY} rx={rx} ry={ry} pathLength={100} data-drift={direction}/>
        </g>
        <g className="silver-echo-strikes">
          {Array.from({length:count},(_,blade)=>{
            const angle=(blade+.3*(index+1))*2*Math.PI/count;
            const start=orbitPoint(rx,ry,angle);
            const end=orbitPoint(rx,ry,angle+direction*(1.32+index*.13));
            const path='M'+start+' A'+rx+' '+ry+' 0 0 '+(direction>0?1:0)+' '+end;
            const depth=.79+.21*Math.sin(angle);
            return <g key={blade} transform={airborne?undefined:'translate('+start+')'}>
              {airborne&&<animateMotion path={path} begin={gatherAt+'ms'} dur={releaseAt-gatherAt+'ms'} fill="freeze"/>}
              <g className="silver-echo-drop">
                <g transform={'scale('+depth+')'}>
                  <path className="silver-echo-wake" d="M0 20V-66"/>
                  <path d="M-2.6 1h5.2v30L0 42l-2.6-11Z" fill={'url(#'+bladeId+')'} stroke="currentColor" strokeWidth=".8"/>
                  <path d="M0-13V0m-7 0h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="0" cy="-13" r="1.8" fill="currentColor"/>
                </g>
              </g>
            </g>;
          })}
        </g>
        <ellipse className="silver-echo-impact" cx={sealX} cy={sealY+172} rx={rx} ry={ry*.60}/>
      </g>;
    })}
  </svg>;
}

type StrikeProps={id:string;presentation:string;primary:boolean;side:'left'|'right';hitIndex:number};

export function SilverStrikeGlyph({id,presentation,primary,side,hitIndex}:StrikeProps){
  const paint='silver-strike-'+id.replace(/[^\w-]/g,'_');
  const sweep=presentation==='yinguang_dual';
  const large=presentation==='yinguang_heaven'?primary:!primary;
  const rotation=primary?-5:presentation==='yinguang_earth'?(side==='left'?-36:36):(side==='left'?30:-30);
  const silver=<linearGradient id={paint} x1="0" x2="0.75" y1="0.75" y2="0.2">
    <stop stopColor="#7588a6"/><stop offset=".34" stopColor="#d5ebfa"/><stop offset=".52" stopColor="#fff"/>
    <stop offset=".7" stopColor="#e6f5ff"/><stop offset="1" stopColor="#96b3cc"/>
  </linearGradient>;
  if(sweep){
    const reverse=hitIndex%2===1;
    return <svg className="silver-sweep" viewBox="0 0 600 220" preserveAspectRatio="none" data-direction={reverse?'right':'left'}>
      <defs>{silver}</defs>
      <g className="silver-sweep-motion">
        <g transform={reverse?'translate(600 0) scale(-1 1)':undefined}>
          <path className="silver-wind" d="M585 8C508 13 451 48 378 88S173 169 2 179M585 34C514 43 451 80 375 121S159 205 12 211"/>
          <path className="silver-rift" d="M602 10C552 47 502 75 433 108 323 165 154 197-3 206 90 178 182 158 295 123 416 84 512 32 602 10Z" fill={'url(#'+paint+')'}/>
          <path className="silver-edge" d="M589 17C504 55 444 98 338 130S125 187 0 206"/>
          <path className="silver-fragments" d="m177 150-35-4m65 27-32 15m275-121 36-22m-84 82 42-6m82-87 17-15"/>
        </g>
      </g>
    </svg>;
  }
  return <svg className="silver-local-cut" data-large={large} viewBox="0 0 160 220" aria-hidden="true">
    <defs>{silver}</defs>
    <g transform={'rotate('+rotation+' 80 110)'}>
      <g className="silver-local-motion">
        <path className="silver-wind" d="M96-5Q35 68 50 137T42 231M121 3Q74 63 85 120T59 222"/>
        <path className="silver-rift" d="M111-10C96 54 99 81 112 116 112 137 94 190 57 230 75 183 67 158 55 135 42 96 69 39 111-10Z" fill={'url(#'+paint+')'}/>
        <path className="silver-edge" d="M108-3Q53 78 78 123T60 226"/>
        <path className="silver-fragments" d="m64 77-22 18m68 31 19-15m-28 77 24-11m-73-41-12 8"/>
      </g>
    </g>
  </svg>;
}
