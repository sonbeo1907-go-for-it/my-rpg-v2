import {MIRAGE_DIFFICULTIES, MIRAGE_TRADES, WEEKLY_MIRAGE_TICKETS, mirageWeek, exchangeMirage} from '../src/core/mirage-rewards.js';
import {STUDY_COSTS, STUDY_GROUPS, TOTAL_STUDY_COST, buyMirageStudy} from '../src/core/mirage-studies.js';
import {visibleMirageMap, mirageSupplies, shardGain} from '../src/core/mirage.js';
import {DANGERS} from '../src/core/mirage-hazards.js';
import {enemyHpFactor} from '../src/core/enemy-scaling.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {claimBattleReward,exchangePurePrisma} from '../src/core/economy.js';
import {startMirage,createMirageBattle,checkpointMirage} from '../src/core/mirage-combat.js';
import {chooseMirage,selectMirageRoom,mirageMap,mirageChoices,reachable,stepIndex,leaveMirage,mirageOffers} from '../src/core/mirage.js';
import {activeActor,executeAction,executeEnemyTurn,planAutoBattleTurn} from '../src/core/battle.js';
import {effectiveStat} from '../src/core/combat-math.js';

const content=await loadContent();
const fresh=()=>createGameSave(content);
const roundtrip=c=>decodeGameSave(encodeGameSave(c,content),content);
const now=new Date('2026-12-27T16:59:59Z');
const start=(seed=42)=>startMirage(fresh(),content,seed);
function turn(battle){
  if(activeActor(battle).team==='enemy')executeEnemyTurn(battle);
  else executeAction(battle,planAutoBattleTurn(battle,'balanced'));
}

test('Pure Prisma exchanges are atomic, bounded and survive save/load',()=>{
  const c=fresh();
  c.recruitmentShards=9;
  const first=exchangePurePrisma(c,content,'coins',4);
  const result=roundtrip(exchangePurePrisma(first,content,'prismaFragments',5));
  assert.deepEqual([result.coins,result.prismaFragments,result.recruitmentShards],[400,50,0]);
  assert.equal(c.recruitmentShards,9);
  for(const q of [0,-1,1.5,NaN,10,Number.MAX_SAFE_INTEGER])
    assert.throws(()=>exchangePurePrisma(c,content,'coins',q));
  assert.throws(()=>exchangePurePrisma(c,content,'prismaCore',1));
  assert.throws(()=>exchangePurePrisma({...c,coins:Number.MAX_SAFE_INTEGER},content,'coins',1));
});

test('Mirage preserves old save data, party order, original build and chosen path',()=>{
  const legacy=JSON.parse(encodeGameSave(fresh(),content));
  delete legacy.mirage;
  const old=decodeGameSave(JSON.stringify(legacy),content);
  assert.equal(old.mirage.run,null);
  const c=start();
  assert.throws(()=>startMirage(c,content,555));
  assert.throws(()=>selectMirageRoom(c,1));
  assert.deepEqual(mirageMap(c.mirage.run),mirageMap(roundtrip(c).mirage.run));
  const q=roundtrip(c);
  q.party.reverse();
  q.partyPresets[0].slots=[...q.party];
  q.characters.arthur.level=2;
  const p=selectMirageRoom(q,0);
  const b=createMirageBattle(content,p);
  assert.deepEqual(b.actors.filter(a=>a.team==='party').map(a=>a.id),c.party);
  assert.equal(b.actors[0].level,1);
  assert.equal(b.enemyLevel,20);
  const saved=roundtrip(checkpointMirage(p,b));
  const restored=createMirageBattle(content,saved);
  turn(restored);
  turn(b);
  assert.equal(restored.random.getState(),b.random.getState());
  assert.deepEqual(restored.actors.map(a=>a.hp),b.actors.map(a=>a.hp));
  assert.equal(createMirageBattle(content,roundtrip(checkpointMirage(saved,restored))).actionCount,1);
  assert.equal(leaveMirage(saved).mirage.run,null);
  saved.mirage.run.snapshot.rngState=-1;
  assert.throws(()=>roundtrip(saved));
});

