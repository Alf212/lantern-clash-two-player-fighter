// fighters.js — the two original fighters and their move set.
// One job: define who fights and what each move does. Combat resolution
// lives in combat.js, drawing lives in render.js.

export const MOVE_LIST = {
  jab: {
    name: 'Jab',
    reach: 72,
    damage: 4,
    startupFrames: 4,
    activeFrames: 3,
    recoveryFrames: 8,
    knockback: 60,
    hitstopFrames: 3,
    meterGain: 8,
  },
  heavy: {
    name: 'Heavy Palm',
    reach: 96,
    damage: 8,
    startupFrames: 10,
    activeFrames: 4,
    recoveryFrames: 16,
    knockback: 170,
    hitstopFrames: 5,
    meterGain: 12,
  },
  uppercut: {
    name: 'Lantern Uppercut',
    reach: 62,
    damage: 10,
    startupFrames: 8,
    activeFrames: 5,
    recoveryFrames: 18,
    knockback: 120,
    launchVelocity: -620,
    hitstopFrames: 6,
    meterGain: 14,
  },
  special: {
    name: 'Ember Burst',
    reach: 128,
    damage: 14,
    startupFrames: 12,
    activeFrames: 6,
    recoveryFrames: 20,
    knockback: 260,
    hitstopFrames: 8,
    meterCost: 50,
    meterGain: 0,
  },
};

export const FIGHTER_DEFS = {
  mira: {
    id: 'mira',
    name: 'MIRA EMBER',
    title: 'The Lantern Fox',
    color: '#ff7a2f',
    darkColor: '#c2410c',
    accent: '#ffd166',
    walkSpeed: 260,
    jumpVelocity: -720,
    height: 118,
    width: 46,
    specialName: 'Ember Burst',
  },
  batu: {
    id: 'batu',
    name: 'BATU STONE',
    title: 'The Festival Golem',
    color: '#2ec4b6',
    darkColor: '#0f766e',
    accent: '#a7f3d0',
    walkSpeed: 190,
    jumpVelocity: -640,
    height: 128,
    width: 62,
    specialName: 'Stone Quake',
  },
};

export function createFighter(defId, startX, facing) {
  const def = FIGHTER_DEFS[defId];
  return {
    def,
    x: startX,
    y: 0, // feet offset above the floor; 0 = standing on the ground
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    maxHp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateFrames: 0,
    currentMove: null,
    moveFrames: 0,
    moveHasHit: false,
    blocking: false,
    roundsWon: 0,
    walkCycle: 0,
  };
}

export function fighterMoveDuration(move) {
  return move.startupFrames + move.activeFrames + move.recoveryFrames;
}

export function isMoveActive(fighter) {
  if (fighter.state !== 'attack' || !fighter.currentMove) return false;
  const move = MOVE_LIST[fighter.currentMove];
  return (
    fighter.moveFrames >= move.startupFrames &&
    fighter.moveFrames < move.startupFrames + move.activeFrames
  );
}

export function startMove(fighter, moveId) {
  const move = MOVE_LIST[moveId];
  if (moveId === 'special' && fighter.meter < (move.meterCost || 0)) return false;
  if (moveId === 'special') fighter.meter -= move.meterCost;
  fighter.state = 'attack';
  fighter.currentMove = moveId;
  fighter.moveFrames = 0;
  fighter.moveHasHit = false;
  fighter.stateFrames = 0;
  return true;
}

export function endAttack(fighter) {
  fighter.state = 'idle';
  fighter.currentMove = null;
  fighter.moveFrames = 0;
  fighter.stateFrames = 0;
}
