// combat.js — hit resolution between the two fighters.
// One job: decide when an active move connects, how much it hurts, and
// what knockback, launch and hit-stop it causes. No drawing here.

import { MOVE_LIST, isMoveActive, endAttack } from './fighters.js';

export const ARENA = {
  width: 960,
  height: 540,
  floorY: 462,
  leftWall: 40,
  rightWall: 920,
};

function fightersOverlapHorizontally(attacker, defender, reach) {
  const gap = Math.abs(defender.x - attacker.x);
  const facingToward = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 10;
  return facingToward && gap < reach + defender.def.width / 2;
}

function heightsOverlap(attacker, defender) {
  // Attacks whiff against a jumping opponent who is clearly above the blow,
  // except uppercuts, which are built to catch jumpers.
  if (attacker.currentMove === 'uppercut') return defender.y > -140;
  return defender.y > -70;
}

export function resolveAttackHit(attacker, defender, onHit) {
  if (!isMoveActive(attacker) || attacker.moveHasHit) return false;
  const move = MOVE_LIST[attacker.currentMove];
  if (!fightersOverlapHorizontally(attacker, defender, move.reach)) return false;
  if (!heightsOverlap(attacker, defender)) return false;
  attacker.moveHasHit = true;

  const blocked = defender.blocking && defender.state !== 'hit' && defender.state !== 'ko';
  const damage = blocked ? 1 : move.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.meter = Math.min(100, attacker.meter + (blocked ? 3 : move.meterGain));
  defender.meter = Math.min(100, defender.meter + (blocked ? 6 : 4));

  const direction = Math.sign(defender.x - attacker.x) || attacker.facing;
  if (blocked) {
    defender.vx = direction * 90;
    defender.state = 'block';
    defender.stateFrames = 0;
  } else {
    defender.state = 'hit';
    defender.stateFrames = 0;
    defender.vx = direction * move.knockback;
    if (move.launchVelocity) defender.vy = move.launchVelocity;
  }
  onHit({
    move,
    attacker,
    defender,
    blocked,
    damage,
    x: defender.x - direction * (defender.def.width / 2 + 6),
    y: ARENA.floorY + defender.y - defender.def.height * 0.6,
  });
  return true;
}

export function advanceAttack(fighter) {
  if (fighter.state !== 'attack' || !fighter.currentMove) return;
  fighter.moveFrames += 1;
  const move = MOVE_LIST[fighter.currentMove];
  const total = move.startupFrames + move.activeFrames + move.recoveryFrames;
  if (fighter.moveFrames >= total) endAttack(fighter);
}

export function applyKnockbackDecay(fighter) {
  fighter.vx *= 0.82;
  if (Math.abs(fighter.vx) < 8) fighter.vx = 0;
}

export function clampToArena(fighter) {
  fighter.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, fighter.x));
}

export function keepFightersApart(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 + 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const direction = gap >= 0 ? 1 : -1;
    a.x -= direction * push;
    b.x += direction * push;
    clampToArena(a);
    clampToArena(b);
  }
}
