import test from 'node:test';
import assert from 'node:assert/strict';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave, encodeGameSave, decodeGameSave} from '../src/core/game-save.js';
import {caseAvailable,drawerPapers} from '../src/core/blair-cases.js';
import {seaOpen,seaCurrent,recordSeaStep,seaDrawer,canSkipFight,offeredProof,report,rewrite,evidence,savedEndings,choice} from '../src/core/bellhaven.js';
import {tideNotices,tideEnd,holdBrake} from '../src/core/bellhaven-tide.js';
import {claimBattleReward} from '../src/core/economy.js';
import {createBattle,activeActor,executeAction,executeEnemyTurn,forecastBattleAction} from '../src/core/battle.js';
import {encounterReturnPath,questCatalog} from '../src/core/quest-catalog.js';
const content=await loadContent();
function open(){
  const c=createGameSave(content);
  c.storyFlags.push('blair.end','east_campaign_completed');
  c.unlockedCharacterIds.push('blair');
  return c;
}
const reload=c=>decodeGameSave(encodeGameSave(c,content),content);
const good={agnes:'testify',lunch:'draw',meal:'motor',signs:'knock',clock:['fall','rescue','boat','lit'],keeper:'rescue',order:'deliberate',relay:'engineer',lift:'split'};
function run(c,changes={},until=''){
  const plan={...good,...changes};
  for(let i=0;i<45;i++){
    const n=seaCurrent(c);
    if(!n||n.id===until)return c;
    const id=n.id,key=plan[id];
    if(n.kind==='combat'){
      assert.ok(caseAvailable(c,id));
      if(canSkipFight(c,n)){c=recordSeaStep(c,id);continue;}
      const b=createBattle(content,c,id);
      assert.equal(b.enemyLevel,id==='bh_leviathan'?90:55);
      assert.equal(encounterReturnPath(content,id),'/chronicles/blair?book=bellhaven');
      assert.throws(()=>recordSeaStep(c,id));
      b.outcome='victory';
      c=claimBattleReward(c,b,content);
      assert.deepEqual(b.victoryReward,{});
    }else if(n.kind==='search'){
      for(const clue of n.clues)c=recordSeaStep(c,id,{clue:clue.id,tide:clue.tide==='both'?'low':clue.tide});
    }else if(n.kind==='hearing'){
      const a=n.answers.find(a=>a.key===key);
      const proof=offeredProof(c,n).find(p=>a.proof.includes(p.id));
      c=recordSeaStep(c,id,{choice:key,proof:proof.id,reason:key});
      assert.ok(report(c,n).includes(proof.title));
    }else if(n.kind==='timeline')c=recordSeaStep(c,id,{order:key});
    else c=recordSeaStep(c,id,{choice:key},content);
  }
  assert.fail('Route did not converge');
}
test('Only the first ending of file 01 is required. Partial searches persist and cannot cross tides or skip battles',()=>{
  let c=createGameSave(content);
  c.claimedFirstClearRewards.push('east_ke_08');
  assert.equal(seaOpen(c),false);
  assert.throws(()=>recordSeaStep(c,'arrival'));
  c.storyFlags.push('blair.end');
  c=recordSeaStep(reload(c),'arrival');
  assert.throws(()=>recordSeaStep(c,'strand',{clue:'toes',tide:'high'}));
  c=reload(recordSeaStep(c,'strand',{clue:'toes',tide:'low'}));
  assert.deepEqual(evidence(c).map(q=>q.id),['toes']);
  assert.equal(seaCurrent(c).id,'strand');
  assert.throws(()=>createBattle(content,c,'bh_wreck'));
  assert.ok(!questCatalog(content,c).some(e=>e.id.startsWith('bh_')));
  c=run(c,{},'agnes');
  assert.throws(()=>recordSeaStep(c,'agnes',{choice:'private',proof:'letters',reason:'private'}));
  assert.throws(()=>recordSeaStep(c,'agnes',{choice:'private',proof:'cast',reason:'print'}));
  assert.throws(()=>rewrite(c,'agnes'));
  c=run(c,{},'clock');
  assert.throws(()=>recordSeaStep(c,'clock',{order:['boat','fall','fall','lit']}));
});
test('A first playthrough can reach shore using any one corroborating document and an accurate timeline',()=>{
  for(const [opts,paper] of [[{meal:'below',keeper:'witness',agnes:'print'},'apology'],[{agnes:'print',keeper:'suspect'},'key'],[{meal:'tide',keeper:'rescue'},'copy']]){
    const first=run(open(),opts);
    assert.equal(first.extraGearSlots.blair,1);
    const c=reload(first);
    assert.equal(c.extraGearSlots.blair,1);
    assert.ok(evidence(c).some(q=>q.id===paper));
    assert.deepEqual(savedEndings(c).map(e=>e.variant),['rescued']);
    assert.equal(seaDrawer(c).length,2);
    assert.equal(caseAvailable(c,'00'),false);
  }
});
test('Different failures remain readable. Rewriting only clears the suffix, never uses archived proof or changes earlier decisions',()=>{
  let c=reload(run(open(),{lift:'left'}));
  assert.deepEqual(savedEndings(c).map(e=>e.variant),['lever']);
  assert.equal(seaDrawer(c).length,1);
  assert.equal(c.extraGearSlots.blair,undefined);
  assert.throws(()=>createBattle(content,c,'bh_leviathan'));
  c=run(rewrite(c,'lift'),{lift:'wait'});
  c=run(rewrite(c,'clock'),{clock:['rescue','boat','fall','lit']});
  c=run(rewrite(c,'meal'),{meal:'below',keeper:'suspect'});
  assert.equal(choice(c,'agnes'),'testify');
  c=run(rewrite(c,'agnes'),{agnes:'print',meal:'tide',keeper:'suspect'},'order');
  assert.equal(evidence(c,true).some(p=>p.id==='key'),true);
  for(const id of ['key','copy','apology'])assert.throws(()=>recordSeaStep(c,'order',{choice:'deliberate',proof:id,reason:'deliberate'}));
  c=run(c,{order:'fraud'});
  c=reload(run(rewrite(c,'agnes')));
  assert.equal(c.extraGearSlots.blair,1);
  c=reload(run(rewrite(c,'lift')));
  assert.equal(c.extraGearSlots.blair,1);
  assert.equal(savedEndings(c).length,6);
  assert.equal(drawerPapers(c).length,3);
  assert.equal(seaCurrent(c),undefined);
  c=run(rewrite(c,'lift'),{},'bh_leviathan');
  assert.ok(canSkipFight(c,seaCurrent(c)));
  c=run(rewrite(c,'relay'),{relay:'diver'},'bh_leviathan');
  assert.ok(!canSkipFight(c,seaCurrent(c)));
});
test('Leviathan: real guard action, alternating winches, one valve per round, flood loss, retry',()=>{
  const c=run(open(),{},'bh_leviathan');
  let b=createBattle(content,c,'bh_leviathan');
  assert.deepEqual(b.actors.filter(a=>a.team==='enemy').map(a=>a.hp),[22000,96000,22000]);
  assert.equal(tideNotices(b)[0].meter.maxHp,26);
  while(activeActor(b)?.team==='enemy')executeEnemyTurn(b);
  const a=activeActor(b);
  b.tide.level=3;
  executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});
  holdBrake(b,a,()=>{});
  assert.equal(b.tide.level,2);
  assert.equal(b.tide.releases,2);
  tideEnd(b,()=>{});tideEnd(b,()=>{});
  assert.equal(b.tide.level,3);
  b.round++;
  b.actors.find(a=>a.definitionId==='bh_starboard').hp=0;
  tideEnd(b,()=>{});
  assert.equal(b.tide.level,4);
  b.round++;
  b.tide.level=24;
  assert.ok(tideEnd(b,()=>{}));
  assert.equal(b.outcome,'defeat');
  assert.equal(claimBattleReward(c,b,content),c);
  assert.equal(seaCurrent(c).id,'bh_leviathan');
  b=createBattle(content,c,'bh_leviathan');
  assert.equal(b.tide.level,0);
});

