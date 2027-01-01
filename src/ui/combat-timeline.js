// Pure presentation plan. Reads resolved outcomes; never rolls RNG or changes combat.
export const COMBAT_COLORS={plain:'#e4d5b0',fire:'#ff9861',water:'#69caff',earth:'#c4b17b',wind:'#8ce4bc',thunder:'#d8a3ff',light:'#fff0a3',dark:'#bf91ed',moon:'#d5edff',sword_soul:'#83caff'};
const custom=skill=>/^(ashlyn|cosmic|academic|hero|nature|edict|iaido|angelica|anabel|moonlight|fairytale|yinguang)_/.test(skill?.presentation??'');
// Presentation clocks only: hit feedback and its cut share exactly one timestamp.
export function iaidoHitDelay(presentation,index,speed='normal',reduced=false){
 if(reduced)return 0;
 const beats=presentation==='iaido_eclipse'?[220,325,430,535,640,1020]:presentation==='iaido_twin'?[80,260]:presentation==='iaido_draw'?[130]:[0,95];
 return Math.round((beats[index]??index*105)*(speed==='fast'?.45:1));
}
export function anabelHitDelay(presentation,speed='normal',reduced=false){return reduced?0:presentation==='anabel_dawn'?(speed==='fast'?100:220):0;}
const isMoonHit=event=>event.type==='damage'&&!event.periodic&&(event.element==='moon'||event.elements?.includes('moon'))&&(event.amount>0||event.absorbed>0);
const silverEchoRings=[
 {gatherAt:45,releaseAt:445,impactAt:595},
 {gatherAt:155,releaseAt:585,impactAt:735},
 {gatherAt:265,releaseAt:725,impactAt:875},
];
const flynnCast='moonlight_flynn',flynnCommand='moonlight_flynn_command';
const lunarSkills=new Map([
 ['luna.lament',{presentation:'lunar_petals',area:true,duration:460}],
 ['luna.promise',{presentation:'lunar_petals',area:true,duration:460}],
 ['luna.pulse',{presentation:'lunar_horizon',area:true,duration:620}],
 ['shashthi.pulse',{presentation:'lunar_rite',area:true,duration:440}],
 ['elsavetta.dawn',{presentation:'lunar_lantern',area:true,duration:420}],
 ['maria.judgment',{presentation:'lunar_sin',area:false,duration:430}],
]);
const lunarOrders=new Map([
 ['bianca.harvest',{presentation:'lunar_wax',area:false,beat:125,gap:155,duration:390}],
 ['phyllis.requiem',{presentation:'lunar_vigil',area:true,beat:145,gap:170,duration:400}],
 ['maria.judgment',{presentation:'lunar_sin',area:false,gap:220,duration:540}],
]);

