// game.js — the match loop and round state machine.
// One job: own the match state (title → intro → fight → over), step the
// fighters each frame, and translate input intents into moves. Rendering
// lives in render.js, hit math in combat.js, sound in audio.js.

import { createFighter, startMove, MOVE_LIST } from './fighters.js';
import {
  ARENA,
  resolveAttackHit,
  advanceAttack,
  applyKnockbackDecay,
  clampToArena,
  keepFightersApart,
} from './combat.js';

const GRAVITY = 2100;
const ROUND_SECONDS = 60;
const ATTACK_KEYS = ['jab', 'heavy', 'uppercut', 'special'];

export function createMatch(input, audio, onPhaseChange) {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  const autotest = params.get('autotest') === '1';
  // A staged scene is a frozen frame: the match state is set once and the
  // renderer draws it as-is, so sparks and poses survive until the shot.
  const frozenScene = scene !== null;

  const match = {
    phase: 'title', // title | intro | fight | over
    p1: createFighter('mira', 330, 1),
    p2: createFighter('batu', 630, -1),
    timerSeconds: ROUND_SECONDS,
    timerFrames: ROUND_SECONDS * 60,
    winner: null,
    particles: [],
    damageNumbers: [],
    hitstopFrames: 0,
    shakeFrames: 0,
    phaseFrames: 0,
    time: 0,
    autotest,
  };

  function setPhase(phase) {
    match.phase = phase;
    match.phaseFrames = 0;
    if (onPhaseChange) onPhaseChange(phase);
  }

  function resetFighters() {
    match.p1 = createFighter('mira', 330, 1);
    match.p2 = createFighter('batu', 630, -1);
    match.timerSeconds = ROUND_SECONDS;
    match.timerFrames = ROUND_SECONDS * 60;
    match.winner = null;
    match.particles = [];
    match.damageNumbers = [];
    match.hitstopFrames = 0;
    match.shakeFrames = 0;
  }

  function startRound() {
    resetFighters();
    setPhase('intro');
    audio.roundStart();
  }

  function spawnHitSpark(x, y, color, big) {
    const count = big ? 18 : 10;
    match.flash = { x, y, life: 12, maxLife: 12, big };
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 120 + Math.random() * (big ? 380 : 220);
      match.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: big ? 26 : 16,
        maxLife: big ? 26 : 16,
        size: big ? 8 : 5.5,
        color: i % 3 === 0 ? '#fff' : color,
        spark: i % 2 === 0,
      });
    }
  }

  function handleHit(event) {
    const { move, defender, blocked, damage, x, y } = event;
    spawnHitSpark(x, y, blocked ? '#93c5fd' : '#ffd166', move.damage >= 10);
    match.damageNumbers.push({
      x,
      y: y - 24,
      damage,
      blocked,
      life: 34,
      maxLife: 34,
    });
    match.hitstopFrames = move.hitstopFrames;
    match.shakeFrames = blocked ? 2 : Math.min(9, 2 + move.damage);
    if (blocked) audio.block();
    else audio.hit(move.damage / 14);
    if (move.name === 'Ember Burst' || move.name === 'Stone Quake') audio.special();
    if (defender.hp <= 0) endRound(defender === match.p1 ? match.p2 : match.p1, true);
  }

  function endRound(winner, byKo) {
    match.winner = winner;
    const loser = winner === match.p1 ? match.p2 : match.p1;
    loser.state = 'ko';
    loser.stateFrames = 0;
    loser.hp = 0;
    winner.state = 'win';
    winner.roundsWon += 1;
    setPhase('over');
    if (byKo) audio.ko();
    audio.stopMusic();
  }

  function updateFighter(fighter, foe, held, pressed) {
    fighter.stateFrames += 1;
    if (fighter.state === 'ko' || fighter.state === 'win') return;
    fighter.facing = foe.x >= fighter.x ? 1 : -1;

    if (fighter.state === 'hit') {
      fighter.x += fighter.vx / 60;
      applyKnockbackDecay(fighter);
      if (fighter.stateFrames > 14) {
        fighter.state = 'idle';
        fighter.stateFrames = 0;
      }
      return;
    }
    if (fighter.state === 'attack') {
      advanceAttack(fighter);
      return;
    }

    // Blocking: hold back toward the opponent or the block key.
    const towardFoe = fighter.facing === 1 ? held.right : held.left;
    const awayFromFoe = fighter.facing === 1 ? held.left : held.right;
    fighter.blocking = Boolean(held.block || awayFromFoe);
    if (fighter.blocking && fighter.y === 0) {
      fighter.state = 'block';
    } else if (fighter.state === 'block' && !fighter.blocking) {
      fighter.state = 'idle';
    }

    if (fighter.state !== 'block') {
      for (const key of ATTACK_KEYS) {
        if (pressed[key]) {
          if (startMove(fighter, key)) {
            if (key === 'special') audio.special();
            else audio.whiff();
          }
          return;
        }
      }
    }

    if (fighter.y === 0 && pressed.jump && fighter.state !== 'block') {
      fighter.vy = fighter.def.jumpVelocity;
      fighter.state = 'jump';
      audio.jump();
    }

    if (fighter.state !== 'jump') {
      let move = 0;
      if (held.left) move -= 1;
      if (held.right) move += 1;
      if (fighter.blocking) move = 0;
      fighter.vx = move * fighter.def.walkSpeed;
      if (move !== 0 && fighter.state !== 'block') {
        fighter.state = 'walk';
        fighter.walkCycle += 1;
      } else if (fighter.state === 'walk') {
        fighter.state = 'idle';
      }
      void towardFoe;
    }

    fighter.x += fighter.vx / 60;
    fighter.y += fighter.vy / 60;
    fighter.vy += (GRAVITY / 60) * (1 / 60) * 60;
    if (fighter.y > 0) {
      fighter.y = 0;
      fighter.vy = 0;
      if (fighter.state === 'jump') fighter.state = 'idle';
    }
    clampToArena(fighter);
  }

  // Simple built-in sparring brain, used only when ?autotest=1 so the game
  // can prove a round ends with a winner without a human at the keyboard.
  function autotestIntent(fighter, foe, frame) {
    const intent = { held: { left: false, right: false, jump: false, block: false }, pressed: {} };
    const gap = Math.abs(foe.x - fighter.x);
    const closing = fighter === match.p1;
    if (gap > 90) {
      if (foe.x > fighter.x) intent.held.right = true;
      else intent.held.left = true;
    } else if (closing && frame % 47 === 0) {
      intent.pressed.heavy = true;
    } else if (!closing && frame % 53 === 0) {
      intent.pressed.jab = true;
    } else if (frame % 89 === 0 && fighter.meter >= 50) {
      intent.pressed.special = true;
    }
    if (frame % 131 === 0) intent.pressed.jump = true;
    return intent;
  }

  function updateFight() {
    const frame = match.phaseFrames;
    const pressed = input.consumePressed();
    let p1Held = input.held.p1;
    let p2Held = input.held.p2;
    let p1Pressed = pressed.p1;
    let p2Pressed = pressed.p2;
    if (autotest) {
      const a1 = autotestIntent(match.p1, match.p2, frame);
      const a2 = autotestIntent(match.p2, match.p1, frame + 23);
      p1Held = { ...p1Held, ...a1.held };
      p2Held = { ...p2Held, ...a2.held };
      p1Pressed = { ...p1Pressed, ...a1.pressed };
      p2Pressed = { ...p2Pressed, ...a2.pressed };
    }

    if (match.hitstopFrames > 0) {
      match.hitstopFrames -= 1;
      return;
    }

    updateFighter(match.p1, match.p2, p1Held, p1Pressed);
    updateFighter(match.p2, match.p1, p2Held, p2Pressed);
    resolveAttackHit(match.p1, match.p2, handleHit);
    resolveAttackHit(match.p2, match.p1, handleHit);
    keepFightersApart(match.p1, match.p2);

    for (const p of match.particles) {
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.vy += 500 / 60;
      p.life -= 1;
    }
    match.particles = match.particles.filter((p) => p.life > 0);
    if (match.flash && match.flash.life > 0) match.flash.life -= 1;
    for (const n of match.damageNumbers) {
      n.y -= 0.7;
      n.life -= 1;
    }
    match.damageNumbers = match.damageNumbers.filter((n) => n.life > 0);
    if (match.shakeFrames > 0) match.shakeFrames -= 1;

    match.timerFrames -= 1;
    match.timerSeconds = match.timerFrames / 60;
    if (match.timerFrames <= 0) {
      const winner =
        match.p1.hp === match.p2.hp ? null : match.p1.hp > match.p2.hp ? match.p1 : match.p2;
      if (winner) endRound(winner, false);
      else {
        match.winner = null;
        setPhase('over');
      }
    }
  }

  function applyScene(name) {
    // Staged moments for screenshots, all rendered by the game's own code:
    // they set match state, then the normal renderer draws it.
    resetFighters();
    if (name === 'cover') {
      match.p1.x = 400;
      match.p2.x = 512;
      match.p1.hp = 78;
      match.p2.hp = 64;
      match.p1.meter = 62;
      match.p2.meter = 41;
      match.timerSeconds = 42;
      match.timerFrames = 42 * 60;
      startMove(match.p1, 'heavy');
      match.p1.moveFrames = MOVE_LIST.heavy.startupFrames + 1;
      spawnHitSpark(478, ARENA.floorY - 70, '#ffd166', true);
      match.damageNumbers.push({ x: 478, y: ARENA.floorY - 130, damage: 8, blocked: false, life: 34, maxLife: 34 });
      setPhase('fight');
    } else if (name === 'fight') {
      match.p1.x = 360;
      match.p2.x = 620;
      match.p2.y = -90;
      match.p2.vy = 200;
      match.p2.state = 'jump';
      match.p1.hp = 71;
      match.p2.hp = 83;
      match.p1.meter = 35;
      match.p2.meter = 58;
      match.timerSeconds = 51;
      match.timerFrames = 51 * 60;
      setPhase('fight');
    } else if (name === 'special') {
      match.p1.x = 390;
      match.p2.x = 520;
      match.p1.hp = 66;
      match.p2.hp = 49;
      match.p1.meter = 50;
      match.p2.meter = 22;
      match.timerSeconds = 33;
      match.timerFrames = 33 * 60;
      startMove(match.p1, 'special');
      match.p1.moveFrames = MOVE_LIST.special.startupFrames + 2;
      match.p1.meter = 50;
      spawnHitSpark(485, ARENA.floorY - 80, '#ff7a2f', true);
      spawnHitSpark(485, ARENA.floorY - 80, '#ffd166', true);
      match.damageNumbers.push({ x: 485, y: ARENA.floorY - 150, damage: 14, blocked: false, life: 34, maxLife: 34 });
      setPhase('fight');
    } else if (name === 'ko') {
      match.p1.x = 400;
      match.p2.x = 560;
      match.p1.hp = 57;
      match.p2.hp = 0;
      match.p1.meter = 74;
      match.p2.meter = 12;
      match.timerSeconds = 28;
      match.timerFrames = 28 * 60;
      match.p2.state = 'ko';
      match.p1.state = 'win';
      match.winner = match.p1;
      match.p1.roundsWon = 1;
      setPhase('over');
    }
    match.hitstopFrames = 0;
  }

  if (scene) applyScene(scene);
  else if (autotest) startRound();

  return {
    match,
    startRound,
    update() {
      match.time += 1;
      match.phaseFrames += 1;
      if (match.phase === 'title') {
        const pressed = input.consumePressed();
        if (pressed.p1.jab || pressed.p2.jab) {
          audio.unlock();
          audio.startMusic();
          startRound();
        }
      } else if (match.phase === 'intro') {
        if (match.phaseFrames > 90) setPhase('fight');
      } else if (match.phase === 'fight') {
        if (!frozenScene) updateFight();
      } else if (match.phase === 'over') {
        if (frozenScene) return;
        const pressed = input.consumePressed();
        if (pressed.p1.jab || pressed.p2.jab || pressed.p1.heavy || pressed.p2.heavy) {
          startRound();
        }
        for (const p of match.particles) {
          p.x += p.vx / 60;
          p.y += p.vy / 60;
          p.life -= 1;
        }
        match.particles = match.particles.filter((p) => p.life > 0);
        if (match.flash && match.flash.life > 0) match.flash.life -= 1;
      }
    },
    // Exposed for the on-screen FIGHT / REMATCH buttons.
    startFromButton() {
      audio.unlock();
      audio.startMusic();
      startRound();
    },
    rematchFromButton() {
      startRound();
    },
  };
}
