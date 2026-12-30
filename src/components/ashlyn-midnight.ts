// Ashlyn's mode entrance. All distances below use a 720-high stage, with
// a separate horizontal extent for panoramic and narrow battle windows.
export const midnightArt='/art/ashlyn-midnight.png';

function ramp(p:number,from:number,to:number){
 const t=Math.max(0,Math.min(1,(p-from)/(to-from)));
 return t*t*(3-2*t);
}

export function createMidnightScene(c:CanvasRenderingContext2D,dial:(x:number,y:number,r:number,angle:number)=>void){
 const portrait=new Image();
 // Soften the cropped hem into the fire without dimming the sword tips at the edges.
 const cutout=document.createElement('canvas');
 cutout.width=0;
 portrait.onload=()=>{
  cutout.width=portrait.naturalWidth;
  cutout.height=portrait.naturalHeight;
  const layer=cutout.getContext('2d');
  if(!layer)return;
  layer.drawImage(portrait,0,0);
  layer.scale(cutout.width,cutout.height);
  const fade=layer.createLinearGradient(0,.84,0,1);
  fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
  layer.globalCompositeOperation='destination-out';
  layer.fillStyle=fade;layer.fillRect(.15,.84,.7,.16);
 };
 portrait.src=midnightArt;
 const needle=new Path2D('M0 -235L13 -174L4 -153L3 -22L10 0L4 26L12 49L0 72L-12 49L-4 26L-10 0L-3 -22L-4 -153L-13 -174ZM0 -200L-6 -174L0 -164L6 -174Z');
 const link=new Path2D();
 link.roundRect(-15,-7,30,14,7);

 function glow(x:number,y:number,r:number,core:string,rim:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,core);g.addColorStop(.38,rim);g.addColorStop(1,'#ed471000');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }

 // Links follow the tangent of the slack chain. The two lengths whip apart
 // as the clock strikes, then swing behind her outstretched arms.
 function chain(side:number,p:number,release:number,half:number){
  c.save();
  c.scale(side,1);
  const offset=release*(245+22*Math.sin(p*9+side));
  const slope=.66+side*.08-release*.99;
  const sag=release*109;
  const span=half+40;
  for(let i=-Math.ceil(span/19);i<=Math.ceil(span/19);i++){
   const x=i*19,phase=x/275+p*6+side;
   const y=offset+x*slope+sag*Math.sin(phase);
   if(Math.abs(y)>385)continue;
   c.save();
   c.translate(x,y);c.rotate(Math.atan(slope+sag/275*Math.cos(phase)));
   c.scale(1,i%2?.32:1);
   c.lineWidth=6;c.strokeStyle='#170f18';c.stroke(link);
   c.lineWidth=3;c.strokeStyle='#a25228';c.stroke(link);
   c.translate(0,-1);c.lineWidth=1.1;c.strokeStyle=i%3?'#f3b665':'#fff5ca';c.stroke(link);
   c.restore();
  }
  c.restore();
 }

 function ignition(p:number,release:number){
  // Interrupted arcs and fine hot edges, each on its own orbit.
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha*=release;
  for(let i=0;i<20;i++){
   const sign=i%2?1:-1,angle=i*2.4+p*sign*(.5+i%4*.22);
   const radius=315+i%6*24+Math.sin(i+p*5)*22;
   const sweep=.23+(i%5)*.12;
   c.save();
   c.rotate(angle);
   c.beginPath();c.arc(0,0,radius,0,sweep);
   c.quadraticCurveTo(radius*1.03,radius*sweep*.48,radius,0);
   c.fillStyle=i%3?'#ff61073d':'#fb941970';c.fill();
   c.beginPath();c.arc(0,0,radius,0,sweep);
   c.lineWidth=i%4===0?2.1:.85;c.strokeStyle='#ffad4d99';c.stroke();
   c.restore();
  }
  c.restore();
 }

 function embers(p:number,half:number,release:number){
  const count=Math.round(Math.min(half,1000)*.32);
  for(let i=0;i<count;i++){
   const time=(i*.317+p*(.25+(i%9)*.068))%1;
   const x=half*(2*((i*.618034)%1)-1)+Math.sin(i+p*7)*34;
   const y=400-time*830;
   if(Math.abs(x)<145&&y<0)continue;
   const size=(1+i%6*.5)*(1+release*.45);
   c.save();c.translate(x,y);c.rotate(i+p*(2+i%5));
   c.globalAlpha*=Math.sin(time*Math.PI)*(.42+.58*release);
   c.fillStyle=['#fff7ca','#ffb73b','#ff5d13','#ff8335','#32161a'][i%5];
   c.beginPath();c.moveTo(-size,0);c.lineTo(-size*.2,-size*2.3);
   c.lineTo(size*.8,0);c.lineTo(size*.3,size);c.fill();c.restore();
  }
 }

 return (p:number,w:number,h:number)=>{
  const scale=h/720,half=w/(2*scale);
  const strike=ramp(p,.025,.235),release=1-(1-ramp(p,.225,.54))**2;
  const flash=Math.exp(-(((p-.255)/.057)**2));
  c.save();c.translate(w/2,h/2);c.scale(scale,scale);
  c.fillStyle='#0a0b15';c.fillRect(-half,-360,half*2,720);
  glow(0,100,660,'#852c21','#251525');
  c.save();
  c.globalAlpha*=.8-.33*release;
  const radius=Math.min(half*.93,310)+release*132+p*30;
  dial(0,0,radius,.22*(1-strike));
  c.restore();
  for(const side of [-1,1])chain(side,p,release,half);
  c.save();
  c.globalAlpha*=1-release;
  for(const side of [-1,1]){
   c.save();c.rotate(side*(1-strike)*(side<0?2.32:1.29));
   c.scale(1,side<0?1:.74);
   c.fillStyle='#df7730';c.strokeStyle='#fff0b1';c.lineWidth=1.8;
   c.fill(needle,'evenodd');c.stroke(needle);c.restore();
  }
  glow(0,0,53,'#fffff0','#ffaf39b8');
  c.restore();
  c.save();c.globalAlpha*=release;
  glow(0,152,540,'#ffefac','#fa721bc9');
  for(const side of [-1,1])glow(side*370,335,330,'#ffca59','#f0570c94');
  c.restore();
  ignition(p,release);
  // Windswept tongues of fire lift off the two edges of the skirt.
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.globalAlpha*=release;
   const heat=c.createLinearGradient(0,98,0,370);
   heat.addColorStop(0,'#ff360000');
   heat.addColorStop(.4,'#ff5d00aa');
   heat.addColorStop(.76,'#ffae21d0');
   heat.addColorStop(1,'#ffe89e');
   c.fillStyle=heat;
   for(let i=0;i<14;i++){
    const phase=i*4+side+p*14;
    const x=206+i*21,wind=18*Math.sin(phase);
    const tip=188+63*Math.cos(phase*.63)+i*7;
    c.beginPath();c.moveTo(x-46,375);
    c.bezierCurveTo(x+45,331,x-24+wind,tip+42,x+85+wind*2,tip);
    c.bezierCurveTo(x+wind,tip+56,x+89,310,x+12,375);
    c.fill();
   }
   c.restore();
  }
  if(cutout.width>0){
   // Keep the full span of both clock hands during the hold, even on 4:3.
   const zoom=1-ramp(p,.215,.56);
   const aspect=cutout.width/cutout.height;
   const height=Math.min(692,half*1.92/aspect)*(1+.23*zoom*zoom);
   const width=height*aspect;
   const top=-height*.5;
   c.save();
   c.globalAlpha*=ramp(p,.205,.345);
   c.drawImage(cutout,-width/2,top,width,height);
   c.restore();
  }
  if(flash>.001){
   c.save();c.globalAlpha*=flash;
   glow(0,-60,780,'#fffbe5','#ffce74ee');
   c.scale(1,.028);glow(0,0,980,'#ffffff','#ffe7a7');c.restore();
  }
  embers(p,half,release);
  c.restore();
 };
}
