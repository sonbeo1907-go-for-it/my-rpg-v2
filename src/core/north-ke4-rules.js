import { isAlive } from './actor-life.js';
import { damageFlags } from './damage-kind.js';

const flightHp = [.075, .10, .125];
const announce = (battle, actor, kind, label, io) => {
  io.write(battle, label);
  io.emit(battle, { type: 'boss_mechanic', sourceId: actor.id, kind, label });
};

function takeFlight(battle, dragon, delay, io) {
  const state = dragon.northKe4State;
  const hp = Math.ceil(dragon.stats.maxHp * flightHp[dragon.bossState.phase - 1]);
  state.flight = { hp, maxHp: hp, readyRound: battle.round + delay };
  delete state.nextFlightRound;
  delete state.groundedUntil;
  announce(battle, dragon, 'warning', dragon.name + ' cất cánh. Phá thế bay trước lượt chính vòng ' +
    state.flight.readyRound + '. Sát thương hiệu ứng bào sức bay gấp đôi.', io);
}

function raiseArmor(battle, lizard, io) {
  const amount = Math.floor(lizard.stats.maxHp / 3);
  lizard.northKe4State.armored = true;
  lizard.shield = amount;
  lizard.shieldSourceId = lizard.id;
  delete lizard.shieldExpiresAfterRound;
  io.emit(battle, { type: 'shield', sourceId: lizard.id, targetId: lizard.id, amount });
  announce(battle, lizard, 'warning', lizard.name + ' dựng ' + amount + ' Khiên. Phá khiên để làm nó mất lượt.', io);
}

function tailFor(battle, body) {
  return battle.actors.find(actor => actor.id === body.northKe4State.tailId);
}

export function initializeNorthKe4(battle, io) {
  for (const actor of battle.actors) {
    if (!actor.northKe4 || actor.northKe4 === 'tail_part') continue;
    actor.northKe4State = {};
    const state = actor.northKe4State;
    switch (actor.northKe4) {
      case 'dragon': state.nextFlightRound = battle.round + 2; break;
      case 'lizard': raiseArmor(battle, actor, io); break;
      case 'tail_body':
        state.tailId = battle.actors.find(other => other.northKe4 === 'tail_part')?.id;
        break;
      case 'burrow': state.nextDigRound = battle.round + 2; break;
      case 'duelist':
        state.damageThisRound = 0;
        state.damagePreviousRound = 0;
        state.blocks = 0;
        break;
    }
  }
}

export function northKe4Targetable(battle, actor) {
  if (actor.northKe4 !== 'tail_part') return true;
  return battle.actors.some(body => isAlive(body) && body.northKe4State?.tailId === actor.id && body.northKe4State.tailWindow);
}

export function northKe4RoundStart(battle, io) {
  for (const actor of battle.actors) {
    const state = actor.northKe4State;
    if (!state || !isAlive(actor)) continue;
    if (state.nextFlightRound <= battle.round) takeFlight(battle, actor, 1, io);
    if (state.groundedUntil < battle.round) delete state.groundedUntil;
    if (state.tailWindow?.until < battle.round) {
      const tail = tailFor(battle, actor);
      delete state.tailWindow;
      if (isAlive(tail)) {
        state.tailSweep = true;
        announce(battle, actor, 'warning', actor.name + ' giấu đuôi và chuẩn bị Vòng Chém Than Hồng.', io);
      }
    }
    if (actor.northKe4 === 'duelist') {
      state.damagePreviousRound = state.damageThisRound ?? 0;
      state.damageThisRound = 0;
      state.fullGuard = state.nextGuardRound === battle.round;
      delete state.nextGuardRound;
      if (state.fullGuard) announce(battle, actor, 'stance', 'Anabel giữ thế đỡ đến hết vòng này.', io);
    }
  }
}

export const northKe4ResistanceMultiplier = actor => actor.northKe4State?.groundedUntil === undefined ? 1 : .5;

export function northKe4PhaseBlocked(actor) {
  const state = actor.northKe4State;
  return Boolean(state?.flight || state?.staggered || state?.nextFlightRound !== undefined);
}

export function northKe4HealthFloor(actor, phaseFloor) {
  const state = actor.northKe4State;
  return Math.max(phaseFloor, state?.tailWindow?.lockedHp ?? 0, state?.callHpFloor ?? 0,
    state?.flight || state?.nextFlightRound !== undefined ? 1 : 0);
}

export function northKe4PhaseChanged(battle, actor, io) {
  const state = actor.northKe4State;
  if (!state) return;
  switch (actor.northKe4) {
    case 'dragon': state.nextFlightRound = Math.max(battle.round + 1, (state.groundedUntil ?? 0) + 1); break;
    case 'lizard': raiseArmor(battle, actor, io); break;
    case 'tail_body':
      if (!isAlive(tailFor(battle, actor))) break;
      state.tailWindow = { until: battle.round + 2, lockedHp: actor.hp };
      announce(battle, actor, 'warning', actor.name + ' lộ đuôi đến hết vòng ' + state.tailWindow.until +
        '. Hạ đuôi để bỏ lớp giảm sát thương thường và chặn đòn quét.', io);
      break;
    case 'burrow':
      state.callPending = true;
      state.callHpFloor = actor.hp;
      state.nextDigRound = battle.round + 1;
      announce(battle, actor, 'warning', actor.name + ' gọi hộ thú vào lượt chính kế tiếp.', io);
      break;
  }
}

