import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,forecastBattleAction,getActor} from '../src/core/battle.js';
import {battleBaseStat,battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {criticalChance,resolveCritical} from '../src/core/critical.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {blueprintRecipeUnlocked,buyExclusiveRecipe} from '../src/core/blueprint-shop.js';

const content=await loadContent();
const signatureIds={
 aurora:'aurora.thunder_conduit',heimdall:'heimdall.ancestral_medallion',
 sylva:'sylva.azurius_scale',sandra:'sandra.edict_seal',
 belochkin:'belochkin.expedition_standard',melpiphia:'melpiphia.tide_vessel',
};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' != '+expected);
function campaign(party,gear=[]){
 const save=createGameSave(content);
 save.party=[...party];
 save.partyPresets[0].slots=[...party];
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 for(const id of gear){
  const templateId=signatureIds[id];
  save.unlockedExclusiveRecipes.push(templateId);
  save.exclusiveGear.push({templateId,statKey:'speed',statValue:5});
  save.equippedExclusiveGear[id]=templateId;
 }
 return save;
}
function start(party,gear=[],options={}){
 return createBattle(content,campaign(party,gear),'forest_patrol',()=>.99,options);
}
const actor=(b,id)=>getActor(b,id);
const status=(a,id)=>a.statuses.find(s=>s.id===id);
function aim(b,a){
 b.queue=[a.id,...b.actors.filter(other=>other.id!==a.id&&other.hp>0).map(other=>other.id)];
 b.cursor=0;
}
function cast(b,a,abilityId,target=a){
 aim(b,a);
 executeAction(b,{actorId:a.id,abilityId,targetId:target.id});
}
function advance(b,targetRound){
 for(let n=0;n<100&&b.round<targetRound;n++){
  const a=activeActor(b);
  executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});
 }
 assert.equal(b.round,targetRound);
}

test('all six signatures open normally through blueprint recipes',()=>{
 for(const id of Object.values(signatureIds)){
  const template=content.exclusiveGear[id];
  const save=createGameSave(content);
  assert.equal(blueprintRecipeUnlocked(save,template),false);
  save.blueprints=10;
  assert.equal(blueprintRecipeUnlocked(buyExclusiveRecipe(save,content,id),template),true);
 }
});

test('Aurora preserves ranked MAG and doubles duration, Heimdall gains crit through the fifth round',()=>{
 const b=start(['aurora','heimdall','arthur'],['aurora','heimdall']);
 const a=actor(b,'aurora'),h=actor(b,'heimdall'),ally=actor(b,'arthur');
 a.skillRanks={'aurora.amplify':5};
 cast(b,a,'aurora.amplify',ally);
 const relay=status(ally,'aurora_signature_amplified');
 assert.equal(relay.remaining,4);
 near(relay.appliedModifiers.magic,.25*1.05**4);
 near(criticalChance(ally,false,content),battleBaseStat(content,ally,'magic')/150);
 cast(b,h,'heimdall.vitality');
 assert.equal(status(h,'heimdall_signature_vitality').expiresAfterRound,5);
 assert.equal(criticalChance(h,false,content),.5);
 advance(b,5);
 assert.ok(status(h,'heimdall_signature_vitality'));
 advance(b,6);
 assert.equal(status(h,'heimdall_signature_vitality'),undefined);
 assert.equal(criticalChance(h,false,content),0);
});

test('Sylva receives MAG and scaled crit only while Azurius is active',()=>{
 const b=start(['sylva','arthur'],['sylva']),s=actor(b,'sylva');
 assert.equal(criticalChance(s,false,content),0);
 cast(b,s,'sylva.call');
 const base=battleBaseStat(content,s,'magic');
 near(battleStat(content,s,'magic'),base*1.6);
 near(criticalChance(s,false,content),base/150);
 advance(b,4);
 assert.equal(s.activeMode,undefined);
 assert.equal(criticalChance(s,false,content),0);
});

test('Sandra gains 3-round cooldown and a 4-round buff in PvE, including forecast, and original effects in PvP',()=>{
 const b=start(['sandra','arthur'],['sandra']),s=actor(b,'sandra');
 const command={actorId:s.id,abilityId:'sandra.interdict',targetId:'enemy_0'};
 aim(b,s);
 forecastBattleAction(b,command);
 assert.equal(status(s,'sandra_signature_magic'),undefined);
 executeAction(b,command);
 assert.equal(s.cooldowns['sandra.interdict'],4);
 assert.equal(status(s,'sandra_signature_magic').expiresAfterRound,4);
 near(battleStat(content,s,'magic'),battleBaseStat(content,s,'magic')*1.4);
 advance(b,5);
 assert.equal(status(s,'sandra_signature_magic'),undefined);
 const mirror=start(['sandra','arthur'],['sandra'],{opponentCampaign:campaign(['sandra','arthur'],['sandra'])});
 const ms=mirror.actors.find(a=>a.team==='party'&&a.definitionId==='sandra');
 const enemy=mirror.actors.find(a=>a.team==='enemy');
 assert.equal(resolveRankedAbility(content,ms,'sandra.interdict').cooldown,6);
 cast(mirror,ms,'sandra.interdict',enemy);
 assert.equal(status(ms,'sandra_signature_magic'),undefined);
 assert.equal(ms.cooldowns['sandra.interdict'],7);
});

test('Belochkin affects both command recipients, and only Storm enjoys the crit damage bonus',()=>{
 const b=start(['belochkin','arthur'],['belochkin']),s=actor(b,'belochkin'),ally=actor(b,'arthur');
 cast(b,s,'belochkin.command',ally);
 assert.equal(s.cooldowns['belochkin.command'],3);
 for(const a of [s,ally]){
  assert.equal(status(a,'belochkin_signature_command').remaining,3);
  near(criticalChance(a,false,content),battleBaseStat(content,a,'attack')/150);
 }
 const crit=(id)=>resolveCritical(b,s,content.abilities[id].effects[0],{skillId:id},false,false,true).multiplier;
 near(crit('belochkin.storm'),1.9);
 near(crit('belochkin.gale'),1.5);
});

test('Melpiphia counts herself and gives only Water allies base MAG while alive',()=>{
 const b=start(['melpiphia','stella','arthur'],['melpiphia']),plain=start(['melpiphia','stella','arthur']);
 for(const id of ['melpiphia','stella'])assert.equal(battleBaseStat(content,actor(b,id),'magic'),battleBaseStat(content,actor(plain,id),'magic')+8);
 const ally=actor(b,'arthur'),m=actor(b,'melpiphia');
 assert.equal(battleBaseStat(content,ally,'magic'),battleBaseStat(content,actor(plain,'arthur'),'magic'));
 ally.mp=0;
 b.queue=['enemy_0'];b.cursor=0;
 executeAction(b,{actorId:'enemy_0',abilityId:'$defend',targetId:'enemy_0'});
 assert.equal(ally.mp,Math.ceil(battleMaxMp(content,ally)*.05));
 m.hp=0;
 b.queue=['enemy_0'];b.cursor=0;
 executeAction(b,{actorId:'enemy_0',abilityId:'$defend',targetId:'enemy_0'});
 assert.equal(battleBaseStat(content,actor(b,'stella'),'magic'),battleBaseStat(content,actor(plain,'stella'),'magic'));
});
