'use client';

import {useEffect,useRef} from 'react';

const tau=Math.PI*2;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const ease=(x:number)=>1-(1-clamp(x))**3;
const numerals='XII I II III IV V VI VII VIII IX X XI'.split(' ');
type Scene={targetId:string;presentation:string;duration:number;abilityId:string};

// Work in CSS pixels so the blade's tip and the floating combat numbers share a target.
export function CinderellaFx({frame}:{frame:Scene}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d');
  if(!ctx)return;
  const c=ctx;
  const target=Array.from(document.querySelectorAll<HTMLElement>('.combatant[data-actor-id]')).find(el=>el.dataset.actorId===frame.targetId);
  let w=0,h=0,x=0,y=0,u=1;
  function resize(){
   const d=Math.min(window.devicePixelRatio,1.5);
   w=innerWidth;h=innerHeight;u=Math.min(w/1280,h/720);
   canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);
   const r=target?.getBoundingClientRect();
   x=r?r.left+r.width/2:w/2;y=r?r.top+r.height*.48:h*.38;
  }
  resize();window.addEventListener('resize',resize);
  const gold='#ffcf68',ivory='#fff6c5',ink='#240919';
  const start=performance.now();
  let raf=0,t=0;
  function path(s:string,fill:string|CanvasGradient,stroke='',width=1){
   const p=new Path2D(s);
   c.fillStyle=fill;c.fill(p);
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function oval(a:number,b:number,rx:number,ry:number,fill:string|CanvasGradient,edge='',width=1){
   c.beginPath();c.ellipse(a,b,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
   if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
  }
  function light(a:number,b:number,r:number,color='#ff6727'){
   const g=c.createRadialGradient(a,b,0,a,b,r);
   g.addColorStop(0,'#fffbd9');g.addColorStop(.18,color+'d4');g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2);
  }
  function grad(a:number,b:number,...colors:string[]){
   const g=c.createLinearGradient(0,a,0,b);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function dial(a:number,b:number,r:number,q:number){
   c.save();c.translate(a,b);c.scale(r/200,r/200);c.rotate(q);
   for(const v of [143,151,181,195,199])oval(0,0,v,v,'transparent',v===195?gold:'#ffa34088',v===195?2:1);
   c.font='bold 18px Georgia, serif';c.textAlign='center';
   for(let i=0;i<60;i++){
    c.fillStyle=gold;c.fillRect(-1,-193,2,i%5===0?12:5);
    if(i%5===0){c.fillText(numerals[i/5],0,-160);path('M0 -151L5 -139L0 -121L-5 -139Z',gold);}
    c.rotate(tau/60);
   }
   c.restore();
  }
  function blaze(a:number,b:number,len:number,age:number){
   if(age<=0||age>1)return;
   c.save();c.translate(a,b);c.globalAlpha*=Math.min(1,(1-age)*3);
   const color=grad(-98*u,8*u,'#ff360000','#ff3d00ce','#ffab16','#fffec5');
   c.fillStyle=color;c.beginPath();
   for(let i=0;i<100;i++){
    const p=len*i/100,r=len/58,l=(.1+age*.9)*u*(42+33*Math.sin(i*43+t*24)+32*Math.cos(i*5-t*16));
    c.moveTo(p-r,6);c.bezierCurveTo(p,-l*.4,p-r*1.8,-l*.45,p-r*.6,-l);c.quadraticCurveTo(p+r*.15,-l*.42,p+r,6);
   }
   c.fill();c.restore();
  }
  // Ornamental hand with a pierced lozenge, counterweight and alternating links.
  function hand(a:number,b:number,angle:number,size:number){
   c.save();c.translate(a,b);c.rotate(angle);c.scale(size,size);
   for(let i=0;i<50;i++){
    const p=-386-i*22,q=8*Math.sin(i*.32+t*14);
    oval(p,q,16,i%2?3:9,'#2a071788','#b64119',6);
    oval(p,q,16,i%2?3:9,'transparent',gold,1.6);
   }
   light(-105,0,132);
   path('M0 0 L-98 -29 Q-85 -16 -118 -12 L-273 -8 L-295 -30 L-313 -12 L-365 -18 L-393 0 L-365 18 L-313 12 L-295 30 L-273 8 L-118 12 Q-85 16 -98 29Z',
    grad(-28,28,ivory,'#d6440a','#fff8bc','#912121','#fa6317'),gold,3);
   path('M-15 0L-96 -12L-129 0L-96 12Z',ink,ivory,2);
   path('M-70 0L-94 -7L-112 0L-94 7Z',gold);
   for(const i of [-295,-371]){oval(i,0,17,17,ink,gold,4);oval(i,0,9,9,'#ff6316',ivory);}
   path('M-126 0L-260 -3L-282 0L-260 3Z',ivory);
   c.restore();
  }
  function carriage(cx:number,cy:number){
   c.save();c.translate(cx,cy);c.scale(u,u);
   for(let i=0;i<8;i++){
    const q=Math.sin(t*24+i*28)*25;
    path('M70 '+(i*16-77)+' q-110 '+q+' -580 '+(q-14)+' q360 36 500 44Z',i%2?'#ff7c1d88':'#ff3b1455');
   }
   light(0,0,235);
   for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    path('M0 75Q120 82 151 14Q181 -25 185 6Q186 20 167 12Q185 -3 157 22Q139 76 42 97Z',ink,gold,3);
    path('M153 9L150 -29L137 -45L155 -68L172 -45L160 -29L160 9Z',ink,gold,2);
    light(155,-45,31);c.restore();
   }
   for(const i of [-2,-1,0,1,2]){
    const z=2-Math.abs(i);
    oval(i*35,-15,61,80+z*8,grad(-106,70,'#ff942b','#963214','#4e1117','#ff4f0c'),gold,2);
   }
   path('M-43 67 V-48 Q0 -116 43 -48 V67Z',ink,gold,4);
   path('M-32 1V-44Q0 -93 32 -44V1Z',grad(-70,0,ivory,gold,'#ff5e18'),gold,2);
   path('M-32 -47L-8 -16L-32 1ZM32 -47L8 -16L32 1Z','#90202a');
   path('M0 -112Q-20 -141 24 -143Q3 -132 13 -112L37 -136L27 -104H-27L-37 -136Z',gold,ivory);
   dial(0,32,25,t);
   for(const s of [-1,1]){
    c.save();c.translate(92*s,79);c.rotate(t*14);
    oval(0,0,48,48,ink,gold,4);oval(0,0,41,41,'#ff59113b',ivory,2);
    for(let i=0;i<12;i++){c.rotate(tau/12);path('M0 -42L4 -17L0 0L-4 -17Z',gold);}
    light(0,0,18);c.restore();
   }
   c.restore();
  }
  function gown(p:number){
   c.save();c.translate(w/2,h*.48);c.scale(u,u);
   light(0,-35,310);dial(0,-40,263+24*ease(p),-.23+ease(p)*.23);
   hand(-245,105,2.23,.76);hand(245,105,.91,.76);
   const fire=ease((p-.29)*2);
   // Hair streams from charcoal to copper as the hands strike twelve.
   for(let i=0;i<23;i++){
    const s=i%2?1:-1,q=i/23,r=44+q*94+fire*72;
    c.save();c.scale(s,1);
    path('M0 -153 C66 -163 29 -62 '+r+' '+(-47+q*89+19*Math.sin(i+t*11))+' Q42 17 0 -100Z',
     'hsl('+(10+q*17)+' '+(fire*100)+'% '+(31+q*26)+'%)');
    c.restore();
   }
   path('M-12 -113Q-48 -143 -15 -167Q29 -183 32 -144Q31 -119 11 -111L14 -98L43 -87L22 -16Q98 87 258 189Q76 292 -258 189Q-122 119 -22 -16L-43 -87L-12 -98Z',
    grad(-160,250,ink,'#2b0619','#a4131d','#ff4814',gold),gold,2);
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    path('M27 -88Q49 -100 61 -59L114 -12L168 5L147 16L99 0L39 -29Z',ink,gold,2);
    path('M0 -71Q27 -94 46 -87L22 -11L0 1Z','#b22219',gold,2);
    for(let i=0;i<8;i++){
     const k=i*30;
     path('M15 -15 Q'+k+' 122 '+(k+58)+' 190 Q'+(k-14)+' 166 15 -15Z',i%2?'#ffbc4080':'#4b0d2e73',gold,1);
    }
    c.restore();
   }
   path('M-32 -145L-43 -188L-16 -171L0 -205L16 -171L43 -188L32 -145Z',gold,ivory);
   light(0,-65,45);
   for(let i=0;i<13;i++){
    const k=i*37-222;
    blaze(k-22,228-k*k*.0007,48,fire*.76);
   }
   c.restore();
  }
  function draw(now:number){
   const p=clamp((now-start)/frame.duration);
   t=p*(frame.presentation==='ashlyn_midnight'?2.4:1.35);
   c.clearRect(0,0,w,h);
   if(p>=1)return;
   c.save();
   c.globalAlpha=Math.min(1,p*12,(1-p)*6);
   const transform=frame.presentation==='ashlyn_transform',midnight=frame.presentation==='ashlyn_midnight';
   c.fillStyle=transform?'#100416cd':'#1e06174d';c.fillRect(0,0,w,h);
   if(transform)gown(p);
   else{
    c.save();c.globalAlpha*=.58;dial(x,y,Math.min(w,h)*.47,-.5+ease(p)*.5);c.restore();
    if(midnight||frame.presentation==='ashlyn_coach'){
     const q=clamp(p/(midnight?.335:.95));
     const cx=(w+520*u)*q-260*u;
     blaze(0,y+55*u,Math.max(0,cx),q*.92);
     if(q<1)carriage(cx,y-60*u);
    }
    if(midnight||frame.presentation==='ashlyn_chime'){
     const q=(p-(midnight?.3:0))/(midnight?.34:.86);
     if(q>=0&&q<1.24)for(const s of [-1,1]){
      const a=w*.5+s*(Math.min(q,1)*(w+790*u)-w*.5-395*u);
      const b=y+s*38*u+Math.sin(q*Math.PI)*32*u;
      c.save();c.globalAlpha*=clamp((1.24-q)*4);
      blaze(s===1?0:a,b,(w+790*u)*Math.min(1,q),q*.82);
      hand(a,b,s===1?-.08:Math.PI+.08,1.25*u);c.restore();
     }
    }
    if(midnight||frame.presentation==='ashlyn_pendulum'){
     const q=clamp((p-(midnight?.59:0))/(midnight?.22:.55));
     if(q>0){
      const f=1-q*q,angle=75*Math.PI/180;
      const a=x-h*f/Math.tan(angle),b=y-h*f;
      c.save();c.translate(a,b);c.rotate(angle);
      for(const s of [-1,1]){
       c.save();c.scale(1,s);
       for(let i=0;i<12;i++){
        const k=(20+i*4)*u;
        path('M0 0 Q-180 '+k+' -'+h+' '+(k*2+30*Math.sin(i+t*17))+' L-460 0Z',i%2?'#ff461529':'#ffbb2824');
       }
       c.restore();
      }
      c.restore();hand(a,b,angle,Math.max(1.3,2.55*u));
     }
     if(q===1){
      const impact=ease((p-(midnight?.81:.55))*4);
      c.save();c.globalAlpha*=1-impact;light(x,y,280*u);
      oval(x,y,impact*w*.85,impact*h*.18,'transparent',ivory,7*u);
      for(let i=0;i<48;i++){
       const r=impact*(120+i%7*52)*u;
       light(x+Math.cos(i*2.4)*r,y+Math.sin(i*2.4)*r,12*u);
      }
      c.restore();
     }
    }
   }
   for(let i=1;i<=110;i++){
    const a=(w*(i*.618%1)+t*66) % w,b=h*(1-((i*.213+t*(.12+i%5*.08))%1));
    c.fillStyle=i%3?gold:'#ff6025';c.fillRect(a,b,2*u,(3+i%7)*u);
   }
   c.restore();raf=requestAnimationFrame(draw);
  }
  raf=requestAnimationFrame(draw);
  return ()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);};
 },[frame]);
 return <canvas ref={ref} aria-hidden="true" data-cinderella={frame.presentation}
  style={{position:'fixed',inset:0,width:'100vw',height:'100vh',pointerEvents:'none',zIndex:1000}}/>;
}
