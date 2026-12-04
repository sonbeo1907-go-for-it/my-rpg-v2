import { isAlive, isInAgony } from './actor-life.js';
import { damageElements } from './elements.js';
import { damageFlags } from './damage-kind.js';
import { anyMoonlight } from './lunar-support.js';

import { GEOGRE_ARTS } from './north-ke3-hunts.js';

function unblessedAgony(battle, actor) {
  return actor?.northMechanic === 'geogre' && isInAgony(actor)
    && !battle.actors.some(ally => ally.team !== actor.team && anyMoonlight(battle, ally.team));
}

export function northernAttackBonus(battle, actor, stat) {
  return stat === 'attack' && unblessedAgony(battle, actor) ? .5 : 0;
}

export function suppressNorthernCrit(battle, source, target) {
  if (!source) return false;
  return target?.northMechanic === 'wind_wolf'
    || battle.actors.some(actor => actor.team !== source.team && actor.northMechanic === 'geogre' && isInAgony(actor));
}

export function northernAgonyGuard(target, effect) {
  return target.northMechanic === 'geogre' && isInAgony(target) && damageFlags(effect).normalDamage ? .2 : 0;
}

export function northernMoonResistance(target, effect) {
  return target.northMechanic === 'geogre' && damageElements(effect).includes('moon') ? .8 : 1;
}

export function northernShieldSplit(source, shield, amount) {
  if (source.northMechanic !== 'runaway_crane') {
    const absorbed = Math.min(shield, amount);
    return { absorbed, hpDamage: amount - absorbed };
  }
  // Convert only the raw power spent breaking the shield back from the shield scale.
  const shieldRatio = .6;
  const hpRatio = 1.5;
  const absorbed = Math.min(shield, Math.floor(amount * shieldRatio));
  const rawSpill = shield > absorbed ? 0 : Math.max(0, amount - absorbed / shieldRatio);
  return { absorbed, hpDamage: Math.floor(rawSpill * hpRatio + 1e-9) };
}

export function observeNorthernHit(battle, source, target, effect, damage, io) {
  if (target.northMechanic !== 'runaway_crane' || !isAlive(target) || source.team === target.team || damage <= 0) return;
  if (!damageElements(effect).includes('thunder')) {
    target.lightningHits = 0;
    return;
  }
  target.lightningHits = (target.lightningHits ?? 0) + 1;
  if (target.lightningHits < 3) {
    io.write(battle, target.name + ': Lôi đánh trúng liên tiếp ' + target.lightningHits + '/3.');
    return;
  }
  target.lightningHits = 0;
  io.applyStatus(battle, target, 'north_crane_short', 2, source.id);
}

export function northernArtAvailable(battle, actor, skill) {
  if (actor.northMechanic !== 'geogre' || !GEOGRE_ARTS.includes(skill.id)) return true;
  return unblessedAgony(battle, actor)
    && (skill.id !== 'north.geogre_bell' || actor.agonyState.bellUsed !== true);
}

export function recordNorthernArt(actor, skill) {
  if (actor.northMechanic === 'geogre' && skill.id === 'north.geogre_bell') actor.agonyState.bellUsed = true;
}

export function selectNorthernArt(battle, actor, available) {
  if (!unblessedAgony(battle, actor)) return undefined;
  // Rotate the opening art across successive Agony windows.
  const state = actor.agonyState;
  const start = (state.nextArt ?? ((state.cycles - 1) * 3)) % GEOGRE_ARTS.length;
  for (let step = 0; step < GEOGRE_ARTS.length; step++) {
    const index = (start + step) % GEOGRE_ARTS.length;
    const skill = battle.content.abilities[GEOGRE_ARTS[index]];
    if (skill.windup && battle.round + skill.windup.rounds > state.expiresAfterRound) continue;
    if (!available(skill)) continue;
    state.nextArt = (index + 1) % GEOGRE_ARTS.length;
    return skill;
  }
}