const guarding = (battle, actor) => actor.northKe4 === 'duelist' &&
  (battle.round % 2 === 1 || actor.northKe4State.fullGuard);

export function northKe4Incoming(battle, target, effect, direct) {
  const state = target.northKe4State;
  if (!state || damageFlags(effect).effectDamage) return 1;
  if (state.tailId && isAlive(tailFor(battle, target))) return .75;
  return direct && guarding(battle, target) ? .35 : 1;
}

export function blockNorthKe4Damage(battle, attacker, target, effect, context, io) {
  if (attacker?.team === target.team) return false;
  const state = target.northKe4State;
  if (target.northKe4 === 'tail_part') return !northKe4Targetable(battle, target);
  if (!state?.burrow || damageFlags(effect).effectDamage) return false;
  if (context && !context.reaction && !context.automatic && !context.northAmbush) {
    context.northAmbush = target;
    announce(battle, target, 'blocked', target.name + ' tránh đòn dưới nền đá. Dùng sát thương hiệu ứng để ép nó trồi lên.', io);
  }
  return true;
}

function surface(battle, actor, interrupted, io) {
  const state = actor.northKe4State;
  delete state.burrow;
  state.nextDigRound = battle.round + 3;
  actor.statuses = actor.statuses.filter(status => status.id !== 'north4_digging');
  if (interrupted) announce(battle, actor, 'interrupted', actor.name + ' bị sát thương hiệu ứng ép trồi lên.', io);
}

export function observeNorthKe4Hit(battle, source, target, effect, damage, context, io) {
  if (!target.northKe4 || source?.team === target.team || !isAlive(target)) return;
  const state = target.northKe4State;
  const effectHit = damageFlags(effect).effectDamage;
  switch (target.northKe4) {
    case 'dragon':
      if (!state.flight) break;
      // Count resolved hit power even at an HP stopper, so the break stays possible.
      state.flight.hp = Math.max(0, state.flight.hp - damage.power * (effectHit ? 2 : 1));
      if (state.flight.hp > 0) break;
      delete state.flight;
      state.groundedUntil = battle.round + 2;
      announce(battle, target, 'interrupted', target.name + ' rơi xuống. Hủy cú bổ nhào, RES giảm 50% đến hết vòng ' +
         state.groundedUntil + '.', io);
      break;
    case 'lizard':
      if (!state.armored || !damage.absorbed || target.shield > 0) break;
      state.armored = false;
      state.staggered = true;
      announce(battle, target, 'interrupted', target.name + ' vỡ giáp và mất lượt chính kế tiếp.', io);
      break;
    case 'burrow':
      if (effectHit && state.burrow && damage.actual > 0) surface(battle, target, true, io);
      break;
    case 'duelist':
      if (!damage.actual) break;
      state.damageThisRound = (state.damageThisRound ?? 0) + damage.actual;
      if (state.damagePreviousRound > 0 && state.damagePreviousRound + state.damageThisRound > 4000 && !state.nextGuardRound) {
        state.nextGuardRound = battle.round + 1;
        announce(battle, target, 'warning', 'Anabel đã chịu hơn 4.000 sát thương trong hai vòng liên tiếp. Cô sẽ giữ thế đỡ suốt vòng sau.', io);
      }
      if (!effectHit && context && guarding(battle, target)) (context.northGuards ??= new Set()).add(target);
      break;
  }
}

export function observeNorthKe4Defeat(battle, target, io) {
  if (target.northKe4 !== 'tail_part') return;
  const body = battle.actors.find(actor => isAlive(actor) && actor.northKe4State?.tailId === target.id);
  if (!body) return;
  delete body.northKe4State.tailWindow;
  delete body.northKe4State.tailSweep;
  announce(battle, body, 'interrupted', 'Đuôi kiếm gãy. Hỏa tích mất lớp giảm sát thương thường và đòn quét đuôi.', io);
}

export function finishNorthKe4Attack(battle, attacker, context, io) {
  for (const duelist of context.northGuards ?? []) {
    if (!isAlive(duelist) || ++duelist.northKe4State.blocks < 2) continue;
    duelist.northKe4State.blocks = 0;
    io.heal(battle, duelist, Math.floor(duelist.stats.maxHp * .08), duelist.id, 'Giữ Vững Hàng Kiếm');
  }
  context.northGuards?.clear();
  const owner = context.northAmbush;
  delete context.northAmbush;
  const state = owner?.northKe4State;
  if (!state?.burrow || !isAlive(owner) || !isAlive(attacker) || state.counteredRound === battle.round) return;
  state.counteredRound = battle.round;
  io.counter(battle, owner, attacker, 'north4.ambush');
}

