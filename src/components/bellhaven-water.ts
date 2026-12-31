// Bellhaven's combat cut-ins use CSS pixels. Canvas is transparent outside the moving water.
type Pen=CanvasRenderingContext2D;
const tau=2*Math.PI;
const {sin,cos}=Math;
function ramp(t:number,a:number,b:number){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
}
function seed(i:number){
 const v=sin(i*147.35+12.71)*43758.5453;
 return v-Math.floor(v);
}
function glow(c:Pen,x:number,y:number,r:number,color:string){
 const fill=c.createRadialGradient(x,y,0,x,y,r);
 fill.addColorStop(0,color);fill.addColorStop(1,'rgba(44,204,255,0)');
 c.fillStyle=fill;c.fillRect(x-r,y-r,2*r,2*r);
}
function pearl(c:Pen,x:number,y:number,r:number){
 c.save();c.translate(x,y);
 const fill=c.createRadialGradient(-r*.12,-r*.13,r*.47,0,0,r);
 fill.addColorStop(0,'rgba(26,136,225,.04)');
 fill.addColorStop(.76,'rgba(71,182,250,.17)');
 fill.addColorStop(1,'rgba(156,255,254,.63)');
 c.fillStyle=fill;
 c.beginPath();c.arc(0,0,r,0,tau);c.fill();
 c.lineCap='round';c.lineWidth=Math.min(3.2,Math.max(.8,r*.105));
 for(const [a,b,color] of [[3.56,4.31,'#f6ffff'],[4.53,4.61,'#ffffff'],[.18,1.29,'#91f7ff'],[1.5,2.28,'#ccbcfc']] as const){
  c.strokeStyle=color;
  c.beginPath();c.arc(0,0,.88*r,a,b);c.stroke();
 }
 c.restore();
}
function flower(c:Pen,x:number,y:number,r:number,a:number){
 c.save();c.translate(x,y);c.rotate(a);
 c.scale(1,.83+.15*cos(a*2));
 const petal=c.createLinearGradient(0,0,0,-r);
 petal.addColorStop(0,'#ffbd5d');petal.addColorStop(.27,'#fff4d4');
 petal.addColorStop(.62,'#def4ff');petal.addColorStop(1,'#fffffd');
 for(let i=0;i<6;i++){
  c.rotate(tau/6);
  const len=r*(.92+.08*sin(i*7+a));
  c.fillStyle=petal;c.strokeStyle='#9ad6edb0';c.lineWidth=.04*r;
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-.35*r,-.26*r,-.42*r,-.71*r,.1*r,-len);
  c.bezierCurveTo(.21*r,-.81*r,.52*r,-.35*r,0,0);
  c.fill();c.stroke();
  c.strokeStyle='#fffefa';c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(-.06*r,-.38*r,.08*r,-len*.88);c.stroke();
 }
 for(let i=0;i<11;i++){
  c.rotate(tau/11);c.fillStyle=i%2?'#ffc049':'#fff5ae';
  c.beginPath();c.arc(0,.13*r,.067*r,0,tau);c.fill();
 }
 c.fillStyle='#d78d36';c.beginPath();c.arc(0,0,.092*r,0,tau);c.fill();c.restore();
}

export function waterCast(c:Pen,w:number,h:number,t:number,bubble:boolean,eddy:number){
 c.save();
 const x=w/2,y=h/2;
 c.globalAlpha=ramp(t,0,.12)*(1-ramp(t,.68,1));
 // Stagger the individual currents so neighboring cards never look mirrored.

 if(bubble){
  // A lens swells from the waterline, then settles into the shield on the card.
  const rise=ramp(t,0,.48),r=Math.min(w,h)*(.07+.39*rise+.05*sin(rise*Math.PI));
  const cy=h*.79-rise*h*.32;
  glow(c,x,cy,r*1.35,'rgba(86,225,255,.42)');
  pearl(c,x,cy,r);
  c.strokeStyle='#a1ffff';c.lineWidth=1.6;
  for(let i=0;i<3;i++){
   const p=(2*t+i/3)%1;
   c.beginPath();c.ellipse(x,h*.8,w*(.1+.34*p),h*.05*p,0,0,tau);c.stroke();
  }
 }else{
  // The receding tide washes across each party member in turn.
  const front=h*(1.08-1.26*ramp(t,.02,.88));
  glow(c,x,front,w*.6,'rgba(139,255,237,.38)');
  for(let i=0;i<4;i++){
   const line=front+i*10;
   const water=c.createLinearGradient(0,line,0,line+h*.5);
   water.addColorStop(0,'rgba(75,242,255,.16)');water.addColorStop(1,'rgba(3,144,255,0)');
   c.beginPath();
   for(let j=0;j<=60;j++){
    const u=j/60;
    const v=line+h*(.046*sin(7*u-8*t+i+eddy)+.024*cos(14*u+13*t+i*.3)+.008*sin(39*u+13*t));
    c.lineTo(w*(.08+.84*u),v);
   }
   c.strokeStyle=i?'#6be9ff':'#fffef1';c.lineWidth=i?1:2.3;c.stroke();
   c.lineTo(.92*w,h);c.lineTo(.08*w,h);c.closePath();c.fillStyle=water;c.fill();
  }
  for(let i=0;i<5;i++){
   flower(c,x+w*(.34*sin(i*2.41+3*t+eddy)),front+h*(.2+.15*cos(3*t+i*2)),w*(.032+seed(i)*.042),t*4+i);
  }
 }
 for(let i=0;i<22;i++){
  const u=(seed(i+42)+t*.88)%1;
  const px=x+w*((seed(i)-.5)*.85+.054*sin(u*7+i+eddy));
  pearl(c,px,h*(.93-.85*u),(.01+seed(i+5)*.022)*w*sin(u*Math.PI));
 }
 c.restore();
}

