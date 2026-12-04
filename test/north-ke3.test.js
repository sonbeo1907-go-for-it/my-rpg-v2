import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/load-content.mjs';
import { createGameSave } from '../src/core/game-save.js';
import { createBattle, executeAction, executeEnemyTurn, activeActor, abilityAvailability } from '../src/core/battle.js';
import { claimBattleReward } from '../src/core/economy.js';
import { createStoryRun, advanceStoryWave } from '../src/core/story-waves.js';
import { questCatalog } from '../src/core/quest-catalog.js';
import { isInAgony } from '../src/core/actor-life.js';

const content = await loadContent();
const team = ['arthur', 'iris', 'elaine', 'garrek'];
const hunts = Array.from({length: 5}, (_, index) => 'north_hunt_0' + (index + 1));

function save(clears = ['east_ke_08', 'north_ke_01', 'north_ke_02', 'north_ke_03']) {
  const campaign = createGameSave(content);
  campaign.claimedFirstClearRewards = [...clears];
  campaign.party = [...team];
  campaign.partyPresets[0].slots = [...team];
  for (const id of team) {
    campaign.characters[id].level = 50;
    campaign.characters[id].limitBreakRank = 3;
  }
  return campaign;
}
const firstEnemy = battle => battle.actors.find(actor => actor.team === 'enemy');
const arthur = battle => battle.actors.find(actor => actor.id === 'arthur');
function fight(id, roll = .99) {
  return createBattle(structuredClone(content), save(), id, () => roll);
}
function move(battle, actor, abilityId, target) {
  battle.queue = [actor.id, ...battle.actors.filter(a => a !== actor && a.hp > 0).map(a => a.id)];
  battle.cursor = 0;
  executeAction(battle, { actorId: actor.id, abilityId, targetId: target.id });
  return battle.events.filter(event => event.type === 'damage' && event.sourceId === actor.id);
}
function testHit(battle, source, element, hits = 1, multiplier = 1, target = 'enemy') {
  const id = 'test.north_hit';
  battle.content.abilities[id] = {
    id, name: 'Thử sát thương', target,
    effects: [{ type: 'damage', damageType: 'physical', element, multiplier, hits }],
  };
  if (!source.abilities.includes(id)) source.abilities.push(id);
  return id;
}
function nextRound(battle, enemyActions = false) {
  const round = battle.round;
  for (let step = 0; step < 24 && battle.round === round && !battle.outcome; step++) {
    const actor = activeActor(battle);
    if (enemyActions && actor.team === 'enemy') executeEnemyTurn(battle);
    else executeAction(battle, { actorId: actor.id, abilityId: '$defend', targetId: actor.id });
  }
  assert.equal(battle.round, round + 1);
}
function armAgony(battle, boss) {
  boss.hp = 1;
  const actor = arthur(battle);
  move(battle, actor, testHit(battle, actor, 'earth'), boss);
  assert.equal(isInAgony(boss), true);
}

test('KE2 gates KE3, which records a first clear and opens all five independent Lv50 hunts', () => {
  let s = save(['east_ke_08', 'north_ke_01']);
  assert.throws(() => createBattle(content,s,'north_ke_03'));
  s.claimedFirstClearRewards.push('north_ke_02');
  assert.deepEqual(questCatalog(content,s,{tab:'north'}).map(e=>e.id),['north_ke_01','north_ke_02','north_ke_03']);
  const b = createBattle(content,s,'north_ke_03');
  assert.equal(firstEnemy(b).hp,19998);
  b.outcome = 'defeat';
  assert.equal(claimBattleReward(s,b,content),s);
  b.outcome = 'victory';
  s = claimBattleReward(s,b,content);
  assert.deepEqual(questCatalog(content,s,{tab:'north'}).map(e=>e.id).slice(-5), hunts);
  for (const id of hunts) {
    assert.equal(createBattle(content,s,id).enemyLevel,50);
    assert.throws(()=>createBattle(content,s,id,()=>.99,{enemyLevel:1}));
  }
  const run = createStoryRun(content,s,hunts[0],()=>.99);
  assert.equal(run.waveCount,3);
  arthur(run.battle).hp = 111;
  arthur(run.battle).mp = 9;
  run.battle.outcome = 'victory';
  assert.equal(claimBattleReward(s,run.battle,content),s);
  advanceStoryWave(content,run);
  assert.equal(arthur(run.battle).hp,111);
  assert.equal(arthur(run.battle).mp,9);
});

