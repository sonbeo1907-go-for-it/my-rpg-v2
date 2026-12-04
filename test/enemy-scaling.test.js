import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/load-content.mjs';
import { enemyHpFactor, enemyStatMultipliers, levelScaledEnemyStats, scaleEnemyStats } from '../src/core/enemy-scaling.js';
import { validateDungeonContent } from '../src/core/dungeon-rules.js';
import { enemyScaleSummary } from '../src/ui/dungeon-presentation.js';
import { createBattle } from '../src/core/battle.js';
import { createGameSave } from '../src/core/game-save.js';
import { bestiaryLevelLimit } from '../src/core/bestiary.js';
import { validateContent } from '../src/core/content.js';
const content = await loadContent();

test('only encounters that opt in use the new HP curve; Lv60 preview matches battle stats', () => {
  const local=structuredClone(content);
  const encounter=local.encounters.forest_patrol;
  const oldBestiaryLimit=bestiaryLevelLimit(local,encounter);
  const oldStats=levelScaledEnemyStats(local.enemies.goblin,50,local,1,encounter);
  assert.equal(oldBestiaryLimit,55);
  assert.throws(()=>levelScaledEnemyStats(local.enemies.goblin,60,local,1,encounter));
  Object.assign(encounter,{hpScalingVersion:2,enemyLevel:60,fixedEnemyLevel:60});
  assert.equal(bestiaryLevelLimit(local,encounter),60);
  assert.deepEqual(levelScaledEnemyStats(local.enemies.goblin,50,local,1,encounter),oldStats);
  const battle=createBattle(local,createGameSave(local),encounter.id,()=>.5);
  assert.equal(battle.enemyLevel,60);
  assert.deepEqual(battle.actors.find(a=>a.definitionId==='goblin').stats,levelScaledEnemyStats(local.enemies.goblin,60,local,1,encounter));
  assert.equal(battle.actors.find(a=>a.definitionId==='goblin').stats.attack,oldStats.attack);
  assert.deepEqual(validateContent(local),[]);
  assert.ok(enemyHpFactor(90,'superboss',local,2)>enemyHpFactor(90,'superboss',local));
  encounter.hpScalingVersion=3;
  assert.ok(validateContent(local).some(error=>error.includes('invalid encounter HP scaling')));
});

test('numeric battle scaling keeps legacy HP/MP semantics; individual stat factors default to one', () => {
  const base = { maxHp: 101, maxMp: 25, attack: 13, magic: 17, defense: 11, resistance: 12, speed: 19 };
  assert.deepEqual(scaleEnemyStats(base, 1.5), { ...base, maxHp: 152, maxMp: 38 });
  assert.deepEqual(scaleEnemyStats(base, { maxHp: 1.75, attack: 1.25, magic: 1.25 }), { ...base, maxHp: 177, attack: 16, magic: 21 });
  assert.equal(enemyStatMultipliers({ maxHp: 1.1 }).maxMp, 1);
  assert.equal(base.attack, 13);
  assert.throws(() => scaleEnemyStats({ ...base, attack: Number.MAX_SAFE_INTEGER }, { attack: 2 }));
});
test('invalid per-stat dungeon scaling is rejected before a run starts', () => {
  for (const value of [undefined, null, 0, -1, Infinity, [], {}, { hp: 2 }, { attack: 0 }, { magic: NaN }, { maxHp: -2 }, { speed: 0.5 }]) {
    const modified = structuredClone(content);
    modified.dungeons.gold_mine.difficulties[0].enemyScale = value;
    assert.ok(validateDungeonContent(modified).some(error => /scaling/.test(error)), String(value));
  }
  assert.deepEqual(validateDungeonContent(content), []);
});
test('preview reports all independently changed factors with Vietnamese number formatting', () => {
  const summary = enemyScaleSummary(content.dungeons.gold_mine.difficulties[1].enemyScale);
  assert.equal(summary, 'MP ×2,25');
});
