import { requireMirageAccess } from './story-gates.js';
import { conditionText, mirageEffects, mirageHazard, roomConditions } from './mirage-hazards.js';
import { mirageWeek } from './mirage-rewards.js';
import { createBattle } from './battle.js';
import { snapshotChronicleBattle, restoreChronicleBattle } from './chronicle-combat.js';
import { levelScaledEnemyStats } from './enemy-scaling.js';
import { resolveCharacter } from './progression.js';
import { seededRandom } from './random.js';
import { FLOORS, currentRoom, floorIndex, mirageBonuses, newMirage, resolveMirageRoom, stepIndex } from './mirage.js';

export function startMirage(campaign,content,seed,level=20) {
  return newMirage(campaign,content,seed,resolveCharacter,level);
}

// Use the existing enemy kits, but balance room HP independently of quest rewards and difficulty.
export function createMirageBattle(content,campaign) {
  requireMirageAccess(campaign);
  const run=campaign.mirage.run;
  if(run?.phase!=='battle') throw Error('Chưa chọn phòng chiến đấu.');
  const node=currentRoom(run), index=floorIndex(run), floor=FLOORS[index];
  const conditions=roomConditions(run,index,stepIndex(run),run.lane,node.kind);
  if(run.snapshot){
    const battle=restoreChronicleBattle(content,run.snapshot);
    battle.mirage.sovereign=battle.encounterId==='mirage_throne';
    battle.mirage.conditions=conditions;
    battle.mirage.forecast=conditionText(content,conditions);
    return battle;
  }
  // Anchor each room at Lv.60. Only the V2 superboss curve extends beyond that point.
  const profile=run.level>60?'superboss':node.kind==='fight'?'normal':'boss';
  const encounter={...content.encounters[node.encounter],hpScalingVersion:2,hpScalingProfile:profile};
  const rooms={fight:[3500,5200,8000,11000,14000],elite:[7000,10000,15000,20000,26000],boss:[12000,18000,26000,37000,50000]};
  const hpAt60=encounter.enemies.reduce((sum,id)=>{
    const enemy={...content.enemies[id]};
    enemy.referenceLevel=encounter.referenceLevel??enemy.referenceLevel;
    return sum+levelScaledEnemyStats(enemy,60,content,1,encounter).maxHp;
  },0);
  const hazard=mirageHazard(run.level);
  const offense=([1,1.05,1.1,1.15,1.2][index] + (node.kind==='boss' ? .25 : node.kind==='elite' ? .12 : 0))*(hazard?.offense??1);
  const defense=hazard?.defense??1;
  const effects=mirageEffects(conditions);
  const forecast=conditionText(content,conditions);
  const members=Object.fromEntries(run.members.map(m=>[m.hero.id,mirageBonuses(run,m,node.kind)]));
  const battle=createBattle(content,{...campaign,party:run.party},node.encounter,
    seededRandom(run.seed+run.path.length*104729+run.lane),{
      mirageStatuses:effects, mirageMembers:members, enemyLevel:run.level, mirageHpProfile:profile,
      enemyScale:{ maxHp:rooms[node.kind][index]/hpAt60,attack:offense,magic:offense,defense,resistance:defense },
    });
  battle.mirage={ sovereign:node.encounter==='mirage_throne', conditions, forecast, seed:run.seed, level:run.level, step:run.path.length, floor:index+1, room:stepIndex(run)+1, name:floor.name };
  return battle;
}

export function checkpointMirage(campaign,battle,now=new Date()){
  const run=campaign.mirage.run;
  if(run?.phase!=='battle' || battle.mirage?.seed!==run.seed || battle.mirage.step!==run.path.length ||
     battle.encounterId!==currentRoom(run).encounter) throw Error('Trận này không thuộc phòng hiện tại.');
  if(!battle.outcome) return {...campaign,mirage:{...campaign.mirage,run:{...run,snapshot:snapshotChronicleBattle(battle)}}};
  const next=resolveMirageRoom(campaign,battle,now);
  battle.rewardClaimed=true;
  battle.mirage.complete=battle.outcome==='victory' && !next.mirage.run;
  if(battle.mirage.complete) {
    battle.mirage.dust=next.mirage.dust-campaign.mirage.dust;
    battle.mirage.tickets=mirageWeek(next.mirage,now).remaining;
    const before=campaign.mirage.wallet;
    battle.mirage.rewards=Object.fromEntries(Object.entries(next.mirage.wallet)
      .filter(([key,n])=>n>before[key]).map(([key,n])=>[key,n-before[key]]));
  }
  battle.mirage.gain=(next.mirage.run?.shards??run.shards)-run.shards;
  return next;
}