test('Mirage real battle victory, no quest rewards, relic pick is saved, vitals and bonuses carry over',()=>{
  let c=selectMirageRoom(start(),0);
  const b=createMirageBattle(content,c);
  for(const a of b.actors.filter(a=>a.team==='enemy'))a.hp=1;
  for(let i=0;!b.outcome && i<100;i++)turn(b);
  assert.equal(b.outcome,'victory');
  assert.strictEqual(claimBattleReward(c,b,content),c);
  b.actors[0].hp=50;
  b.actors[1].mp=10;
  c=checkpointMirage(c,b);
  assert.throws(()=>checkpointMirage(c,b));
  assert.equal(c.mirage.run.shards,25);
  assert.equal(c.mirage.run.phase,'relic');
  assert.equal(c.victories,0);
  const offers=mirageOffers(c.mirage.run);
  assert.deepEqual(offers,mirageOffers(roundtrip(c).mirage.run));
  assert.equal(new Set(offers).size,3);
  assert.throws(()=>chooseMirage(c,'camp'));
  c=chooseMirage(c,offers[0]);
  assert.throws(()=>chooseMirage(c,offers[0]));
  c.mirage.run.relics=['aegis','fang'];
  const lane=mirageMap(c.mirage.run)[1].findIndex(n=>n.kind==='fight');
  const next=createMirageBattle(content,selectMirageRoom(roundtrip(c),lane));
  assert.equal(next.actors[0].hp,50);
  assert.equal(next.actors[1].mp,10);
  assert.equal(next.actors[0].shield,38);
  assert.equal(effectiveStat(next.actors[0],'attack'),42.5);
});

test('Mirage paths, merchant prices, rest revives, elite rewards and terminal loss',()=>{
  const c=start();
  c.mirage.run.path=[0,0];
  assert.equal(reachable(c.mirage.run,2),false);
  assert.throws(()=>selectMirageRoom(c,2));
  c.mirage.run.path.push(1);
  const rooms=mirageMap(c.mirage.run)[3];
  const shop=selectMirageRoom(c,rooms.findIndex(n=>n.kind==='shop'));
  const option=mirageChoices(shop.mirage.run)[0];
  assert.throws(()=>chooseMirage(shop,option.id));
  shop.mirage.run.shards=45;
  const paid=chooseMirage(shop,option.id);
  assert.equal(paid.mirage.run.shards,0);
  assert.deepEqual(paid.mirage.run.relics,[option.id]);
  const camp=selectMirageRoom(c,rooms.findIndex(n=>n.kind==='rest'));
  camp.mirage.run.members[0].hp=0;
  const revived=chooseMirage(camp,'camp');
  assert.equal(revived.mirage.run.members[0].hp,86);
  for(const outcome of ['draw','defeat']){
    const p=selectMirageRoom(revived,0),b=createMirageBattle(content,p);
    b.outcome=outcome;
    assert.equal(checkpointMirage(p,b).mirage.run,null);
  }
});

