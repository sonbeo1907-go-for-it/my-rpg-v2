export function SilverTaiji(){
  return <svg className="silver-taiji" viewBox="0 0 100 100" fill="none" aria-hidden="true">
    <circle cx="50" cy="50" r="46" stroke="#c5d3df" strokeWidth="1" strokeDasharray="44 5 8 5"/>
    <circle cx="50" cy="50" r="39" fill="#eaf8ff"/>
    <path d="M50 11a39 39 0 0 1 0 78 19.5 19.5 0 0 1 0-39 19.5 19.5 0 0 0 0-39Z" fill="#141b27"/>
    <circle cx="50" cy="30.5" r="5.5" fill="#141b27"/>
    <circle cx="50" cy="69.5" r="5.5" fill="#eaf8ff"/>
    <circle cx="50" cy="50" r="39" stroke="#e3f0f6" strokeWidth="1.2"/>
  </svg>;
}

type StrikeProps={id:string;presentation:string;primary:boolean;side:'left'|'right';hitIndex:number};

export function SilverStrikeGlyph({id,presentation,primary,side,hitIndex}:StrikeProps){
  const paint='silver-strike-'+id.replace(/[^\w-]/g,'_');
  const finish=presentation==='yinguang_echo';
  const sweep=presentation==='yinguang_dual'||finish;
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
