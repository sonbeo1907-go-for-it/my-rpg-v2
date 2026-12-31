import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave, encodeGameSave, decodeGameSave} from '../src/core/game-save.js';
import {fileCaseAction, blairBooks, onFile, caseAvailable, drawerPapers} from '../src/core/blair-cases.js';
import {equipGear, equipmentSlots} from '../src/core/equipment.js';
import {dungeonQuestPool} from '../src/core/dungeon.js';
import {claimBattleReward} from '../src/core/economy.js';
import {createBattle, activeActor, executeAction} from '../src/core/battle.js';
import {battleStat} from '../src/core/stat-values.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {questCatalog, encounterReturnPath} from '../src/core/quest-catalog.js';

const content=await loadContent();
const saveAgain=c=>decodeGameSave(encodeGameSave(c,content),content);
function finishOpening(){
  let c=createGameSave(content);
  c.claimedFirstClearRewards.push('east_ke_08');
  for(const n of blairBooks[0].nodes){
    for(const item of n.clues??[null])c=fileCaseAction(c,content,n.id,{clue:item?.id});
  }
  return c;
}

test('Orochi gates the desk. Evidence survives a reload and Blair is a single unlock',()=>{
  let c=createGameSave(content);
  assert.throws(()=>fileCaseAction(c,content,'gate'));
  assert.throws(()=>createBattle(content,c,'blair_depot'));
  c.storyFlags.push('east_campaign_completed');
  c=fileCaseAction(c,content,'gate');
  c=saveAgain(fileCaseAction(c,content,'forge',{clue:'receipt'}));
  assert.ok(onFile(c,'receipt'));
  assert.throws(()=>fileCaseAction(c,content,'correction'));
  assert.throws(()=>fileCaseAction(c,content,'forge',{clue:'stub'}));
  assert.ok(!c.unlockedCharacterIds.includes('blair'));
  c=saveAgain(finishOpening());
  assert.ok(c.unlockedCharacterIds.includes('blair'));
  assert.equal(fileCaseAction(c,content,'correction'),c);
  assert.ok(caseAvailable(c,'silver'));
  assert.deepEqual(drawerPapers(c),[]);
});

test('Legacy saves grant Blair one usable slot per complete pair from the same case, only once',()=>{
  const slots=c=>equipmentSlots(c,content,'blair');
  let c=finishOpening();
  assert.equal(slots(c).length,3);
  c.storyFlags.push('blair.end','bh.read.foam');
  c=saveAgain(c);
  assert.equal(drawerPapers(c).length,2);
  assert.equal(slots(c).length,3);

  const legacy=structuredClone(c);
  legacy.storyFlags.push('blair.after','bh.read.shore');
  const both=saveAgain(legacy);
  assert.equal(slots(both).length,5);
  assert.equal(caseAvailable(both,'00'),false);
  both.gacha.totalPulls=1;
  both.gear.push({id:'gear_1',typeId:'t2',stats:{attack:3}});
  const equipped=saveAgain(equipGear(both,content,'blair','gear_1',4));
  assert.deepEqual(slots(saveAgain(equipped)),[null,null,null,null,'gear_1']);
  assert.throws(()=>equipGear(equipped,content,'blair','gear_1',5));

  legacy.extraGearSlots.blair=2;
  assert.equal(slots(saveAgain(saveAgain(legacy))).length,6);
});

test('case battles, deduction gate, epilogue and saved replay',()=>{
  let c=finishOpening();
  for(const n of blairBooks[1].nodes){
    assert.ok(caseAvailable(c,n.id),n.id);
    if(n.id==='dress')assert.equal(caseAvailable(c,'ball'),false);
    if(n.id==='ball')assert.ok(onFile(c,'dress'));
    if(n.kind==='combat'){
      assert.throws(()=>fileCaseAction(c,content,n.id));
      assert.ok(!questCatalog(content,c).some(e=>e.id===n.id));
      assert.ok(!dungeonQuestPool(content).includes(n.id));
      assert.equal(encounterReturnPath(content,n.id),'/chronicles/blair?book=cinderella');
      const b=createBattle(content,c,n.id,()=>.9);
      assert.equal(b.enemyLevel,55);
      if(n.id==='blair_furnace'){
        const foes=b.actors.filter(u=>u.team==='enemy');
        assert.deepEqual(foes.map(u=>u.hp),[5200,24500,5200]);
        assert.deepEqual(foes.map(u=>u.statuses.some(s=>s.id==='glass_bond')),[true,false,true]);
      }
      b.outcome='defeat';
      assert.equal(claimBattleReward(c,b,content),c);
      b.outcome='victory';
      assert.throws(()=>claimBattleReward(c,b,content,()=>{throw Error('disk');}));
      assert.equal(onFile(c,n.id),false);
      c=claimBattleReward(c,b,content);
      assert.deepEqual(b.victoryReward,{});
    }else if(n.kind==='deduction'){
      assert.throws(()=>fileCaseAction(c,content,n.id,{answers:['glove','heel','stub']}));
      assert.throws(()=>fileCaseAction(c,content,'truth'));
      c=fileCaseAction(c,content,n.id,{answers:['groove','heel','stub']});
    }else{
      for(const item of n.clues??[null])c=fileCaseAction(c,content,n.id,{clue:item?.id});
    }
    c=saveAgain(c);
    assert.ok(onFile(c,n.id));
  }
  assert.equal(fileCaseAction(c,content,'end'),c);
  assert.deepEqual(drawerPapers(c).map(p=>p.milestone),['end']);
  // The old case did not have the shopping scene.
  c.storyFlags=c.storyFlags.filter(f=>f!=='blair.dress');
  c=saveAgain(c);
  assert.ok(caseAvailable(c,'dress'));
  assert.ok(onFile(c,'dress'));
  assert.ok(caseAvailable(c,'end'));
});

test('Blair charges by self buff and shot. Only verdict spends three rounds',()=>{
  const c=finishOpening();
  c.party=['blair',null,null,null];
  c.partyPresets[0].slots=[...c.party];
  const b=createBattle(content,c,'forest_patrol',()=>.99);
  const a=b.actors.find(u=>u.id==='blair');
  const foe=b.actors.find(u=>u.team==='enemy');
  foe.stats.maxHp=foe.hp=30000;
  function cast(id){
    for(let i=0;i<12&&activeActor(b)!==a;i++){
      const u=activeActor(b);
      executeAction(b,{actorId:u.id,abilityId:'$defend',targetId:u.id});
    }
    assert.equal(activeActor(b).id,'blair');
    executeAction(b,{actorId:a.id,abilityId:'blair.'+id,targetId:id==='reload'?a.id:foe.id});
  }
  const base=battleStat(content,a,'attack');
  cast('reload');
  assert.equal(a.resourceValues.cartridge,2);
  assert.ok(battleStat(content,a,'attack')>base);
  cast('trace');
  assert.equal(a.resourceValues.cartridge,3);
  cast('trace');
  assert.equal(a.resourceValues.cartridge,3);
  assert.equal(resolveRankedAbility(content,a,'blair.verdict').effects[0].multiplier,7.8);
  const before=foe.hp;
  cast('verdict');
  assert.ok(foe.hp<before);
  assert.equal(a.resourceValues.cartridge,0);
});
