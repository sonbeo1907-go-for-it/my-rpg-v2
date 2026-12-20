import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,abilityAvailability,createBattle,executeAction,forecastBattleAction,getActor} from '../src/core/battle.js';
import {baseStatValue} from '../src/core/combat-math.js';
import {exclusiveRollRange} from '../src/core/blacksmith-rules.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {criticalChance,criticalDamageMultiplier,resolveCritical} from '../src/core/critical.js';
import {teamResourceState} from '../src/core/team-resources.js';
import {restoreChronicleBattle,snapshotChronicleBattle} from '../src/core/chronicle-combat.js';
import {seededRandom} from '../src/core/random.js';
import {skillPresentation} from '../src/ui/skill-copy.js';

const content=await loadContent();
function battle(party,signatures=[],gearOwner){
 const save=createGameSave(content);
 save.party=[...party];while(save.party.length<4)save.party.push(null);
 save.partyPresets[0].slots=[...save.party];
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 for(const id of signatures){
  const templateId=id+'.signature';
  save.unlockedExclusiveRecipes.push(templateId);
  save.exclusiveGear.push({templateId,statKey:'speed',statValue:exclusiveRollRange(content,'speed').min});
  save.equippedExclusiveGear[id]=templateId;
 }
 const b=createBattle(content,save,'forest_patrol',()=>.99);
 for(const foe of b.actors.filter(a=>a.team==='enemy')){
  foe.hp=foe.stats.maxHp=100000;
  foe.weaknesses=[];
 }
 if(gearOwner)getActor(b,gearOwner).gearEffects=[content.gearEffects.guard_critical];
 return b;
}
const enemy=b=>b.actors.find(a=>a.team==='enemy'&&a.hp>0);
const status=(actor,id)=>actor.statuses.find(item=>item.id===id);
const events=(b,type,abilityId)=>b.events.filter(e=>e.type===type&&e.abilityId===abilityId);
function action(b,actor,abilityId='$defend',target=actor){
 executeAction(b,{actorId:actor.id,abilityId,targetId:target.id});
}
function cast(b,actor,abilityId,target=actor){
 b.queue=[actor.id,...b.actors.filter(a=>a.id!==actor.id&&a.hp>0).map(a=>a.id)];
 b.cursor=0;
 action(b,actor,abilityId,target);
}
function advanceTo(b,condition){
 for(let limit=0;!condition()&&limit<100;limit++)action(b,activeActor(b));
 assert.ok(condition());
}
test('Danisa enters in Ca Truc, counts an ally skill and its follow-up separately and swaps with Defend',()=>{
 const b=battle(['danisa','senya','yukino']),danisa=getActor(b,'danisa'),senya=getActor(b,'senya'),foe=enemy(b);
 const duty=()=>danisa.resourceValues.cleanup_duty;
 const base=baseStatValue(senya,'attack')-8;
 assert.equal(danisa.activeMode,'service');
 assert.equal(baseStatValue(senya,'attack'),base+8);
 cast(b,senya,'$attack',foe);
 assert.equal(duty(),0);
 cast(b,senya,'senya.hunt');
 assert.equal(duty(),2);
 cast(b,danisa,'$defend');
 assert.equal(danisa.activeMode,'service');
 danisa.resourceValues.cleanup_duty=4;
 cast(b,danisa,'$defend');
 assert.equal(danisa.activeMode,'cleanup');
 assert.equal(baseStatValue(senya,'attack'),base);
 assert.equal(resolveRankedAbility(content,danisa,'danisa.finish').effects[0].primaryMultiplier,7.2);
 cast(b,danisa,'danisa.sweep',foe);
 assert.equal(duty(),3);
 assert.equal(status(foe,'danisa_weakened'),undefined);
 cast(b,danisa,'danisa.finish',foe);
 assert.equal(duty(),1);
 assert.equal(abilityAvailability(b,danisa,content.abilities['danisa.finish']).ok,false);
 cast(b,danisa,'danisa.sweep',foe);
 assert.equal(duty(),0);
 assert.equal(danisa.activeMode,'service');
 assert.equal(baseStatValue(senya,'attack'),base+8);
 assert.ok(skillPresentation(content.abilities['danisa.sweep'],danisa,content).facts.some(text=>text.includes('240%')));
});
test('Danisa gains at most one stack from skills and one from follow-ups across both phases of a round',()=>{
 const b=battle(['danisa','senya','yukino','shion']);
 const danisa=getActor(b,'danisa'),senya=getActor(b,'senya'),shion=getActor(b,'shion'),foe=enemy(b);
 const stacks=()=>danisa.resourceValues.cleanup_duty;
 cast(b,senya,'senya.slash',foe);
 assert.equal(stacks(),1);
 cast(b,senya,'senya.hunt');
 assert.equal(events(b,'reaction','yukino.echo').length,1);
 assert.equal(stacks(),2);
 cast(b,shion,'shion.offering');
 assert.equal(events(b,'reaction','yukino.echo').length,1);
 assert.equal(stacks(),2);
 advanceTo(b,()=>b.phase==='extra'&&activeActor(b)===shion);
 action(b,shion,'shion.strike',foe);
 assert.equal(stacks(),2);
 advanceTo(b,()=>b.round===2);
 cast(b,senya,'senya.slash',foe);
 assert.equal(stacks(),3);
 advanceTo(b,()=>b.round===4);
 cast(b,senya,'senya.hunt');
 assert.equal(events(b,'reaction','yukino.echo').length,1);
 assert.equal(stacks(),5);
});