export function combatTimeline(events,content,{speed='normal',reduced=false}={}){
 const frames=[],actions=new Map(),passives=new Set(),casts=[],reactionRows=new Map();
 let cursor=0,lastImpact=-100;
 const advance=reduced?0:speed==='fast'?45:95;
 const pauseBeforeImpact=reduced?0:speed==='fast'?35:85;
 const settle=reduced?0:speed==='fast'?45:90, retreat=reduced?0:speed==='fast'?60:125;
 const reactionIn=reduced?0:speed==='fast'?100:150, reactionOut=reduced?0:speed==='fast'?145:220;
 const reactionHold=500;
 const scaleBeat=ms=>reduced?0:Math.round(ms*(speed==='fast'?.45:1));
 const flynnBeat=scaleBeat(200),commandBeat=scaleBeat(500);
 const echoRings=silverEchoRings.map(({gatherAt,releaseAt,impactAt})=>({gatherAt:scaleBeat(gatherAt),releaseAt:scaleBeat(releaseAt),impactAt:scaleBeat(impactAt)}));
 const echoContact=echoRings.at(-1).impactAt;
 const lead=advance+pauseBeforeImpact,step=reduced?0:speed==='fast'?25:85,duration=reduced?50:speed==='fast'?125:300;
 const sharedDuration=reduced||speed==='fast'?duration:440;
 const sharedStep=reduced||speed==='fast'?step:115;
 const add=(event,kind,at,extra={})=>frames.push({...event,kind,at:reduced?0:at,duration,...extra,id:String(event.key??event.visualId??events.indexOf(event))+':'+kind+':'+frames.length});
 for(const event of events){
  if(event.type==='ability_cast'||event.type==='reaction'){
   const skill=content.abilities[event.abilityId],reaction=event.type==='reaction';
   const commander=event.moonlight&&reaction?actions.get(event.commanderId):null;
   const flynnOrder=commander?.presentation===flynnCast;
   const lunarOrder=commander&&lunarOrders.get(commander.abilityId);
   const lunar=lunarOrder??lunarSkills.get(event.abilityId);
   const presentation=lunar?.presentation??(flynnOrder?flynnCommand:event.presentation??skill?.presentation);
   const reactionGap=reaction?Math.max(step,scaleBeat(lunarOrder?.gap??0),skill?.presentationFollowUpDelayMs??0):step;
   const commandStart=flynnOrder&&commander.impactAt!==undefined?commander.impactAt+commandBeat-lead:0;
   const previous=casts.at(-1);
   const handoff=previous ? previous.contactAt+settle+retreat : 0;
   const start=Math.max(cursor,lastImpact+(lastImpact<0?0:reactionGap),commandStart,handoff);
   const attack=event.attack??skill?.effects?.some(effect=>effect.type==='damage')??true;
   const action={start,abilityId:event.abilityId,presentation,lunar,custom:Boolean(lunar)||custom({presentation}),targetId:event.targetId,targetIds:event.targetIds??[],area:skill?.target!=='random_enemies'&&(event.area??(skill?.target?.startsWith('all_')||skill?.target==='enemy_splash')),primary:skill?.effects?.some(effect=>effect.primaryMultiplier!==undefined||effect.to==='primary'),automatic:event.automaticCast};
   const skillName=skill?.name??(!reaction?event.label:undefined)??(event.abilityId==='$defend'?'Phòng thủ':'Đánh thường');
   const label=reaction?event.label??(event.kind==='counter'?'Phản Công':'Liên kích'):event.label??skillName;
   const cue={sourceId:event.sourceId,label,skillName:reaction?skill?.name:skillName,reaction,automatic:action.automatic};
   actions.set(event.sourceId,action);cursor=start+lead;
   add(event,'source',start,{attack,automatic:action.automatic,label,reaction,reactionKind:reaction?event.kind:undefined,cue});
   const frame=frames.at(-1);
   const echo=action.presentation==='yinguang_echo';
   if(reaction){
    const hold=echo?Math.max(reactionHold,lead+echoContact-reactionIn):reactionHold;
    frame.duration=reactionIn+hold+reactionOut;
    frame.reactionMotion={enter:reactionIn,hold,exit:reactionOut};
    const rows=reactionRows.get(event.sourceId)??[];
    const free=rows.findIndex(end=>end<=frame.at);
    frame.reactionRow=free===-1?rows.length:free;
    rows[frame.reactionRow]=frame.at+frame.duration;
    reactionRows.set(event.sourceId,rows);
   }
   Object.assign(action,{frame,cue,contactAt:start+lead+(echo?echoContact:0)});
   casts.push(action);
   if(!reduced&&presentation?.startsWith('ares_'))action.custom=true;
   if(!reduced&&presentation?.startsWith('morskaya_')){
    const dive=presentation==='morskaya_depths',bubble=presentation==='morskaya_bubble';
    const duration=scaleBeat(dive?2850:bubble?940:1360);
    if(dive)add(event,'cinema',start+lead,{presentation,duration});
    else for(const [index,targetId] of action.targetIds.entries()){
     add(event,'water',start+lead+scaleBeat(index*52),{presentation,targetId,duration});
    }
    action.custom=true;
    // Hold all support events, including the ward and on-heal effects, until the water reaches the party.
    cursor=action.contactAt=start+lead+scaleBeat(dive?2440:bubble?370:640);
   }
   if(!reduced&&presentation?.startsWith('ashlyn_')){
    const scene=event.abilityId==='cinder.coach'?'ashlyn_coach':presentation;
    const duration=scaleBeat(scene==='ashlyn_midnight'?2400:scene==='ashlyn_pendulum'?940:1150);
    add(event,'cinema',start+lead,{presentation:scene,duration});
    action.strikes=new Map();
    action.contactAt=start+lead+Math.round(duration*(scene==='ashlyn_midnight'?.81:.55));
   }
   if(['nikola.arc','nikola.coil','nikola.dawn'].includes(event.abilityId)){
    action.custom=true;
    action.primary=action.area;
    const coil=event.abilityId==='nikola.coil',dawn=event.abilityId==='nikola.dawn';
    const main=coil?event.sourceId:event.targetId;
    const targets=new Set([main,...(event.targetIds??[])]);
    for(const targetId of targets){
     const primary=targetId===main;
     const presentation=primary?(coil?'nikola_coil':dawn?'nikola_dawn':'nikola_arc'):'nikola_ray';
     const duration=reduced?80:scaleBeat(primary?(dawn?880:690):530);
     const delay=scaleBeat(primary?0:145);
     const contactDelay=reduced?0:Math.round(duration*.35);
     add(event,'signature',start+lead+delay,{presentation,custom:true,targetId,area:false,duration,contactDelay});
     action.contacts??=new Map();
     action.contacts.set(targetId,start+lead+delay+contactDelay);
    }
   }
   if(echo){
    add(event,'signature',start+lead,{presentation:action.presentation,area:true,custom:true,contactDelay:echoContact,echoRings,
      duration:reduced?150:scaleBeat(1160)});
   }
   if(!reduced&&['iaido_draw','iaido_eclipse'].includes(action.presentation)){
    const hilt=action.presentation==='iaido_draw';
    add(event,'anticipation',start+lead,{presentation:hilt?'iaido_hilt':'iaido_still',area:!hilt,custom:true,targetId:hilt?event.sourceId:event.targetId});
    frames.at(-1).duration=hilt?iaidoHitDelay(action.presentation,0,speed):speed==='fast'?80:180;
   }
   if(action.presentation==='anabel_command'){add(event,'signature',start+lead,{presentation:action.presentation,custom:true,area:false,targetId:action.presentation==='anabel_command'?event.sourceId:event.targetId,contactDelay:anabelHitDelay(action.presentation,speed,reduced)});frames.at(-1).duration=reduced?80:speed==='fast'?340:660;}
   if(action.presentation==='iaido_awaken'){add(event,'signature',start+lead,{presentation:action.presentation,area:false,custom:true,targetId:event.sourceId});frames.at(-1).duration=reduced?80:speed==='fast'?420:900;}
   if(action.presentation?.startsWith('fairytale_')){add(event,'signature',start+lead,{presentation:action.presentation,area:false,custom:true,targetId:event.sourceId});frames.at(-1).duration=reduced?80:speed==='fast'?220:650;}
   if(action.presentation==='edict_interdict'){
    const targets=[...new Set(event.targetIds??(event.targetId?[event.targetId]:[]))];
    if(targets.length){
     add({...event,targetId:targets[0]},'signature',start+lead,{presentation:'edict_interdict',area:true,custom:true,element:'earth'});
     frames.at(-1).duration=reduced?80:speed==='fast'?240:680;
     for(const targetId of targets){add({...event,targetId},'signature',start+lead+(reduced?0:speed==='fast'?60:180),{presentation:'edict_seal',area:false,custom:true,element:'earth'});frames.at(-1).duration=reduced?80:speed==='fast'?180:460;}
    }
   }
   if(!action.custom&&action.area&&attack){
    const types=[...new Set((skill?.effects??[]).filter(effect=>effect.type==='damage').map(effect=>effect.damageType))];
    for(const damageType of types)add(event,'formation',start+lead,{damageType,duration:sharedDuration,element:skill.effects.find(effect=>effect.type==='damage'&&effect.damageType===damageType)?.element});
   }
   continue;
  }
  if(!reduced&&event.type==='mode_enter'&&event.mode==='cinderella'){
   const duration=scaleBeat(1920);
   add(event,'cinema',cursor,{presentation:'ashlyn_transform',duration});
   cursor+=Math.round(duration*.76);
   continue;
  }
  const exitAction=event.type==='mode_exit'&&event.mode==='silver_form'?actions.get(event.sourceId):null;
  if(exitAction?.presentation==='yinguang_echo'){
   add(event,'silver_exit',exitAction.contactAt+scaleBeat(285),{duration:reduced?80:scaleBeat(420)});
   continue;
  }
  if(event.type==='passive'||event.type==='skill_base_bonus'||event.type==='mode_exit'||event.type==='agony_enter'||event.type==='agony_return') {const label=event.label??content.characters[event.sourceId]?.passive?.name??'Nội tại',key=event.sourceId+':'+label;if(!passives.has(key)){passives.add(key);add(event,'passive',Math.max(cursor,lastImpact+35),{label,duration:sharedDuration});}continue;}
  if(!['damage','dodge','heal','mp_restore','shield','status','effect_blocked','cleanse','dispel','hp_spent','revive'].includes(event.type))continue;
  const action=actions.get(event.sourceId);
  let at=Math.max(cursor,action? action.start+lead+(action.presentation?.startsWith('anabel_')?anabelHitDelay(action.presentation,speed,reduced):action.presentation?.startsWith('iaido_')?iaidoHitDelay(action.presentation,event.hitIndex??0,speed,reduced):(event.hitIndex??0)*(action.custom?step:sharedStep)):0);
  if(!reduced&&action?.presentation?.startsWith('ares_')&&!event.periodic&&
     (!event.abilityId||event.abilityId===action.abilityId)&&(event.type==='damage'||event.type==='dodge')){
   const twin=action.presentation==='ares_twin';
   const duration=scaleBeat(twin?515:940),contactDelay=Math.round(duration*.4);
   const landed=event.type==='damage'&&(event.amount>0||event.absorbed>0);
   const strike=action.cuts??0;
   action.cuts=strike+1;
   at=Math.max(at,action.start+lead+strike*scaleBeat(305));
   add(event,'signature',at,{presentation:action.presentation,area:false,custom:true,duration,contactDelay,
    reverse:strike%2===1,shake:landed?scaleBeat(twin?155:290):0});
   at+=contactDelay;
  }
  if(action?.contacts&&!event.periodic&&(!event.abilityId||event.abilityId===action.abilityId))at=action.contacts.get(event.targetId)??at;
  if(action?.strikes&&!event.periodic&&event.abilityId===action.abilityId){
   const n=action.strikes.get(event.targetId)??0;
   const impact=event.abilityId==='ashlyn.midnight'?(event.primaryOnly?1944:n?1120:405):520;
   if(['damage','dodge'].includes(event.type))action.strikes.set(event.targetId,n+1);
   at=Math.max(at,action.start+lead+scaleBeat(impact));
  }
  const moonHit=isMoonHit(event);
  const lunar=action?.lunar&&event.abilityId===action.abilityId&&!event.periodic&&action.lunar;
  const silverHit=action?.presentation?.startsWith('yinguang_')&&event.abilityId===action.abilityId&&['damage','dodge'].includes(event.type)&&!event.periodic;
  if(silverHit&&action.presentation==='yinguang_echo'){
   at=action.contactAt;
  }else if(silverHit){
   const hitIndex=event.hitIndex??0;
   const primary=event.targetId===action.targetId;
   const sweep=action.presentation==='yinguang_dual';
   const side=action.targetIds.indexOf(event.targetId)<action.targetIds.indexOf(action.targetId)?'left':'right';
   const contactDelay=sweep?scaleBeat(135):0;
   const beat=sweep?135+hitIndex*345:primary?0:155;
   at=action.start+lead+scaleBeat(beat);
   action.silverStrikes??=new Set();
   const key=sweep?(reduced?0:hitIndex):event.targetId;
   if(!action.silverStrikes.has(key)){
    action.silverStrikes.add(key);
    add(event,'signature',at-contactDelay,{presentation:action.presentation,area:sweep,custom:true,primary,side,contactDelay});
    frames.at(-1).duration=reduced?100:scaleBeat(sweep?440:455);
   }
  }
  if(lunar&&event.type==='damage'&&(event.amount>0||event.absorbed>0)){
   const hitIndex=event.hitIndex??0;
   if(lunar.beat)at=Math.max(at,action.start+lead+hitIndex*scaleBeat(lunar.beat));
   action.lunarHits??=new Set();
   const beat=reduced?0:hitIndex;
   const key=lunar.area?beat:event.targetId+':'+beat;
   if(!action.lunarHits.has(key)){
    action.lunarHits.add(key);
    add(event,'signature',at,{presentation:lunar.presentation,area:lunar.area,custom:true});
    frames.at(-1).duration=reduced?80:scaleBeat(lunar.duration);
   }
  }
  if(action?.presentation==='lunar_petals'&&action.abilityId==='luna.promise'&&event.type==='status'&&event.statusId==='luna_promise'&&!action.promiseLight){
   action.promiseLight=true;
   add(event,'signature',at,{presentation:'lunar_petals',area:true,custom:true,lunarBoon:true});
   frames.at(-1).duration=reduced?80:scaleBeat(360);
  }
  if(action?.presentation===flynnCast&&(moonHit||action.signature&&(event.type==='damage'||event.type==='dodge'))){
   const impact=at;
   at=Math.max(at,action.start+lead+flynnBeat);
   action.impactAt=Math.max(action.impactAt??0,at);
   if(moonHit&&!action.signature){
    action.signature=true;
    const targetId=action.targetId??event.targetId;
    if(!reduced){
     add(event,'signature',Math.max(impact,at-flynnBeat),{presentation:'moonlight_flynn_right',area:true,custom:true,targetId});
     frames.at(-1).duration=speed==='fast'?250:480;
    }
    add(event,'signature',at,{presentation:reduced?'moonlight_flynn_pair':'moonlight_flynn_left',area:true,custom:true,targetId});
    frames.at(-1).duration=reduced?80:speed==='fast'?280:560;
   }
  }
  if(['heal','mp_restore','revive'].includes(event.type)&&lastImpact>=0)at=Math.max(at,lastImpact+step/2);
  if((event.type==='damage'||event.type==='dodge')&&(/^(hero|nature)_/.test(action?.presentation??''))&&!action.signature){action.signature=true;add(event,'signature',at,{presentation:action.presentation,area:action.area,custom:true});frames.at(-1).duration=reduced?80:speed==='fast'?190:560;}
  if((event.type==='damage'||event.type==='dodge')&&action?.presentation?.startsWith('iaido_')){action.iaidoHits??=new Set();const key=event.hitIndex??0;if(!action.iaidoHits.has(key)){action.iaidoHits.add(key);add(event,'signature',at,{presentation:action.presentation,area:Boolean(action.area&&!event.primaryOnly),custom:true});frames.at(-1).duration=reduced?80:speed==='fast'?100:event.primaryOnly?400:action.presentation==='iaido_twin'?(key%2?190:240):200;}}
  if((event.type==='damage'||event.type==='dodge')&&action?.presentation==='anabel_dawn'&&!action.signature){action.signature=true;const contactDelay=anabelHitDelay(action.presentation,speed,reduced);add(event,'signature',at-contactDelay,{presentation:action.presentation,area:false,custom:true,contactDelay});frames.at(-1).duration=reduced?80:speed==='fast'?340:660;}
  if((event.type==='damage'||event.type==='dodge')&&['anabel_slash','anabel_cleave'].includes(action?.presentation)&&!action.signature){action.signature=true;add(event,'signature',at,{presentation:action.presentation,area:false,custom:true});frames.at(-1).duration=reduced?80:speed==='fast'?180:action.presentation==='anabel_cleave'?430:320;}
  if((event.type==='damage'||event.type==='dodge')&&action?.presentation?.startsWith('moonlight_')&&action.presentation!==flynnCast){
   const noelle=action.presentation==='moonlight_noelle';
   const local=['moonlight_seed','moonlight_eclipse'].includes(action.presentation)||(noelle&&moonHit);
   const key=local?event.targetId:'area';
   const eligible=noelle?event.type==='damage'&&(event.amount>0||event.absorbed>0):action.presentation!==flynnCommand||moonHit;
   if(eligible){
    action.moonlightTargets??=new Set();
    if(!action.moonlightTargets.has(key)){
     action.moonlightTargets.add(key);
     add(event,'signature',at,{presentation:noelle&&!moonHit?'moonlight_storm':action.presentation,area:!local,custom:true});
     frames.at(-1).duration=reduced?80:speed==='fast'?240:620;
    }
   }
  }
  const castContact=action&&!event.periodic&&(!event.abilityId||event.abilityId===action.abilityId);
  if(castContact)action.contactAt=Math.max(action.contactAt,at);
  if(event.type==='damage'||event.type==='dodge')lastImpact=Math.max(lastImpact,at);
  const kind=event.type==='damage'?event.amount>0?'hurt':event.absorbed>0?'block':'zero':event.type;
  add(event,kind,at,{duration:action?.custom?duration:sharedDuration,custom:(action?.lunar?Boolean(lunar)&&event.type==='damage':action?.custom)&&(action.presentation!==flynnCast||moonHit)&&!event.periodic&&(!event.automatic||lunar||/^(moonlight|yinguang)_/.test(action.presentation??'')),primary:Boolean(action?.primary&&event.targetId===action.targetId),cue:castContact?action.cue:undefined});
 }
 // The card completes its advance before contact and stays forward through the last hit.
 for(const action of casts)if(!reduced&&!action.automatic){
  action.frame.motion={advance,holdUntil:action.contactAt-action.start+settle,retreat};
 }
 const tail=frames.map(frame=>Math.max(frame.duration,frame.motion?frame.motion.holdUntil+frame.motion.retreat:0)+frame.at+20);
 return {frames,duration:Math.max(reduced?60:speed==='fast'?180:620,...tail)};
}
export function combatFeedbackDuration(events,content,speed,reduced=false){return combatTimeline(events,content,{speed,reduced}).duration;}