test('seven levels, five bosses, distinct relics and clear rewards survive persistence',()=>{
  const expected=[
    [20,5,0,0],[30,8,0,0],[40,12,0,0],[50,14,4,0],[60,18,8,0],[75,0,12,4],[90,0,16,8],
  ];
  assert.deepEqual(MIRAGE_DIFFICULTIES.map(d=>d.level),expected.map(row=>row[0]));
  assert.throws(()=>startMirage(fresh(),content,41,55));
  for(const [level,bronze,silver,gold] of expected){
    const save=fresh();
    let c=startMirage(save,content,42+level,level);
    const bosses=[];
    for(let i=0;i<25;i++){
      const run=c.mirage.run;
      assert.equal(run.path.length,i);
      assert.equal(run.level,level);
      const rooms=mirageMap(run)[stepIndex(run)];
      const lane=rooms.findIndex((r,j)=>reachable(run,j)&&['elite','fight','shop'].includes(r.kind));
      c=selectMirageRoom(c,lane>=0?lane:rooms.findIndex((_,j)=>reachable(run,j)));
      if(c.mirage.run.phase==='battle'){
        const b=createMirageBattle(content,c);
        assert.equal(b.enemyLevel,level);
        if(i%5===4) {
          bosses.push(b.encounterId);
          const profile=level>60?'superboss':'boss';
          const hp=b.actors.filter(a=>a.team==='enemy').reduce((n,a)=>n+a.stats.maxHp,0);
          const target=[12000,18000,26000,37000,50000][bosses.length-1]*
            enemyHpFactor(level,profile,content,2)/enemyHpFactor(60,profile,content,2);
          assert.ok(Math.abs(hp-target)<target*.01,level+' '+b.encounterId+' '+hp+' vs '+target);
        }
        b.outcome='victory';
        c=checkpointMirage(c,b,now);
        if(i===24){
          assert.ok(b.mirage.complete);
          assert.throws(()=>checkpointMirage(c,b));
          assert.deepEqual(b.mirage.rewards,MIRAGE_DIFFICULTIES.find(d=>d.level===level).reward);
        }
      }
      if(c.mirage.run?.phase==='choice'){
        const options=mirageChoices(c.mirage.run);
        c=chooseMirage(c,options.find(o=>!o.price||o.price<=c.mirage.run.shards).id);
      }
      if(c.mirage.run?.phase==='relic'){
        const options=mirageOffers(c.mirage.run);
        assert.equal(options.length,3);
        assert.ok(options.every(id=>!c.mirage.run.relics.includes(id)));
        c=chooseMirage(c,options[0]);
      }
      if(i<24)assert.deepEqual(c.mirage.wallet,save.mirage.wallet);
      c=roundtrip(c);
    }
    assert.equal(new Set(bosses).size,5);
    assert.equal(c.mirage.run,null);
    assert.equal(c.mirage.best,25);
    assert.equal(c.mirage.clears,save.mirage.clears+1);
    assert.equal(c.mirage.dust,MIRAGE_DIFFICULTIES.find(d=>d.level===level).dust);
    assert.deepEqual(Object.keys(c.mirage.wallet).map(k=>c.mirage.wallet[k]-save.mirage.wallet[k]),[bronze,silver,gold]);
    assert.equal(c.recruitmentShards,0);
    assert.equal(c.coins,0);
    assert.deepEqual(c.claimedFirstClearRewards,[]);
  }
});

test('weekly seals are recorded at victory, reset at Monday 00:00 Vietnam and survive spending',()=>{
  const monday=new Date('2026-12-27T17:00:00Z');
  function finish(c,time,level=90,outcome='victory'){
    const prepared=startMirage(c,content,77,level);
    prepared.mirage.run.path=Array(24).fill(0);
    const active=selectMirageRoom(prepared,0);
    const b=createMirageBattle(content,active);
    b.outcome=outcome;
    return [roundtrip(checkpointMirage(active,b,time)),b.mirage.rewards,b.mirage.tickets];
  }
  const [first,reward,left]=finish(fresh(),now);
  assert.deepEqual(reward,{mirage2:16,mirage3:8});
  assert.equal(left,WEEKLY_MIRAGE_TICKETS-1);
  const spent=exchangeMirage(first,'originalPrisma',1);
  const [lost]=finish(spent,now,20,'defeat');
  assert.equal(mirageWeek(lost.mirage,now).remaining,left);
  let current=leaveMirage(startMirage(lost,content,44,90));
  assert.equal(mirageWeek(current.mirage,now).remaining,left);
  for(let i=0;i<left;i++){
    const [again,seals,remaining]=finish(current,now,i===0?90:20);
    assert.deepEqual(seals,i===0?reward:{mirage1:5});
    assert.equal(remaining,left-i-1);
    current=again;
  }
  const [practice,empty,tickets]=finish(current,now,60);
  assert.deepEqual(empty,{});
  assert.equal(tickets,0);
  assert.deepEqual(practice.mirage.wallet,current.mirage.wallet);
  assert.equal(practice.mirage.dust,current.mirage.dust);
  assert.equal(first.mirage.dust,100);
  assert.equal(lost.mirage.dust,100);
  assert.equal(mirageWeek(practice.mirage,monday).remaining,WEEKLY_MIRAGE_TICKETS);
  const [next,refill,after]=finish(practice,monday);
  assert.deepEqual(refill,reward);
  assert.equal(after,left);
  assert.equal(next.mirage.wallet.mirage3,current.mirage.wallet.mirage3+8);
  assert.equal(next.originalPrisma,1);
  assert.equal(next.mirage.dust,practice.mirage.dust+100);
  assert.equal(mirageWeek(next.mirage,now).remaining,left);
  next.mirage.weekly.spent=WEEKLY_MIRAGE_TICKETS+1;
  assert.throws(()=>roundtrip(next));
});

