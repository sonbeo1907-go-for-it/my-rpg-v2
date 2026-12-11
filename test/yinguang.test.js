import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {createTrainingBattle,trainingPreset} from '../src/core/training-ground.js';
import {activeActor,basicAbility,executeAction,executeEnemyTurn,forecastBattleAction,getActor} from '../src/core/battle.js';
import {battleBaseStat,battleStat,battleMaxMp} from '../src/core/stat-values.js';
import {criticalChance,criticalDamageMultiplier} from '../src/core/critical.js';
import {commandAbilityIds} from '../src/core/combat-modes.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';

const content=await loadContent();
const y='yinguang', edge=y+'.edge', cut=y+'.silver_cut', wave=y+'.crescent';
const heaven=y+'.heaven_split', earth=y+'.earth_split', dual=y+'.dual_horizon', echo=y+'.silver_echo';
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+' != '+expected);
function setup({rank=1,basicRank=1,ally=false}={}){
  const save=createGameSave(content);
  save.unlockedCharacterIds.push(y);
  save.party=[y,ally?'elaine':null,null,null];
  save.partyPresets[0].slots=[...save.party];
  const target=trainingPreset(content);
  const targets=Array.from({length:4},()=>({...target,weaknesses:[],stats:{...target.stats,defense:0}}));
  const b=createTrainingBattle(content,save,{targets},7);
  b.random=()=>.99;
  const actor=getActor(b,y);
  actor.skillRanks={basic:basicRank,[dual]:rank};
  return {b,actor};
}
function reachTurn(b,id=y){
  for(let i=0;i<40&&!b.outcome;i++){
    const actor=activeActor(b);
    if(actor?.id===id)return;
    if(actor?.team==='enemy')executeEnemyTurn(b);
    else executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
  }
  assert.fail('Không đến lượt '+id);
}
function cast(b,abilityId,targetId='enemy_1',actorId=y){
  reachTurn(b,actorId);
  executeAction(b,{actorId,abilityId,targetId});
  return b.events;
}
const damage=(events,id)=>events.filter(e=>e.type==='damage'&&e.abilityId===id);

test('Ngân Kiếm records real MP and enters after the crossing action, with isolated forecast',()=>{
  const {b,actor}=setup({ally:true});
  const elaine=getActor(b,'elaine');
  const shieldMp=content.abilities['elaine.shield'].cost.mp;
  cast(b,edge);
  assert.equal(actor.resourceValues.silver_mp,25);
  for(const target of [actor,elaine]){
    assert.equal(target.statuses.find(s=>s.id==='mana_disruption')?.charges,3);
    assert.equal(target.statuses.find(s=>s.id==='yinguang_edge')?.remaining,4);
  }
  cast(b,'elaine.shield',elaine.id,elaine.id);
  assert.equal(actor.resourceValues.silver_mp,25+Math.ceil(shieldMp*1.5));

  const before=battleBaseStat(b.content,actor,'attack');
  reachTurn(b);
  const below=forecastBattleAction(b,{actorId:y,abilityId:cut,targetId:'enemy_1'});
  assert.equal(getActor(below,y).resourceValues.silver_mp,25+Math.ceil(shieldMp*1.5)+15);
  actor.resourceValues.silver_mp=90;
  const forecast=forecastBattleAction(b,{actorId:y,abilityId:cut,targetId:'enemy_1'});
  assert.equal(getActor(forecast,y).resourceValues.silver_blades,12);
  assert.equal(actor.resourceValues.silver_mp,90);
  assert.equal(actor.activeMode,undefined);

  const events=cast(b,cut);
  assert.equal(damage(events,cut)[0].amount,damage(below.events,cut)[0].amount);
  assert.ok(events.findIndex(e=>e.type==='mode_enter')>events.findIndex(e=>e.type==='damage'));
  assert.equal(actor.activeMode,'silver_form');
  assert.deepEqual(actor.resourceValues,{silver_mp:0,silver_blades:12});
  assert.deepEqual(commandAbilityIds(actor),['$attack',heaven,earth,dual,'$defend']);
  assert.equal(battleBaseStat(b.content,actor,'attack'),before+14);
  near(battleStat(b.content,actor,'attack'),(before+14)*1.90);
  near(criticalChance(actor,false,b.content),.25);
  near(criticalDamageMultiplier(actor,b.content),1.85);
  cast(b,'elaine.shield',elaine.id,elaine.id);
  assert.equal(actor.resourceValues.silver_mp,0);
  assert.equal(actor.resourceValues.silver_blades,12);
});