test('Wolf alone suppresses Crit after weakness, even for an area attack with a successful Crit roll', () => {
  const b = fight('north_ke_03', .01);
  const wolf = firstEnemy(b);
  const other = { ...structuredClone(wolf), id: 'enemy_fixture', northMechanic: undefined, boss: undefined, bossState: undefined };
  b.actors.push(other);
  const actor = arthur(b);
  const hits = move(b,actor,testHit(b,actor,'fire',1,1,'all_enemies'),wolf);
  const wolfHit = hits.find(hit => hit.targetId === wolf.id);
  assert.equal(wolfHit.weakness,true);
  assert.ok(!wolfHit.critical);
  assert.equal(hits.find(hit => hit.targetId === other.id).critical,true);
});

test('Crane applies exposed, shielded and spill damage independently', () => {
  for (const [shield, expectedHp, expectedAbsorbed] of [[0,180,0],[120,0,72],[30,105,30]]) {
    const b = fight(hunts[1]);
    const crane = firstEnemy(b);
    const target = arthur(b);
    crane.stats.attack = 120;
    if(crane.baseStats) crane.baseStats.attack = 120;
    target.stats.defense = 0;
    if(target.baseStats) target.baseStats.defense = 0;
    target.shield = shield;
    const [hit] = move(b,crane,testHit(b,crane,'earth'),target);
    assert.equal(hit.amount,expectedHp);
    assert.equal(hit.absorbed,expectedAbsorbed);
  }
});

test('Three landed Lôi hits short the Crane for two main turns; other landed elements break the streak', () => {
  const b = fight(hunts[1]);
  const crane = firstEnemy(b);
  const actor = arthur(b);
  move(b,actor,testHit(b,actor,'thunder',2),crane);
  assert.equal(crane.lightningHits,2);
  move(b,actor,testHit(b,actor,'earth'),crane);
  assert.equal(crane.lightningHits,0);
  move(b,actor,testHit(b,actor,'thunder',3),crane);
  assert.equal(crane.lightningHits,0);
  assert.equal(crane.statuses.find(s=>s.id==='north_crane_short').remaining,2);
  nextRound(b);
  assert.equal(crane.statuses.find(s=>s.id==='north_crane_short').remaining,1);
  nextRound(b);
  assert.ok(!crane.statuses.some(s=>s.id==='north_crane_short'));
});

test('Expedition yields when its captain falls, with surviving soldiers and a normal first clear', () => {
  const s = save();
  const b = createBattle(structuredClone(content),s,hunts[2],()=>.99);
  const captain = firstEnemy(b);
  captain.hp = 1;
  const actor = arthur(b);
  move(b,actor,testHit(b,actor,'dark'),captain);
  assert.equal(b.outcome,'victory');
  assert.ok(b.actors.some(member=>member.team==='enemy' && member.hp>0));
  assert.ok(claimBattleReward(s,b,content).claimedFirstClearRewards.includes(hunts[2]));
});

test('Geogre resists Moon before and during Agony, suppresses Crit, then adds growth based on capacity at Agony entry and returns to full HP', () => {
  const b = fight(hunts[4], .01);
  const boss = firstEnemy(b), actor = arthur(b);
  assert.equal(boss.hp,9000);
  actor.stats.attack = 100;
  if(actor.baseStats) actor.baseStats.attack = 100;
  boss.stats.defense = 0;
  if (boss.baseStats) boss.baseStats.defense = 0;
  boss.shield = 100;
  assert.equal(move(b,actor,testHit(b,actor,'moon'),boss)[0].maxHpDamage,40);
  assert.equal(boss.shield,100);
  boss.shield = 0;
  armAgony(b,boss);
  const started = b.round;
  assert.equal(boss.agonyState.initialMaxHp,9000);
  const entryMaxHp = boss.agonyState.entryMaxHp;
  assert.equal(entryMaxHp,8960);
  assert.equal(boss.agonyState.expiresAfterRound,started+1);
  const [normal] = move(b,actor,testHit(b,actor,'earth'),boss);
  assert.equal(normal.maxHpDamage,50);
  assert.ok(!normal.critical);
  assert.equal(move(b,actor,testHit(b,actor,'moon'),boss)[0].maxHpDamage,28);
  const capacity = boss.stats.maxHp;
  nextRound(b);
  assert.equal(isInAgony(boss),true);
  nextRound(b);
  assert.equal(isInAgony(boss),false);
  assert.equal(capacity,8882);
  const grownCapacity = capacity + Math.floor(entryMaxHp * .2);
  assert.equal(boss.stats.maxHp,grownCapacity);
  assert.equal(boss.hp,grownCapacity);
});