test('mirage trades only spend the specified seal and never exceed the saved balance',()=>{
  const c=fresh();
  for(const item of MIRAGE_TRADES) {
    const empty=structuredClone(c.mirage.wallet);
    assert.throws(()=>exchangeMirage(c,item.target,1));
    c.mirage.wallet[item.source]=item.cost*2;
    for(const n of [0,-1,1.5,3,Number.MAX_SAFE_INTEGER])assert.throws(()=>exchangeMirage(c,item.target,n));
    const result=roundtrip(exchangeMirage(c,item.target,2));
    assert.deepEqual(result.mirage.wallet,empty);
    assert.equal(result[item.target],c[item.target]+item.amount*2);
    assert.equal(c.mirage.wallet[item.source],item.cost*2);
    c.mirage.wallet[item.source]=0;
  }
  assert.throws(()=>exchangeMirage(c,'prismaCore',1));
  c.mirage.wallet.mirage1=-1;
  assert.throws(()=>roundtrip(c));
});

test('legacy run with no seals resumes at Lv.50, invalid new difficulty rejected',()=>{
  const old=JSON.parse(encodeGameSave(start(),content));
  delete old.mirage.wallet;
  delete old.mirage.run.level;
  old.mirage.lastReward='2026-12-26';
  const c=decodeGameSave(JSON.stringify(old),content);
  assert.equal(c.mirage.run.level,50);
  assert.deepEqual(c.mirage.wallet,{mirage1:0,mirage2:0,mirage3:0});
  c.mirage.run.level=100;
  assert.throws(()=>roundtrip(c));
});

test('all permanent studies require seven weekly allotments at the best payout and stay inside the dungeon',()=>{
  assert.equal(WEEKLY_MIRAGE_TICKETS,5);
  const most=Math.max(...MIRAGE_DIFFICULTIES.map(d=>d.dust));
  assert.equal(Math.ceil(TOTAL_STUDY_COST/(WEEKLY_MIRAGE_TICKETS*most)),7);
  let c=fresh();
  const original=structuredClone(c.characters);
  assert.throws(()=>buyMirageStudy(c,'purse'));
  c.mirage.dust=TOTAL_STUDY_COST;
  assert.throws(()=>buyMirageStudy(c,'constructor'));
  for(const group of STUDY_GROUPS)for(const [id] of group.entries){
    for(const cost of STUDY_COSTS) {
      const before=c;
      c=buyMirageStudy(c,id);
      assert.equal(before.mirage.dust-c.mirage.dust,cost);
    }
    assert.throws(()=>buyMirageStudy(c,id));
  }
  assert.equal(c.mirage.dust,0);
  assert.equal(Object.keys(c.mirage.studies).length,20);
  const prepared=startMirage(roundtrip(c),content,77,90), run=prepared.mirage.run;
  assert.deepEqual(prepared.characters,original);
  assert.equal(run.shards,50);
  assert.deepEqual(mirageSupplies(run),{relic:25,potion:10,camp:70,tonic:50,search:65});
  assert.equal(shardGain(run,'elite'),60);
  assert.equal(visibleMirageMap(run).flat().filter(r=>r.kind==='hidden').length,1);
  assert.equal(visibleMirageMap(run)[4][0].conditions.curse,null);
  assert.equal(visibleMirageMap(run)[0][0].conditions.weaknessTurns,3);
  const active=selectMirageRoom(prepared,0), battle=createMirageBattle(content,active);
  const ally=battle.actors[0];
  assert.equal(ally.encounterModifiers.attack,.25);
  assert.equal(ally.shield,Math.ceil(.15*ally.stats.maxHp));
  battle.outcome='victory';
  const won=checkpointMirage(active,battle,now);
  assert.equal(mirageOffers(won.mirage.run).length,4);
  assert.equal(won.mirage.run.members[0].hp,ally.stats.maxHp);
  const invalid=structuredClone(c);
  invalid.mirage.studies.attack=6;
  assert.throws(()=>roundtrip(invalid));
  const activeFresh=startMirage({...fresh(),mirage:{...fresh().mirage,dust:50}},content,8);
  assert.throws(()=>buyMirageStudy(activeFresh,'attack'));
});