test('Common rounds advance water exactly once. Simulated guards do not turn the valve and live guards cannot stack',()=>{
  const b=createBattle(content,run(open(),{},'bh_leviathan'),'bh_leviathan');
  for(const a of b.actors.filter(a=>a.team==='party'))a.hp=a.stats.maxHp=100000;
  const move=()=>{
    const a=activeActor(b);
    if(a.team==='enemy')return executeEnemyTurn(b);
    const command={actorId:a.id,abilityId:'$defend',targetId:a.id};
    const before={...b.tide};
    forecastBattleAction(b,command);
    assert.deepEqual(b.tide,before);
    executeAction(b,command);
  };
  while(!b.outcome&&b.round===1)move();
  assert.equal(b.tide.level,1);
  assert.equal(b.tide.releases,3);
  while(!b.outcome&&b.round===2)move();
  assert.equal(b.tide.level,1);
  assert.equal(b.tide.releases,2);
  b.tide.level=25;
  b.tide.releases=0;
  while(!b.outcome&&b.round===3)move();
  assert.equal(b.outcome,'defeat');
  assert.equal(b.tide.level,26);
});

test('Either ending permanently opens Lifeline, including a direct rescue',()=>{
 const recipe=content.gearEffects.bellhaven_lifeline;
 for(const path of [{},{lift:'wait'}]){
  const c=run(open(),path,path.lift?'foam':'shore');
  assert.equal(gearRecipeUnlocked(c,recipe),false);
  const saved=reload(run(c,path));
  assert.ok(gearRecipeUnlocked(saved,recipe));
  assert.ok(gearRecipeUnlocked(reload(rewrite(saved,'lift')),recipe));
 }
});