test('Suy Yeu lasts two of each hit target’s main turns regardless of incoming hits or Extra Turns',()=>{
 const b=battle(['danisa','tsukiha']);
 const danisa=getActor(b,'danisa'),tsukiha=getActor(b,'tsukiha'),foe=getActor(b,'enemy_1');
 const foes=b.actors.filter(a=>a.team==='enemy');
 cast(b,danisa,'danisa.sweep',foe);
 for(const target of foes)assert.equal(status(target,'danisa_weakened').remaining,2);
 assert.ok(skillPresentation(content.abilities['danisa.sweep'],danisa,content).facts.some(text=>text.includes('20%')&&text.includes('2 lượt chính')));
 const weakened=content.statuses.danisa_weakened;
 const withoutBonus={...content,statuses:{...content.statuses,[weakened.id]:{...weakened,modifiers:{}}}};
 const comparison={...b,content:withoutBonus,queue:[tsukiha.id],cursor:0};
 const preview=forecastBattleAction(comparison,{actorId:tsukiha.id,abilityId:'tsukiha.burst',targetId:foe.id});
 const baseline=events(preview,'damage','tsukiha.burst').map(e=>e.amount);
 cast(b,tsukiha,'tsukiha.burst',foe);
 const amplified=events(b,'damage','tsukiha.burst').map(e=>e.amount);
 assert.equal(amplified.length,baseline.length);
 assert.ok(amplified.length>1);
 for(const [i,hit] of amplified.entries())assert.ok(Math.abs(hit-baseline[i]*1.2)<2);
 cast(b,tsukiha,'$attack',foe);
 assert.equal(status(foe,'danisa_weakened').remaining,2);
 assert.ok(!b.events.some(e=>e.type==='status_consumed'&&e.statusId==='danisa_weakened'));

 b.extraTurnGrants.add(foe.id);
 b.extraPhaseRequired=true;
 advanceTo(b,()=>b.phase==='extra'&&activeActor(b)===foe);
 assert.equal(status(foe,'danisa_weakened').remaining,1);
 action(b,foe);
 assert.equal(status(foe,'danisa_weakened').remaining,1);
 advanceTo(b,()=>activeActor(b)===foe);
 action(b,foe);
 assert.equal(status(foe,'danisa_weakened'),undefined);
});

test('Suy Yeu refreshes to two turns and old Chronicle statuses migrate into the new timer',()=>{
 const b=battle(['danisa']),danisa=getActor(b,'danisa'),foe=enemy(b);
 cast(b,danisa,'danisa.sweep',foe);
 advanceTo(b,()=>activeActor(b)===foe);
 action(b,foe);
 assert.equal(status(foe,'danisa_weakened').remaining,1);
 cast(b,danisa,'danisa.sweep',foe);
 assert.equal(status(foe,'danisa_weakened').remaining,2);
 assert.equal(status(foe,'danisa_weakened').stacks,1);
 b.random=seededRandom(31);
 Object.assign(status(foe,'danisa_weakened'),{remaining:null,stacks:2});
 const restored=restoreChronicleBattle(content,snapshotChronicleBattle(b));
 const migrated=status(getActor(restored,foe.id),'danisa_weakened');
 assert.equal(migrated.remaining,2);
 assert.equal(migrated.stacks,1);
});