test('Geogre gains Max HP on every return up to 150% of original and still dies at zero Max HP', () => {
  const b = fight(hunts[4]), boss = firstEnemy(b), actor = arthur(b);
  for (const maxHp of [10800,12960,13500,13500]) {
    const entryMaxHp = boss.stats.maxHp;
    armAgony(b,boss);
    assert.equal(boss.agonyState.entryMaxHp,entryMaxHp);
    nextRound(b); nextRound(b);
    assert.equal(boss.stats.maxHp,maxHp);
    assert.equal(boss.hp,maxHp);
  }
  armAgony(b,boss);
  move(b,actor,testHit(b,actor,'earth',1,10000),boss);
  assert.equal(boss.stats.maxHp,0);
  assert.equal(boss.hp,0);
  assert.equal(b.outcome,'victory');
});

test('Geogre prepares once per Agony and switches to a basic hit when a Blessing becomes active', () => {
  const b = fight(hunts[4]), boss = firstEnemy(b);
  const bell = b.content.abilities['north.geogre_bell'];
  assert.equal(abilityAvailability(b,boss,bell).ok,false);
  armAgony(b,boss);
  assert.equal(abilityAvailability(b,boss,bell).ok,true);
  boss.agonyState.nextArt = 1;
  b.queue = [boss.id, ...team]; b.cursor = 0;
  executeEnemyTurn(b);
  assert.equal(boss.preparedMove.abilityId,bell.id);
  nextRound(b);
  b.moonlight.party = { allowed:['chaotic_eclipse'], slots:[], active:{ id:'chaotic_eclipse', startedRound:b.round, expiresAfterRound:b.round+3, targets:[], followUps:{}, pulses:{} } };
  assert.equal(abilityAvailability(b,boss,bell).ok,false);
  b.queue = [boss.id, ...team]; b.cursor = 0;
  executeEnemyTurn(b);
  assert.equal(boss.preparedMove,undefined);
  assert.ok(b.events.some(event => event.type === 'damage' && event.sourceId === boss.id));
  assert.ok(b.actors.every(actor=>!actor.statuses.some(status=>status.id==='north_geogre_stun')));
});

test('Geogre can finish Bell within the two-round Agony window and skips windup on the last round', () => {
  for (const startOnFinalRound of [false, true]) {
    const b = fight(hunts[4]), boss = firstEnemy(b);
    armAgony(b, boss);
    if (startOnFinalRound) nextRound(b);
    boss.agonyState.nextArt = 1;
    const act = () => {
      b.queue = [boss.id, ...team];
      b.cursor = 0;
      executeEnemyTurn(b);
    };
    if (!startOnFinalRound) {
      act();
      assert.equal(boss.preparedMove?.abilityId, 'north.geogre_bell');
      nextRound(b);
    }
    assert.ok(isInAgony(boss));
    b.extraPhaseRequired = true;
    b.extraTurnGrants.add(arthur(b).id);
    act();
    const expectedAbility = startOnFinalRound ? 'north.geogre_dread' : 'north.geogre_bell';
    assert.ok(b.events.some(event => event.type === 'ability_cast' && event.abilityId === expectedAbility));
    assert.equal(boss.preparedMove, undefined);
    while (b.phase === 'main') {
      const actor = activeActor(b);
      executeAction(b, { actorId: actor.id, abilityId: '$defend', targetId: actor.id });
    }
    assert.ok(isInAgony(boss));
    nextRound(b);
    assert.equal(isInAgony(boss), false);
  }
});

