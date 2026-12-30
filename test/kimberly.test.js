import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,getActor,abilityAvailability} from '../src/core/battle.js';
import {battleBaseStat,battleStat} from '../src/core/stat-values.js';
import {criticalChance} from '../src/core/critical.js';
import {passivePresentation,skillPresentation} from '../src/ui/skill-copy.js';

const d=await loadContent();
const setup=(roll=.99)=>{
 const save=createGameSave(d);
 save.unlockedCharacterIds.push('kimberly');
 save.party=['kimberly',null,null,null];
 save.partyPresets[0].slots=[...save.party];
 const b=createBattle(d,save,'forest_patrol',()=>roll);
 const k=getActor(b,'kimberly');
 const foes=b.actors.filter(a=>a.team==='enemy'),enemy=foes[0];
 for(const f of foes){
  f.hp=f.stats.maxHp=50000;f.weaknesses=[];f.damageTypeWeaknesses=[];
  for(const stats of [f.stats,f.baseStats].filter(Boolean))stats.attack=stats.magic=stats.resistance=1;
 }
 function next(){
  for(let i=0;i<12&&activeActor(b)!==k;i++)executeAction(b,{actorId:activeActor(b).id,abilityId:'$attack',targetId:k.id});
  assert.equal(activeActor(b).id,k.id);
 }
 const cast=(abilityId)=>{next();executeAction(b,{actorId:k.id,abilityId,targetId:abilityId==='$defend'?k.id:enemy.id});};
 const base=()=>battleBaseStat(d,k,'magic');
 const status=id=>enemy.statuses.find(s=>s.id===id);
 return {k,b,enemy,next,cast,base,status};
};

test('Kimberly belongs to the academy and her recruitment and skill descriptions are live',()=>{
 const {k}=setup();
 assert.equal(k.affiliation,'magic_academy');
 assert.equal(k.roleGroup,'sorcerer');
 assert.ok(d.banners.standard.characterPool.includes(k.id));
 assert.match(passivePresentation(k,d).facts.join(' '),/17.5%.*80%.*160 MAG/);
 for(const [i,id] of k.abilities.entries()){
  const s=d.abilities[id];
  assert.deepEqual([s.cost.mp,s.cooldown],[[20,3],[6,0],[10,1]][i]);
  assert.ok(skillPresentation(s,k,d).facts.join(' ').includes([250,200,420][i]+'% MAG'));
 }
});

test('Distillation starts before the hit, lasts five rounds, and expires without removing essence',()=>{
 const {b,k,cast,base,next,status}=setup();
 const skill=d.abilities['kimberly.retort'];
 cast(skill.id);
 assert.equal(k.mp,120);
 assert.equal(k.modeExpiresAfterRound,5);
 assert.equal(criticalChance(k,false,d),.12);
 assert.equal(base(),50);
 assert.equal(status('kimberly_res_down').remaining,6);
 assert.ok(b.events.findIndex(e=>e.type==='mode_enter')<b.events.findIndex(e=>e.type==='damage'));
 assert.equal(b.events.find(e=>e.type==='status_resisted').chance,.25);
 next();
 assert.equal(k.cooldowns[skill.id],3);
 cast('kimberly.solvent');
 assert.equal(status('kimberly_dilution').remaining,3);
 assert.equal(battleStat(d,b.actors.find(a=>a.team==='enemy'),'attack'),.8);
 cast('kimberly.catalyst');
 assert.equal(status('danisa_weakened').remaining,3);
 assert.equal(base(),60);
 cast('$defend');next();
 assert.equal(k.cooldowns[skill.id],0);
 assert.equal(abilityAvailability(b,k,skill).ok,false);
 assert.ok(!status('kimberly_dilution'));
 cast('$defend');next();
 assert.equal(b.round,6);
 assert.equal(base(),50);
 assert.equal(criticalChance(k,false,d),0);
 assert.ok(!status('danisa_weakened'));
 assert.equal(status('kimberly_res_down').remaining,1);
 assert.equal(abilityAvailability(b,k,skill).ok,true);
 cast(skill.id);
 assert.equal(base(),65);
});

test('Basic attack stuns for two turns, successful debuffs and stuns are counted separately up to four',()=>{
 const {k,b,cast,base,next,status}=setup(.01);
 cast('$attack');
 assert.equal(base(),40);
 assert.ok(status('stunned'));
 next();
 assert.equal(status('stunned').remaining,1);
 cast('$defend');next();
 assert.equal(status('stunned'),undefined);
 cast('kimberly.solvent');
 assert.equal(k.resourceValues.essence,3);
 assert.equal(b.events.filter(e=>e.type==='resource'&&e.resource==='essence').length,2);
 cast('kimberly.solvent');
 assert.equal(base(),55);
 cast('kimberly.catalyst');
 assert.equal(k.resourceValues.essence,4);
 assert.equal(base(),55);
 assert.equal(setup().base(),35);
});

test('Wards, control immunity and resisted stun cannot produce essence',()=>{
 const {enemy,cast,base,status}=setup(.01);
 enemy.statuses.push({id:'effect_ward',sourceId:enemy.id,remaining:null,charges:2,stacks:1});
 cast('kimberly.solvent');
 assert.equal(base(),35);
 assert.ok(!status('kimberly_dilution')&&!status('stunned'));
 enemy.controlImmunities=['stun'];
 cast('kimberly.catalyst');
 assert.equal(base(),40);
 assert.ok(status('danisa_weakened')&&!status('stunned'));
 const resisted=setup(.81);
 resisted.k.stats.magic=200;
 resisted.cast('$attack');
 assert.equal(resisted.b.events.find(e=>e.type==='status_resisted').chance,.8);
 assert.equal(resisted.k.resourceValues.essence,0);
});