test('Defend gear uses its three-round cooldown and its three subsequent main-turn duration',()=>{
 const b=battle(['danisa'],[],'danisa'),a=getActor(b,'danisa');
 advanceTo(b,()=>activeActor(b)===a);
 const round=b.round;
 action(b,a);
 assert.equal(status(a,'gear_guard_critical').remaining,3);
 assert.equal(criticalChance(a,false,content),.12);
 assert.equal(criticalDamageMultiplier(a,content),1.74);
 assert.equal(a.gearEffectReadyRounds.gear_guard_critical,round+3);
 for(const remaining of [2,1]){
  advanceTo(b,()=>activeActor(b)===a);
  action(b,a);
  assert.equal(status(a,'gear_guard_critical').remaining,remaining);
 }
 advanceTo(b,()=>activeActor(b)===a);
 action(b,a);
 assert.equal(status(a,'gear_guard_critical').remaining,3);
});
test('Soul signatures change Tsukiha hit count and Izuna follows up on a paid Soul cast',()=>{
 const b=battle(['tsukiha','izuna'],['tsukiha','izuna']),tsukiha=getActor(b,'tsukiha'),izuna=getActor(b,'izuna'),foe=enemy(b);
 const souls=teamResourceState(b,tsukiha,'sword_soul');
 souls.value=4;
 cast(b,tsukiha,'tsukiha.burst',foe);
 assert.equal(events(b,'damage','tsukiha.burst').length,5);
 assert.equal(criticalChance(tsukiha,false,content),.1);
 assert.equal(criticalDamageMultiplier(tsukiha,content),1.7);
 souls.value=4;
 cast(b,izuna,'izuna.burst',foe);
 assert.equal(events(b,'reaction','izuna.burst').length,1);
 const targets=b.actors.filter(a=>a.team==='enemy');
 targets[0].hp=1;
 izuna.cooldowns={};
 souls.value=4;
 cast(b,izuna,'izuna.burst',targets[1]);
 assert.equal(events(b,'reaction','izuna.burst').length,2);
});
test('Chiyoko pays current MP, gains Souls, and receives the mode-critical bonuses',()=>{
 const b=battle(['chiyoko'],['chiyoko']),chiyoko=getActor(b,'chiyoko');
 const souls=teamResourceState(b,chiyoko,'sword_soul');
 chiyoko.mp=41;
 cast(b,chiyoko,'chiyoko.awaken');
 assert.equal(chiyoko.activeMode,'ancestral_edge');
 assert.equal(chiyoko.mp,20);
 assert.ok(souls.value>=2);
 assert.equal(criticalChance(chiyoko,false,content),.2);
 assert.equal(criticalDamageMultiplier(chiyoko,content),1.9);
});
test('Miyuki gains crit in form and only her burst gains the extra crit damage',()=>{
 const b=battle(['miyuki'],['miyuki']),miyuki=getActor(b,'miyuki');
 teamResourceState(b,miyuki,'sword_soul').value=6;
 advanceTo(b,()=>b.round===2);
 assert.equal(miyuki.activeMode,'soul_tide');
 assert.equal(criticalChance(miyuki,false,content),.25);
 const burst=content.abilities['miyuki.burst'].effects[0];
 assert.equal(resolveCritical(b,miyuki,burst,{skillId:'miyuki.burst'},false,false,true).multiplier,2);
 assert.equal(resolveCritical(b,miyuki,burst,{skillId:'miyuki.strike'},false,false,true).multiplier,1.5);
});
test('Susanoo accrues guard at completed rounds up to five, while Senya grants scaling crit',()=>{
 const b=battle(['susanoo','senya'],['susanoo','senya']),susanoo=getActor(b,'susanoo'),senya=getActor(b,'senya');
 assert.equal(baseStatValue(susanoo,'defense'),(susanoo.baseStats??susanoo.stats).defense+12);
 cast(b,senya,'senya.hunt');
 assert.equal(status(senya,'senya_signature_critical').remaining,3);
 assert.equal(criticalChance(senya,false,content),baseStatValue(senya,'attack')/150);
 advanceTo(b,()=>b.round===7);
 assert.equal(baseStatValue(susanoo,'defense'),(susanoo.baseStats??susanoo.stats).defense+32);
 assert.equal(baseStatValue(susanoo,'resistance'),(susanoo.baseStats??susanoo.stats).resistance+32);
});
test('Yukino creates one Soul and restores party MP at turn start, then applies her follow-up debuff',()=>{
 const b=battle(['yukino','senya'],['yukino']),yukino=getActor(b,'yukino'),senya=getActor(b,'senya'),foe=enemy(b);
 senya.mp=10;
 advanceTo(b,()=>b.round===2&&activeActor(b)===yukino);
 assert.ok(b.events.some(event=>event.type==='mp_restore'&&event.sourceId===yukino.id&&event.targetId===senya.id&&event.amount===Math.ceil(senya.stats.maxMp*.06)));
 assert.equal(teamResourceState(b,yukino,'sword_soul').value,2);
 cast(b,senya,'senya.hunt');
 assert.equal(events(b,'reaction','yukino.echo').length,1);
 assert.equal(status(foe,'yukino_signature_fracture').remaining,3);
});

test('Akane receives signature crit only when an Extra Turn is really granted',()=>{
 const b=battle(['clara','akane'],['akane']),clara=getActor(b,'clara'),akane=getActor(b,'akane');
 assert.equal(criticalChance(akane,false,content),0);
 cast(b,clara,'clara.expedition',akane);
 assert.ok(b.extraTurnGrants.has(akane.id));
 assert.equal(criticalChance(akane,false,content),.15);
 assert.equal(criticalDamageMultiplier(akane,content),1.8);
 advanceTo(b,()=>b.round===2);
 assert.equal(criticalChance(akane,false,content),0);
});

test('Eri gains signature crit damage from the previous round’s actual Soul spend',()=>{
 const b=battle(['eri','tsukiha'],['eri']),eri=getActor(b,'eri'),tsukiha=getActor(b,'tsukiha');
 const souls=teamResourceState(b,eri,'sword_soul');
 souls.value=4;
 cast(b,tsukiha,'tsukiha.burst',enemy(b));
 assert.equal(criticalDamageMultiplier(eri,content),1.5);
 advanceTo(b,()=>b.round===2);
 assert.equal(criticalDamageMultiplier(eri,content),1.98);
 assert.ok(status(eri,'eri_palette'));
 advanceTo(b,()=>b.round===3);
 assert.equal(criticalDamageMultiplier(eri,content),1.5);
});
