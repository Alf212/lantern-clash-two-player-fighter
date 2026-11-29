// render.js — everything the player sees, drawn on one canvas.
// One job: draw the stage, the two fighters, the HUD, sparks and banners.
// Game logic never lives here; it only reads the match state.

import { ARENA } from './combat.js';

const W = ARENA.width;
const H = ARENA.height;
const FLOOR = ARENA.floorY;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lanterns = [
    { x: 90, y: 96, color: '#ff9f43', phase: 0 },
    { x: 250, y: 70, color: '#ff6b6b', phase: 1.3 },
    { x: 470, y: 88, color: '#ffd166', phase: 2.1 },
    { x: 690, y: 72, color: '#ff9f43', phase: 0.7 },
    { x: 870, y: 98, color: '#ff6b6b', phase: 2.8 },
  ];

  function drawStage(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b1040');
    sky.addColorStop(0.55, '#3b1d5e');
    sky.addColorStop(1, '#7c2d4e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 210;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 900 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Moon.
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(812, 92, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5cf7d';
    ctx.beginPath();
    ctx.arc(798, 82, 8, 0, Math.PI * 2);
    ctx.arc(826, 104, 6, 0, Math.PI * 2);
    ctx.fill();

    // Distant rooftops.
    ctx.fillStyle = '#241640';
    ctx.fillRect(0, 330, 180, 140);
    ctx.fillRect(760, 350, 200, 120);
    ctx.fillRect(330, 360, 260, 110);
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 14; i++) {
      ctx.globalAlpha = 0.75;
      ctx.fillRect(24 + (i * 67) % 880, 372 + ((i * 53) % 3) * 26, 10, 12);
    }
    ctx.globalAlpha = 1;

    // Hanging lanterns, gently swaying.
    for (const lamp of lanterns) {
      const sway = Math.sin(time / 1400 + lamp.phase) * 6;
      ctx.strokeStyle = 'rgba(20,10,30,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lamp.x, 0);
      ctx.lineTo(lamp.x + sway, lamp.y - 14);
      ctx.stroke();
      ctx.fillStyle = lamp.color;
      ctx.beginPath();
      ctx.ellipse(lamp.x + sway, lamp.y, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(lamp.x + sway - 2, lamp.y - 17, 4, 34);
      ctx.fillStyle = 'rgba(255,220,120,0.25)';
      ctx.beginPath();
      ctx.arc(lamp.x + sway, lamp.y, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rooftop floor.
    const floor = ctx.createLinearGradient(0, FLOOR, 0, H);
    floor.addColorStop(0, '#5b3a29');
    floor.addColorStop(0.12, '#7a4a33');
    floor.addColorStop(1, '#3a2418');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let x = 0; x < W; x += 64) ctx.fillRect(x, FLOOR + 2, 2, H - FLOOR - 2);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, FLOOR, W, 4);
  }

  function drawFighterShadow(fighter) {
    const heightFactor = Math.max(0.25, 1 + fighter.y / 500);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, FLOOR + 8, fighter.def.width * 0.62 * heightFactor, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMira(fighter, pose) {
    const c = fighter.def;
    const f = fighter.facing;
    const bob = pose === 'idle' ? Math.sin(fighter.walkCycle / 22) * 2 : 0;
    const feetY = FLOOR + fighter.y + bob;
    const topY = feetY - c.height;
    ctx.save();
    ctx.translate(fighter.x, feetY);
    ctx.scale(f, 1);
    // Tail.
    ctx.fillStyle = c.darkColor;
    ctx.beginPath();
    ctx.moveTo(-8, -58);
    ctx.quadraticCurveTo(-44, -66, -40, -34);
    ctx.quadraticCurveTo(-26, -40, -10, -34);
    ctx.closePath();
    ctx.fill();
    // Legs.
    ctx.fillStyle = '#2d1b12';
    const step = pose === 'walk' ? Math.sin(fighter.walkCycle / 6) * 10 : 0;
    ctx.fillRect(-14, -34 + step * 0.2, 11, 34 - step * 0.2);
    ctx.fillRect(4, -34 - step * 0.2, 11, 34 + step * 0.2);
    // Body robe.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(-20, -34);
    ctx.lineTo(-17, -82);
    ctx.lineTo(16, -82);
    ctx.lineTo(20, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-17, -58, 33, 5);
    // Arm: extended when attacking.
    ctx.fillStyle = c.darkColor;
    if (pose === 'attack') {
      ctx.fillRect(12, -76, 42, 10);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(56, -71, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'block') {
      ctx.fillRect(10, -78, 10, 34);
    } else {
      ctx.fillRect(12, -76, 10, 30);
    }
    // Head with fox ears.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(0, -96, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -106);
    ctx.lineTo(-18, -126);
    ctx.lineTo(-4, -112);
    ctx.moveTo(12, -108);
    ctx.lineTo(18, -127);
    ctx.lineTo(6, -111);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(7, -97, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1040';
    ctx.beginPath();
    ctx.arc(8, -97, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Scarf.
    ctx.fillStyle = c.accent;
    ctx.fillRect(-18, -84, 30, 6);
    ctx.restore();
    void topY;
  }

  function drawBatu(fighter, pose) {
    const c = fighter.def;
    const f = fighter.facing;
    const feetY = FLOOR + fighter.y;
    ctx.save();
    ctx.translate(fighter.x, feetY);
    ctx.scale(f, 1);
    // Legs.
    ctx.fillStyle = '#1f2a2e';
    const step = pose === 'walk' ? Math.sin(fighter.walkCycle / 6) * 8 : 0;
    ctx.fillRect(-22, -36 + step * 0.2, 16, 36 - step * 0.2);
    ctx.fillRect(6, -36 - step * 0.2, 16, 36 + step * 0.2);
    // Bulky stone body.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(-30, -36);
    ctx.lineTo(-27, -88);
    ctx.lineTo(27, -88);
    ctx.lineTo(30, -36);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.darkColor;
    ctx.fillRect(-27, -64, 54, 6);
    // Shoulder pads.
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(-24, -84, 11, 0, Math.PI * 2);
    ctx.arc(24, -84, 11, 0, Math.PI * 2);
    ctx.fill();
    // Arm: big fist forward when attacking.
    ctx.fillStyle = c.darkColor;
    if (pose === 'attack') {
      ctx.fillRect(16, -82, 46, 14);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(66, -75, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'block') {
      ctx.fillRect(14, -84, 12, 42);
    } else {
      ctx.fillRect(18, -80, 12, 36);
    }
    // Head with stone brow.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(0, -102, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.darkColor;
    ctx.fillRect(-16, -114, 32, 7);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(8, -102, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1040';
    ctx.beginPath();
    ctx.arc(9, -102, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFighter(fighter) {
    let pose = 'idle';
    if (fighter.state === 'walk') pose = 'walk';
    else if (fighter.state === 'jump') pose = 'jump';
    else if (fighter.state === 'attack') pose = 'attack';
    else if (fighter.state === 'block') pose = 'block';
    else if (fighter.state === 'hit') pose = 'hit';

    drawFighterShadow(fighter);
    ctx.save();
    if (fighter.state === 'hit') {
      ctx.translate(Math.sin(fighter.stateFrames * 2.2) * 3, 0);
    }
    if (fighter.state === 'ko') {
      // Fallen on the floor, facing up.
      ctx.translate(fighter.x, FLOOR + 6);
      ctx.rotate(fighter.facing * -0.12);
      ctx.fillStyle = fighter.def.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, fighter.def.height / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fighter.def.darkColor;
      ctx.beginPath();
      ctx.arc(fighter.facing * fighter.def.height * 0.32, -6, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    if (fighter.def.id === 'mira') drawMira(fighter, pose);
    else drawBatu(fighter, pose);
    ctx.restore();

    if (fighter.state === 'win') {
      ctx.fillStyle = fighter.def.accent;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', fighter.x, FLOOR + fighter.y - fighter.def.height - 26);
    }
  }

  function drawHealthBar(x, y, width, fighter, alignRight) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, width + 6, 26);
    ctx.fillStyle = '#3f1d1d';
    ctx.fillRect(x, y, width, 20);
    const ratio = Math.max(0, fighter.hp / fighter.maxHp);
    const grad = ctx.createLinearGradient(x, y, x + width, y);
    grad.addColorStop(0, '#22c55e');
    grad.addColorStop(0.55, '#eab308');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = grad;
    if (alignRight) ctx.fillRect(x + width * (1 - ratio), y, width * ratio, 20);
    else ctx.fillRect(x, y, width * ratio, 20);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText(fighter.def.name, alignRight ? x + width : x, y + 38);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = fighter.def.accent;
    ctx.fillText(fighter.def.title, alignRight ? x + width : x, y + 54);
    // Meter.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y + 60, width + 6, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + 62, width, 6);
    ctx.fillStyle = fighter.meter >= 50 ? '#facc15' : '#38bdf8';
    ctx.fillRect(x, y + 62, width * (fighter.meter / 100), 6);
  }

  function drawHud(match) {
    drawHealthBar(28, 22, 360, match.p1, false);
    drawHealthBar(572, 22, 360, match.p2, true);
    // Round timer.
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.arc(480, 46, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(match.timerSeconds))), 480, 55);
    // Round pips.
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('●'.repeat(match.p1.roundsWon) + '○'.repeat(Math.max(0, 1 - match.p1.roundsWon)), 400, 110);
    ctx.fillText('○'.repeat(Math.max(0, 1 - match.p2.roundsWon)) + '●'.repeat(match.p2.roundsWon), 560, 110);
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
      ctx.fill();
      if (p.spark) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - p.size * 2.4, p.y);
        ctx.lineTo(p.x + p.size * 2.4, p.y);
        ctx.moveTo(p.x, p.y - p.size * 2.4);
        ctx.lineTo(p.x, p.y + p.size * 2.4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFlash(flash) {
    if (!flash || flash.life <= 0) return;
    const ratio = flash.life / flash.maxLife;
    const radius = (flash.big ? 46 : 32) * (1.6 - ratio * 0.6);
    ctx.globalAlpha = ratio;
    const glow = ctx.createRadialGradient(flash.x, flash.y, 2, flash.x, flash.y, radius);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.45, 'rgba(255,209,102,0.75)');
    glow.addColorStop(1, 'rgba(255,122,47,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawDamageNumbers(numbers) {
    ctx.textAlign = 'center';
    for (const n of numbers) {
      ctx.globalAlpha = Math.max(0, n.life / n.maxLife);
      ctx.fillStyle = n.blocked ? '#93c5fd' : '#fff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(n.blocked ? 'BLOCK' : `-${n.damage}`, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(text, subtext) {
    ctx.fillStyle = 'rgba(10,5,25,0.55)';
    ctx.fillRect(0, 190, W, 120);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 480, 252);
    if (subtext) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(subtext, 480, 288);
    }
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(10,5,25,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN CLASH', 480, 170);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('MIRA EMBER  vs  BATU STONE', 480, 212);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('A two-player fighting game on one keyboard — first to knock out the other wins the round.', 480, 250);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press ENTER or click FIGHT to start', 480, 300);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '16px sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H uppercut · J special', 480, 360);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / uppercut · Right Shift special', 480, 388);
    ctx.fillText('Special costs 50 meter — build meter by landing hits. R rematches after a K.O.', 480, 416);
  }

  return {
    draw(match, time) {
      ctx.save();
      if (match.shakeFrames > 0) {
        ctx.translate((Math.random() - 0.5) * match.shakeFrames, (Math.random() - 0.5) * match.shakeFrames);
      }
      drawStage(time);
      if (match.phase === 'title') {
        drawFighter(match.p1);
        drawFighter(match.p2);
        drawHud(match);
        drawTitle();
      } else {
        drawFighter(match.p1);
        drawFighter(match.p2);
        drawParticles(match.particles);
        drawFlash(match.flash);
        drawDamageNumbers(match.damageNumbers);
        drawHud(match);
        if (match.phase === 'intro') drawBanner('ROUND 1', 'FIGHT!');
        if (match.phase === 'over' && match.winner) {
          drawBanner('K.O.!', `${match.winner.def.name} WINS — press R or click REMATCH`);
        } else if (match.phase === 'over') {
          drawBanner('TIME!', `${match.winner ? match.winner.def.name + ' WINS' : 'DRAW'} — press R or click REMATCH`);
        }
      }
      ctx.restore();
    },
  };
}