test('Northern attacks use their original power against Lv50 starters with 0, 50 or 60 shield', t => {
  const samples = [
    ['north_ke_03','north.wolf_whiteout',77],
    [hunts[1],'north.crane_sweep',70],
    [hunts[4],'north.geogre_lunge',74],
    [hunts[4],'north.geogre_dread',36],
  ];
  for (const [id, skill, baseline] of samples) {
    const results = [];
    for (const shield of [0,50,60]) {
      const b = fight(id), actor = firstEnemy(b);
      if (id === hunts[4]) armAgony(b,actor);
      const defenders = b.actors.filter(a=>a.team==='party');
      for (const defender of defenders) defender.shield = shield;
      const hits = move(b,actor,skill,arthur(b));
      assert.ok(hits.length);
      const max = Math.max(...hits.map(hit => hit.amount));
      results.push(max);
      if (shield===0) assert.equal(max, baseline, skill+' must use its original attack scale');
      else {
        assert.ok(hits.some(hit=>hit.absorbed>0));
        assert.ok(hits.every(hit=>hit.amount<=.55*defenders.find(a=>a.id===hit.targetId).stats.maxHp));
      }
    }
    t.diagnostic(skill + ' · HP mất với 0/50/60 Khiên: ' + results.join('/'));
  }
});

test('Geogre Bell leaves an Extra Turn available and blocks only the next main turn', () => {
  const b = fight(hunts[4]), boss = firstEnemy(b), target = arthur(b);
  armAgony(b,boss);
  for(const ally of b.actors.filter(a=>a.team==='party')) ally.statuses=[];
  b.extraPhaseRequired = true;
  b.extraTurnGrants.add(target.id);
  b.queue = [boss.id];
  b.cursor = 0;
  executeAction(b,{actorId:boss.id,abilityId:'north.geogre_bell',targetId:target.id});
  assert.equal(b.phase,'extra');
  assert.equal(activeActor(b).id,target.id);
  assert.ok(target.statuses.some(status=>status.id==='north_geogre_stun'));
  assert.equal(abilityAvailability(b,boss,b.content.abilities['north.geogre_bell']).ok,false);
  for(const ally of b.actors.filter(a=>a.team==='party'&&a!==target)) ally.statuses=[];
  const logIndex = b.log.length;
  executeAction(b,{actorId:target.id,abilityId:'$defend',targetId:target.id});
  assert.equal(b.phase,'main');
  nextRound(b);
  assert.ok(b.log.slice(logIndex).some(line=>line.startsWith('Arthur bị choáng')));
  assert.ok(!target.statuses.some(status=>status.id==='north_geogre_stun'));
});

test('PvE rolls among legal targets and lowers focus from two enemies in the same round', () => {
  const b = fight(hunts[2], .2);
  const foes = b.actors.filter(actor => actor.team === 'enemy');
  const allies = b.actors.filter(actor => actor.team === 'party');
  const [first, second] = foes.filter(actor => actor.abilities.length === 1);
  function strike(actor) {
    b.queue = [actor.id, ...team];
    b.cursor = 0;
    executeEnemyTurn(b);
    return b.events.find(event => event.type === 'ability_cast' && event.sourceId === actor.id).targetId;
  }
  assert.equal(strike(first), allies[0].id);
  assert.equal(strike(second), allies[1].id);
  allies[0].statuses.push({ id: 'taunt', sourceId: allies[0].id, remaining: 2, stacks: 1 });
  assert.equal(strike(second), allies[0].id);
});

test('PvE locked windup keeps a legal target and rerolls if that target is defeated', () => {
  for (const defeated of [false, true]) {
    const b = fight(hunts[1], .99);
    const boss = firstEnemy(b);
    const allies = b.actors.filter(actor => actor.team === 'party');
    const locked = allies[1];
    if (defeated) locked.hp = 0;
    boss.preparedMove = { abilityId: 'north.crane_hook', readyRound: b.round, targetId: locked.id };
    b.queue = [boss.id, ...team];
    b.cursor = 0;
    executeEnemyTurn(b);
    const cast = b.events.find(event => event.type === 'ability_cast' && event.sourceId === boss.id);
    assert.equal(cast.targetId, defeated ? allies.at(-1).id : locked.id);
    assert.equal(boss.preparedMove, undefined);
  }
});