function lightShafts(c:Pen,w:number,h:number,t:number,shore:boolean){
 const sun=w*(.45+.05*t);
 c.save();c.globalCompositeOperation='screen';
 const wash=c.createLinearGradient(0,0,0,h);
 wash.addColorStop(0,shore?'#fff1bd85':'#a2f5ff72');
 wash.addColorStop(.5,shore?'#70ecff30':'#35d7ff22');
 wash.addColorStop(1,'#117efa00');c.fillStyle=wash;
 for(let i=0;i<46;i++){
  const k=seed(i)-.5;
  const start=sun+w*(k*.63+.015*sin(3*t+i));
  const end=start+h*(k*1.65+.07*cos(t*5+i)-.15);
  const width=w*(.004+seed(i+8)*.04);
  c.globalAlpha=(.24+.16*sin(8*t+i))*seed(i+37);
  c.beginPath();c.moveTo(start,0);c.lineTo(start+width,0);
  c.lineTo(end+width*2.1,h);c.lineTo(end,h);c.fill();
 }
 // The underside of the rippling surface. Rows compress toward the horizon.
 for(let i=0;i<41;i++){
  const f=i/41;
  const y=h*.2*f*f;
  c.lineWidth=.8+h*.003*seed(i+50);
  c.globalAlpha=(1-f)*(.13+.12*sin(i+7*t));
  c.strokeStyle=shore?'#fff6cf':'#b8fcff';
  c.beginPath();
  for(let j=0;j<=100;j++){
   const u=j/100;
   const crest=sin(21*u+t*4+f*8)+.57*cos(42*u-8*t+f*21)+.25*sin(82*u+12*t+i);
   c.lineTo(w*u,y+h*.012*crest);
  }
  c.stroke();
 }
 c.restore();
 glow(c,sun,0,h*.55,shore?'#fff8cbdf':'#acfaffbe');
}

type Face={x:number;y:number;r:number};
function drifters(c:Pen,w:number,h:number,t:number,fore:boolean,shore:boolean,face?:Face){
 const size=Math.min(w,h);
 c.save();
 for(let i=0;i<(fore?47:130);i++){
  const n=i+(fore?225:0);
  const z=seed(n+3);
  const u=(seed(n+112)+t*(.32+.68*z)*(fore?1.6:1))%1;
  const x=w*seed(n)+size*.038*sin((3+4*z)*u+n);
  const y=h*(1.08-u*1.16);
  const radius=Math.max(.9,size*(fore?.004+.018*z:.001+.006*z));
  c.globalAlpha=Math.min(1,sin(Math.PI*u)*3)*(fore?.66:.48);
  if(face)c.globalAlpha*=ramp(Math.hypot(x-face.x,y-face.y)-radius,face.r,face.r*1.8);
  if(shore&&fore&&i%6===0)flower(c,x,y,radius*1.2,t*4+i);
  else if(i%3===0||fore)pearl(c,x,y,radius);
  else{
   c.fillStyle='#c6faff';c.beginPath();c.arc(x,y,radius*.4,0,tau);c.fill();
  }
 }
 c.restore();
}

export function diveScene(c:Pen,w:number,h:number,t:number,art:HTMLImageElement,shore:boolean){
 const size=Math.min(w,h);
 const surge=ramp(t,.53,.86);
 const water=c.createLinearGradient(0,0,0,h);
 water.addColorStop(0,shore?'#52d8db':'#067ca4');
 water.addColorStop(.37,shore?'#085083':'#082853');
 water.addColorStop(1,shore?'#081334':'#010619');
 c.fillStyle=water;c.fillRect(0,0,w,h);
 lightShafts(c,w,h,t,shore);
 drifters(c,w,h,t,false,shore);
 const x=w*(.49+.016*sin(3*t));
 const y=h*(.18+.35*(1-(1-Math.min(1,t/.8))**2)-(shore?.075*surge:0));
 glow(c,x,y,size*.74,shore?'#8de5ff93':'#1269b591');
 let face:Face|undefined;
 if(art.complete&&art.naturalWidth){
  const scale=Math.min(w*.96/art.naturalWidth,h*.90/art.naturalHeight);
  const pw=art.naturalWidth*scale,ph=art.naturalHeight*scale;
  const left=x-pw/2,top=y-ph/2;
  c.drawImage(art,left,top,pw,ph);
  // Track the eyes in sprite space so bubbles fade before crossing the face.
  face={x:left+pw*(shore ? .77 : .80),y:top+ph*(shore ? .32 : .405),r:Math.min(pw,ph)*.083};
 }
 drifters(c,w,h,t,true,shore,face);
 // Rising bands of foam dissolve the scene back into the battle.
 const surface=h*(1.16-1.44*ramp(t,.71,.986));
 if(surface<1.1*h){
  const fill=c.createLinearGradient(0,surface-h*.05,0,surface+h*.56);
  fill.addColorStop(0,'#dfffffee');fill.addColorStop(.4,'#5ce4f289');fill.addColorStop(1,'#1086e900');
  c.fillStyle=fill;
  for(let i=0;i<5;i++){
   c.beginPath();
   for(let j=0;j<=110;j++){
    const u=j/110;
    c.lineTo(w*u,surface+h*(.09*cos(5*u+9*t+i*.23)+.024*sin(29*u-11*t+i)+i*.016));
   }
   c.strokeStyle=shore?'#fff6dd':'#a3ffff';c.lineWidth=2;c.stroke();
   c.lineTo(w,h);c.lineTo(0,h);c.closePath();
   if(i===0)c.fill();
  }
 }
}