test('fog conceals room identity, conditions are applied before acting and stay stable through reload',()=>{
  for(const [level,count] of [[50,0],[60,3],[75,5],[90,6]]){
    const prep=startMirage(fresh(),content,99,level);
    const map=visibleMirageMap(prep.mirage.run);
    const hidden=map.flat().filter(r=>r.kind==='hidden');
    assert.equal(hidden.length,count);
    for(const room of hidden)assert.deepEqual(room,{kind:'hidden'});
    assert.deepEqual(visibleMirageMap(roundtrip(prep).mirage.run),map);
    const active=selectMirageRoom(prep,0), b=createMirageBattle(content,active);
    const effects=map[0][0].conditions;
    if(level<60){assert.equal(effects,null);continue;}
    assert.equal(effects.buffs.length,level===90?2:1);
    assert.equal(map[4][0].conditions.buffs.length,level>=75?2:1);
    for(const a of b.actors)for(const id of a.team==='party'?[effects.curse]:[...effects.buffs,effects.weakness]){
      assert.ok(a.statuses.some(s=>s.id===id));
    }
    const resumed=createMirageBattle(content,roundtrip(checkpointMirage(active,b)));
    assert.deepEqual(resumed.actors.map(a=>a.statuses),b.actors.map(a=>a.statuses));
    if(level===90){
      const first=activeActor(resumed);
      const curse=first.statuses.find(s=>s.id===effects.curse);
      assert.equal(curse.remaining,4);
      turn(resumed);
      assert.equal(first.statuses.find(s=>s.id===effects.curse).remaining,3);
      const afterTurn=roundtrip(checkpointMirage(active,resumed));
      const reloaded=createMirageBattle(content,afterTurn);
      assert.equal(reloaded.actors.find(a=>a.id===first.id).statuses.find(s=>s.id===effects.curse).remaining,3);
    }
    b.outcome='victory';
    const won=checkpointMirage(active,b,now);
    const fatigue=level===90?10:level===75?6:0;
    assert.equal(won.mirage.run.members[0].hp,b.actors[0].hp-Math.ceil(b.actors[0].stats.maxHp*fatigue/100));
  }
});

test('hazard choices are deterministic and affordable, ward reduces costs without killing or reviving',()=>{
  const found=new Set();
  for(let seed=0;seed<60;seed++){
    const prepare=(ward)=>{
      const c=fresh();
      if(ward)c.mirage.studies.ward=ward;
      const prep=startMirage(c,content,seed*13007,90);
      prep.mirage.run.path=[0];
      const rooms=mirageMap(prep.mirage.run)[1];
      const lane=rooms.findIndex(r=>r.kind==='event');
      found.add(rooms[lane].story);
      return selectMirageRoom(prep,lane);
    };
    const c=prepare(0), buffed=prepare(5);
    const options=mirageChoices(c.mirage.run);
    const pay=options.find(o=>o.id==='pay');
    if(pay)assert.throws(()=>chooseMirage(c,pay.id));
    const free=options.find(o=>!o.price);
    const reduced=mirageChoices(buffed.mirage.run).find(o=>o.id===free.id);
    assert.ok((reduced.hpCost??reduced.mpCost)<(free.hpCost??free.mpCost));
    c.mirage.run.members[0].hp=1;
    c.mirage.run.members[1].hp=0;
    const resolved=chooseMirage(c,free.id);
    assert.deepEqual(resolved.mirage.run.members.slice(0,2).map(m=>m.hp),[1,0]);
  }
  assert.deepEqual(found,new Set(Object.keys(DANGERS)));
});