export function consumeNorthKe4Stagger(battle, actor, io) {
  if (battle.phase !== 'main' || !actor.northKe4State?.staggered) return false;
  actor.northKe4State.staggered = false;
  for (const ally of battle.actors.filter(other => other.team !== actor.team && isAlive(other))) {
    io.status(battle, ally, 'north4_crit_lock', 4, actor.id);
  }
  announce(battle, actor, 'recovery', actor.name + ' đứng dậy. Rung chấn khóa Bạo Kích trong 4 lượt chính.', io);
  return true;
}

export function northKe4BossJob(battle, actor) {
  if (battle.phase !== 'main') return null;
  const state = actor.northKe4State;
  if (!state) return null;
  if (state.flight) return state.flight.readyRound <= battle.round ? 'north4.dragon_wipe' : '$wait';
  if (state.burrow) return state.burrow.readyRound <= battle.round ? 'north4.erupt' : '$wait';
  if (state.callPending) return 'north4.call';
  if (state.nextDigRound <= battle.round) return 'north4.dig';
  if (state.tailSweep) return 'north4.blade_sweep';
  return null;
}

export function northKe4BossCast(battle, actor, skill, io) {
  const state = actor.northKe4State;
  if (!state) return;
  switch (skill.id) {
    case 'north4.dragon_wipe': delete state.flight; break;
    case 'north4.call':
      state.callPending = false;
      delete state.callHpFloor;
      break;
    case 'north4.blade_sweep': delete state.tailSweep; break;
    case 'north4.dig':
      state.burrow = { readyRound: battle.round + 2 };
      delete state.nextDigRound;
      announce(battle, actor, 'warning', actor.name + ' lặn xuống đá. Sừng sẽ trồi lên ở vòng ' +
        state.burrow.readyRound + ' nếu chưa bị ép lên mặt đất.', io);
      break;
    case 'north4.erupt': surface(battle, actor, false, io); break;
  }
}

export function northKe4Notices(battle) {
  return battle.actors.flatMap(actor => {
    const state = actor.northKe4State;
    if (!state || !isAlive(actor)) return [];
    const lines = [];
    if (state.flight) lines.push('Thế bay ' + state.flight.hp + '/' + state.flight.maxHp + ' · Bổ nhào vòng ' + state.flight.readyRound + ' · Sát thương hiệu ứng phá gấp đôi');
    if (state.groundedUntil !== undefined) lines.push('Đã rơi · RES giảm 50% đến hết vòng ' + state.groundedUntil);
    if (state.armored) lines.push('Giáp phiến đá · Phá khiên để làm boss mất lượt');
    if (state.staggered) lines.push('Vỡ giáp · Mất lượt chính kế tiếp, rồi khóa Bạo Kích');
    if (state.tailWindow) lines.push('Đuôi đang lộ đến hết vòng ' + state.tailWindow.until + ' · Thân giữ ở mốc HP');
    if (state.tailId && !state.tailWindow && isAlive(tailFor(battle, actor))) lines.push('Đuôi đang khép · Thân giảm 25% sát thương thường');
    if (state.tailSweep) lines.push('Sắp quét đuôi · Chuẩn bị khiên hoặc Phòng Thủ');
    if (state.burrow) lines.push('Đang lặn · Sừng trồi vòng ' + state.burrow.readyRound + ' · Sát thương hiệu ứng ép boss trồi lên');
    if (state.callPending) lines.push('Sắp gọi hộ thú có Che Chắn và Khiêu Khích');
    if (actor.northKe4 === 'duelist') {
      lines.push((guarding(battle, actor) ? 'Đang đỡ đòn' : 'Đỡ ở vòng lẻ') +
        ' · Lần đỡ ' + state.blocks + '/2' +
        (state.nextGuardRound ? ' · Giữ thế đỡ vòng sau' : ''));
      for (const move of actor.bossState.pendingMoves) {
        lines.push('Ánh Bình Minh Trên Mũi Kiếm · Quét toàn đội ở vòng ' + move.readyRound);
      }
    }
    return lines.length ? [{ id: actor.id, name: actor.name, lines, flight: state.flight }] : [];
  });
}

export function validateNorthKe4(actor, content, fail) {
  if (actor.northKe4 === undefined) return;
  const expectedPhases = { dragon: 3, lizard: 2, tail_body: 3, burrow: 3, duelist: 1 };
  const valid = actor.northKe4 === 'tail_part' ? !actor.boss && !actor.abilities.length
    : actor.boss?.phases?.length === expectedPhases[actor.northKe4] && Object.hasOwn(expectedPhases, actor.northKe4);
  if (content.enemies[actor.id] !== actor || !valid) fail(actor.id + ': invalid expedition mechanic');
}

export function northKe4FormationLimit(encounter, enemies) {
  const [boss, ...escorts] = enemies;
  if (!boss || encounter.category !== 'north_key' || encounter.hpScalingVersion !== 2 ||
    encounter.victoryEnemyId !== boss.id) return 0;
  if (boss.northKe4 === 'tail_body' && escorts.length === 1 && escorts[0].northKe4 === 'tail_part') return 2;
  if (boss.northKe4 === 'duelist' && escorts.length === 4 && escorts.every(escort => !escort.boss)) return 5;
  return 0;
}