function runMode(rank,basicRank){
  const {b,actor}=setup({rank,basicRank});
  actor.resourceValues.silver_mp=90;
  cast(b,cut);
  actor.mp=0;
  const maxMp=battleMaxMp(b.content,actor);
  const first=damage(cast(b,heaven),heaven);
  assert.deepEqual(first.map(e=>e.targetId),['enemy_0','enemy_1','enemy_2']);
  assert.ok(first[1].amount>first[0].amount);
  assert.equal(actor.mp,Math.ceil(.12*maxMp));
  assert.equal(actor.resourceValues.silver_blades,10);
  const second=damage(cast(b,earth),earth);
  assert.ok(second[1].amount<second[0].amount);
  assert.equal(actor.resourceValues.silver_blades,8);
  const both=damage(cast(b,dual),dual);
  assert.equal(both.length,6);
  assert.equal(both.filter(e=>e.targetId==='enemy_1').length,2);
  assert.equal(actor.resourceValues.silver_blades,4);
  assert.equal(actor.mp,2*Math.ceil(.12*maxMp)+Math.ceil(.24*maxMp));
  const basic=damage(cast(b,'$attack'),'$attack')[0].amount;
  assert.equal(actor.resourceValues.silver_blades,3);
  cast(b,'$attack');
  cast(b,'$attack');
  assert.equal(actor.resourceValues.silver_blades,1);
  const last=cast(b,'$attack');
  assert.equal(last.filter(e=>e.type==='reaction'&&e.abilityId===echo).length,1);
  assert.equal(damage(last,echo).length,4);
  assert.ok(last.findIndex(e=>e.type==='mode_exit')>last.findLastIndex(e=>e.type==='damage'));
  assert.equal(actor.activeMode,undefined);
  assert.deepEqual(actor.resourceValues,{silver_mp:0,silver_blades:0});
  assert.ok(commandAbilityIds(actor).includes(wave));
  assert.equal(basicAbility(actor).effects[0].multiplier,1);
  return {basic,final:damage(last,echo)[0].amount};
}

test('alternate set spends 12 silver blades through real rounds and both rank links apply',()=>{
  assert.equal(content.abilities[dual].cooldown,2);
  const low=runMode(1,1);
  const high=runMode(5,5);
  assert.ok(high.basic>low.basic*1.40);
  assert.ok(high.final>low.final*1.40);
});

test('silver strikes schedule center before paired sides and the twin sweeps align with both hits',()=>{
  const {b,actor}=setup();
  actor.resourceValues.silver_mp=90;
  cast(b,cut);
  const first=combatTimeline(cast(b,heaven),b.content).frames.filter(f=>f.kind==='signature');
  assert.equal(first.length,3);
  const center=first.find(f=>f.primary),left=first.find(f=>!f.primary&&f.side==='left'),right=first.find(f=>!f.primary&&f.side==='right');
  assert.equal(left.at,right.at);
  assert.ok(center.at<left.at);
  const plan=combatTimeline(cast(b,dual),b.content).frames;
  const sweeps=plan.filter(f=>f.kind==='signature'&&f.presentation==='yinguang_dual');
  assert.deepEqual(sweeps.map(f=>f.hitIndex),[0,1]);
  for(const sweep of sweeps){
    assert.ok(sweep.area&&sweep.contactDelay>0);
    assert.ok(plan.filter(f=>f.kind==='hurt'&&f.hitIndex===sweep.hitIndex).every(f=>f.at===sweep.at+sweep.contactDelay));
  }
});

test('Silver Echo summons three rings before a single damage cue at the last impact',()=>{
  const {b,actor}=setup();
  actor.resourceValues.silver_mp=90;
  cast(b,cut);
  actor.resourceValues.silver_blades=1;
  const events=cast(b,'$attack');
  const show=options=>combatTimeline(events,b.content,options).frames;
  const echoFrame=frames=>frames.filter(f=>f.kind==='signature'&&f.presentation==='yinguang_echo');
  const normal=show({});
  assert.equal(echoFrame(normal).length,1);
  const [frame]=echoFrame(normal);
  assert.ok(frame.area);
  assert.equal(frame.echoRings.length,3);
  for(const key of ['gatherAt','releaseAt','impactAt']){
    const [inside,middle,outside]=frame.echoRings.map(ring=>ring[key]);
    assert.ok(inside<middle&&middle<outside);
  }
  assert.ok(frame.echoRings.at(-1).gatherAt<frame.echoRings[0].releaseAt);
  const hits=normal.filter(f=>f.kind==='hurt'&&f.abilityId===echo);
  assert.equal(hits.length,4);
  assert.ok(hits.every(hit=>hit.at===frame.at+frame.echoRings.at(-1).impactAt));
  const modeExit=normal.find(item=>item.kind==='silver_exit');
  assert.ok(modeExit&&modeExit.at>=frame.at+frame.duration);
  assert.ok(echoFrame(show({speed:'fast'}))[0].contactDelay<frame.contactDelay);
  const [still]=echoFrame(show({reduced:true}));
  assert.ok(still.echoRings.every(ring=>ring.gatherAt===0&&ring.impactAt===0));
});

test('a finishing blow does not fire the silver reaction into an empty field',()=>{
  const {b,actor}=setup();
  actor.resourceValues.silver_mp=90;
  cast(b,cut);
  reachTurn(b);
  actor.resourceValues.silver_blades=1;
  for(const target of b.actors.filter(a=>a.team==='enemy')){
    target.trainingInfiniteHp=false;
    target.hp=target.id==='enemy_1'?1:0;
  }
  const events=cast(b,'$attack');
  assert.equal(b.outcome,'victory');
  assert.equal(actor.activeMode,undefined);
  assert.ok(!events.some(e=>e.type==='reaction'&&e.abilityId===echo));
});
