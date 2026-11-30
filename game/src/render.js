// Drawing only: the world's state and the current screen in, pixels out.
// A 1280 x 720 view follows the survivor across the vale, scaled to fit the
// window. Day and night are painted as a tint plus stars, a sun and moon
// dial, and warm pools of light around campfires. The HUD shows health,
// hunger, warmth and stamina, the day and time, the inventory bar, the
// crafting panel and the message log — everything a screenshot must show.

import { DAY_LENGTH, DAYLIGHT_END, NIGHT_START, PALETTE, RECIPES, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const TILE = 80;
const PANEL = { width: 640, line: 32 };

function hash(x, y) {
  let value = (x * 374761393 + y * 668265263) | 0;
  value = (value ^ (value >> 13)) | 0;
  value = Math.imul(value, 1274126177);
  return (((value ^ (value >> 16)) >>> 0) % 1000) / 1000;
}

function barColor(value) {
  if (value > 55) return '#7ec850';
  if (value > 28) return '#f2c94c';
  return '#ff5a4a';
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  let cameraX = WORLD.width / 2;
  let cameraY = WORLD.height / 2;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${'system-ui, sans-serif'}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawGround(state) {
    const left = Math.max(0, Math.floor((cameraX - VIEW.width / 2) / TILE));
    const top = Math.max(0, Math.floor((cameraY - VIEW.height / 2) / TILE));
    const right = Math.min(Math.ceil(WORLD.width / TILE), Math.ceil((cameraX + VIEW.width / 2) / TILE));
    const bottom = Math.min(Math.ceil(WORLD.height / TILE), Math.ceil((cameraY + VIEW.height / 2) / TILE));
    for (let ty = top; ty < bottom; ty += 1) {
      for (let tx = left; tx < right; tx += 1) {
        const roll = hash(tx, ty);
        context.fillStyle = roll < 0.45 ? PALETTE.grassA : roll < 0.8 ? PALETTE.grassB : PALETTE.grassC;
        context.fillRect(tx * TILE, ty * TILE, TILE, TILE);
        if (roll > 0.72) {
          context.fillStyle = PALETTE.meadow;
          context.fillRect(tx * TILE + 14 + roll * 30, ty * TILE + 20 + roll * 24, 10, 5);
        }
      }
    }
    context.strokeStyle = 'rgba(0,0,0,0.25)';
    context.lineWidth = 6;
    context.strokeRect(3, 3, WORLD.width - 6, WORLD.height - 6);
  }

  function drawPond(node) {
    context.fillStyle = PALETTE.pondDeep;
    context.beginPath();
    context.ellipse(node.x, node.y, 92, 66, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.pond;
    context.beginPath();
    context.ellipse(node.x, node.y, 78, 54, 0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(node.x - 8, node.y - 6, 40, 20, 0.3, 0.2, 2.4);
    context.stroke();
  }

  function drawNode(node, time) {
    if (!node.alive) {
      if (node.kind === 'tree') {
        context.fillStyle = PALETTE.treeTrunk;
        context.fillRect(node.x - 10, node.y - 6, 20, 12);
      }
      return;
    }
    const sway = Math.sin(time * 1.4 + node.sway) * 2;
    if (node.kind === 'tree') {
      context.fillStyle = PALETTE.treeTrunk;
      context.fillRect(node.x - 6, node.y - 8, 12, 34);
      circle(node.x + sway, node.y - 26, 30, PALETTE.treeLeaf);
      circle(node.x - 16 + sway, node.y - 12, 20, PALETTE.treeLeaf2);
      circle(node.x + 16 + sway, node.y - 12, 20, PALETTE.treeLeaf3);
      circle(node.x + sway, node.y - 44, 18, PALETTE.treeLeaf2);
    } else if (node.kind === 'rock') {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.moveTo(node.x - 26, node.y + 14);
      context.lineTo(node.x - 14, node.y - 18);
      context.lineTo(node.x + 12, node.y - 22);
      context.lineTo(node.x + 26, node.y + 12);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.moveTo(node.x - 18, node.y + 10);
      context.lineTo(node.x - 10, node.y - 12);
      context.lineTo(node.x + 10, node.y - 14);
      context.lineTo(node.x + 18, node.y + 8);
      context.closePath();
      context.fill();
    } else if (node.kind === 'bush') {
      circle(node.x - 10, node.y, 16, PALETTE.bush);
      circle(node.x + 10, node.y - 4, 16, PALETTE.bush);
      circle(node.x, node.y - 12, 15, '#3a7040');
      for (const [dx, dy] of [[-14, -6], [4, -14], [14, 2]]) {
        circle(node.x + dx, node.y + dy, 5, PALETTE.berry);
      }
    } else if (node.kind === 'mushroom') {
      context.fillStyle = PALETTE.mushroom;
      context.fillRect(node.x - 3, node.y - 4, 6, 12);
      context.fillStyle = PALETTE.mushroomCap;
      context.beginPath();
      context.arc(node.x, node.y - 4, 11, Math.PI, 0);
      context.fill();
      circle(node.x - 4, node.y - 8, 2, '#fff');
    } else if (node.kind === 'flower') {
      context.strokeStyle = '#3c7f33';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(node.x, node.y + 8);
      context.lineTo(node.x, node.y - 4);
      context.stroke();
      circle(node.x, node.y - 6, 5, PALETTE.flower);
    }
    if (node.hp < node.maxHp) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(node.x - 18, node.y - 58, 36, 5);
      context.fillStyle = PALETTE.gold;
      context.fillRect(node.x - 18, node.y - 58, 36 * (node.hp / node.maxHp), 5);
    }
  }

  function drawStructure(structure, time) {
    if (structure.kind === 'campfire') {
      context.fillStyle = PALETTE.rockDark;
      for (let index = 0; index < 6; index += 1) {
        const angle = (index / 6) * Math.PI * 2;
        circle(structure.x + Math.cos(angle) * 20, structure.y + Math.sin(angle) * 12, 6, PALETTE.rock);
      }
      context.fillStyle = '#3a2a18';
      context.fillRect(structure.x - 14, structure.y - 2, 28, 6);
      const flicker = 1 + Math.sin(time * 9 + structure.x) * 0.15;
      context.fillStyle = PALETTE.fire;
      context.beginPath();
      context.moveTo(structure.x - 12, structure.y);
      context.quadraticCurveTo(structure.x - 6, structure.y - 30 * flicker, structure.x, structure.y - 20 * flicker);
      context.quadraticCurveTo(structure.x + 6, structure.y - 30 * flicker, structure.x + 12, structure.y);
      context.closePath();
      context.fill();
      circle(structure.x, structure.y - 6, 6 * flicker, PALETTE.fireCore);
    } else if (structure.kind === 'shelter') {
      context.fillStyle = '#8a6a42';
      context.beginPath();
      context.moveTo(structure.x - 44, structure.y + 16);
      context.lineTo(structure.x - 30, structure.y - 34);
      context.lineTo(structure.x + 44, structure.y + 16);
      context.closePath();
      context.fill();
      context.fillStyle = '#5d7a35';
      context.beginPath();
      context.moveTo(structure.x - 40, structure.y + 12);
      context.lineTo(structure.x - 28, structure.y - 28);
      context.lineTo(structure.x + 40, structure.y + 12);
      context.closePath();
      context.fill();
    } else if (structure.kind === 'snare') {
      context.strokeStyle = '#d8c9a0';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(structure.x, structure.y, structure.sprung ? 6 : 14, 0, Math.PI * 2);
      context.stroke();
      if (!structure.sprung) {
        context.fillStyle = PALETTE.berry;
        circle(structure.x, structure.y, 4, PALETTE.berry);
      }
    } else if (structure.kind === 'beacon') {
      context.fillStyle = PALETTE.treeTrunk;
      context.fillRect(structure.x - 8, structure.y - 70, 16, 76);
      context.fillStyle = PALETTE.rock;
      context.fillRect(structure.x - 22, structure.y - 6, 44, 12);
      const pulse = 0.6 + Math.sin(time * 4) * 0.4;
      const glow = context.createRadialGradient(structure.x, structure.y - 84, 2, structure.x, structure.y - 84, 34);
      glow.addColorStop(0, `rgba(255, 220, 90, ${0.9 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 220, 90, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(structure.x, structure.y - 84, 34, 0, Math.PI * 2);
      context.fill();
      circle(structure.x, structure.y - 84, 9, '#ffe98a');
    }
  }

  function drawRabbit(rabbit, time) {
    if (rabbit.caught) return;
    const hop = Math.abs(Math.sin(time * 6 + rabbit.x)) * 3;
    context.fillStyle = '#b9a68e';
    context.beginPath();
    context.ellipse(rabbit.x, rabbit.y - hop, 11, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#cbb89e';
    context.fillRect(rabbit.x - 2, rabbit.y - 16 - hop, 3, 10);
    context.fillRect(rabbit.x + 3, rabbit.y - 16 - hop, 3, 10);
  }

  function drawWolf(wolf, time) {
    const bob = Math.sin(time * 8 + wolf.x) * 2;
    context.fillStyle = PALETTE.wolfDark;
    context.beginPath();
    context.ellipse(wolf.x, wolf.y + bob, 22, 11, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.wolf;
    context.beginPath();
    context.ellipse(wolf.x - 6, wolf.y + bob - 4, 16, 9, 0, 0, Math.PI * 2);
    context.fill();
    circle(wolf.x - 20, wolf.y + bob - 10, 8, PALETTE.wolf);
    context.fillStyle = PALETTE.wolf;
    context.beginPath();
    context.moveTo(wolf.x - 26, wolf.y + bob - 16);
    context.lineTo(wolf.x - 22, wolf.y + bob - 26);
    context.lineTo(wolf.x - 18, wolf.y + bob - 16);
    context.closePath();
    context.fill();
    circle(wolf.x - 23, wolf.y + bob - 11, 2.4, PALETTE.wolfEye);
    circle(wolf.x + 20, wolf.y + bob + 2, 3, PALETTE.wolfDark);
    if (wolf.hp < 60) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(wolf.x - 18, wolf.y - 34, 36, 5);
      context.fillStyle = PALETTE.danger;
      context.fillRect(wolf.x - 18, wolf.y - 34, 36 * (wolf.hp / 60), 5);
    }
  }

  function drawPlayer(player, time) {
    const blink = player.swing > 0 ? 0 : 0;
    void blink;
    const walkBob = player.moving ? Math.sin(time * 11) * 2 : 0;
    const shadow = context.createRadialGradient(player.x, player.y + 14, 2, player.x, player.y + 14, 22);
    shadow.addColorStop(0, 'rgba(0,0,0,0.35)');
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = shadow;
    context.beginPath();
    context.arc(player.x, player.y + 14, 22, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerCloak;
    context.beginPath();
    context.moveTo(player.x - 13, player.y + 14);
    context.quadraticCurveTo(player.x - 15, player.y - 8, player.x, player.y - 12);
    context.quadraticCurveTo(player.x + 15, player.y - 8, player.x + 13, player.y + 14);
    context.closePath();
    context.fill();
    circle(player.x, player.y - 18, 10, PALETTE.playerSkin);
    context.fillStyle = PALETTE.playerHair;
    context.beginPath();
    context.arc(player.x, player.y - 20, 10, Math.PI, 0);
    context.fill();
    const armAngle = Math.atan2(player.faceY, player.faceX);
    const handX = player.x + Math.cos(armAngle) * 18;
    const handY = player.y - 2 + Math.sin(armAngle) * 10 + walkBob;
    context.strokeStyle = PALETTE.playerSkin;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(player.x, player.y - 2);
    context.lineTo(handX, handY);
    context.stroke();
    if (player.swing > 0) {
      const swingArc = 1 - player.swing / 0.42;
      const swingAngle = armAngle - 1.2 + swingArc * 2.4;
      const tipX = player.x + Math.cos(swingAngle) * 34;
      const tipY = player.y - 2 + Math.sin(swingAngle) * 30;
      context.strokeStyle = player.hasAxe ? '#c9ccd4' : '#8a6a42';
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(handX, handY);
      context.lineTo(tipX, tipY);
      context.stroke();
      if (player.hasAxe) {
        context.fillStyle = '#dfe3ea';
        context.beginPath();
        context.arc(tipX, tipY, 8, 0, Math.PI * 2);
        context.fill();
      }
    } else if (player.hasTorch) {
      context.strokeStyle = '#8a6a42';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(handX, handY);
      context.lineTo(handX + 6, handY - 14);
      context.stroke();
      circle(handX + 6, handY - 16, 5, PALETTE.fire);
    }
    if (player.hasAxe && player.swing <= 0 && !player.hasTorch) {
      context.strokeStyle = '#8a6a42';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(handX, handY);
      context.lineTo(handX + 8, handY - 12);
      context.stroke();
    }
  }

  function drawNight(state, time) {
    const daylight = state.daylightValue ?? 1;
    const darkness = 1 - daylight;
    if (darkness <= 0.02) return;
    context.fillStyle = `rgba(8, 12, 34, ${0.62 * darkness})`;
    context.fillRect(cameraX - VIEW.width / 2 - 40, cameraY - VIEW.height / 2 - 40, VIEW.width + 80, VIEW.height + 80);
    if (darkness > 0.5) {
      context.fillStyle = 'rgba(255,255,255,0.85)';
      for (let index = 0; index < 40; index += 1) {
        const sx = cameraX - VIEW.width / 2 + hash(index, 7) * VIEW.width;
        const sy = cameraY - VIEW.height / 2 + hash(index, 13) * VIEW.height * 0.6;
        const twinkle = 0.4 + Math.abs(Math.sin(time * 2 + index)) * 0.6;
        context.globalAlpha = twinkle * darkness;
        context.fillRect(sx, sy, 2, 2);
      }
      context.globalAlpha = 1;
    }
    context.globalCompositeOperation = 'lighter';
    for (const structure of state.structures) {
      if (structure.kind === 'campfire' || structure.kind === 'beacon') {
        const radius = structure.kind === 'beacon' ? 260 : 210;
        const glow = context.createRadialGradient(structure.x, structure.y - 8, 8, structure.x, structure.y - 8, radius);
        glow.addColorStop(0, 'rgba(255, 170, 60, 0.34)');
        glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(structure.x, structure.y - 8, radius, 0, Math.PI * 2);
        context.fill();
      }
    }
    if (state.player.hasTorch) {
      const glow = context.createRadialGradient(state.player.x, state.player.y, 8, state.player.x, state.player.y, 130);
      glow.addColorStop(0, 'rgba(255, 180, 70, 0.22)');
      glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(state.player.x, state.player.y, 130, 0, Math.PI * 2);
      context.fill();
    }
    context.globalCompositeOperation = 'source-over';
  }

  function drawBar(label, value, max, x, y, width, color) {
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(x - 4, y - 4, width + 8, 24);
    context.fillStyle = '#2a2f38';
    context.fillRect(x, y, width, 16);
    context.fillStyle = color ?? barColor(value);
    context.fillRect(x, y, width * (value / max), 16);
    text(label, x + 6, y + 13, 12, '#fff', 'left', 'middle');
    text(String(Math.ceil(value)), x + width - 6, y + 13, 12, '#fff', 'right', 'middle');
  }

  function drawHud(state, showCraft) {
    context.fillStyle = PALETTE.hudBg;
    context.strokeStyle = PALETTE.hudEdge;
    context.fillRect(14, 12, 330, 118);
    context.strokeRect(14, 12, 330, 118);
    drawBar('♥ HEALTH', state.health, 100, 26, 24, 220);
    drawBar('🍖 HUNGER', state.hunger, 100, 26, 50, 220);
    drawBar('🔥 WARMTH', state.warmth, 100, 26, 76, 220);
    drawBar('⚡ STAMINA', state.stamina, 100, 26, 102, 220);
    text(`SCORE ${state.score}`, 258, 36, 15, PALETTE.gold, 'left', 'middle');

    const dayFraction = state.time / DAY_LENGTH;
    const dialX = VIEW.width / 2;
    const dialY = 46;
    context.fillStyle = '#24344d';
    context.beginPath();
    context.arc(dialX, dialY, 34, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hudEdge;
    context.stroke();
    const angle = -Math.PI / 2 + dayFraction * Math.PI * 2;
    const isNightNow = state.time >= NIGHT_START;
    const orbX = dialX + Math.cos(angle) * 20;
    const orbY = dialY + Math.sin(angle) * 20;
    circle(orbX, orbY, 12, isNightNow ? '#dfe6f2' : '#ffd94a');
    if (isNightNow) {
      context.fillStyle = '#8a93a8';
      circle(orbX + 3, orbY - 2, 3, '#8a93a8');
    }
    text(`DAY ${state.day}`, dialX, dialY + 52, 16, PALETTE.text, 'center');
    text(isNightNow ? '🌙 NIGHT — wolves hunt' : state.time >= DAYLIGHT_END ? '🌇 DUSK — find fire' : '☀️ DAY', dialX, dialY + 74, 14, isNightNow ? PALETTE.danger : PALETTE.muted, 'center');

    const inv = state.inventory;
    const slots = [
      ['🪵 Wood', inv.wood, ''],
      ['🪨 Stone', inv.stone, ''],
      ['🌾 Fiber', inv.fiber, ''],
      ['🫐 Berry', inv.berry, '1 eat'],
      ['🍄 Mushroom', inv.mushroom, '2 eat'],
      ['🍖 Meat', inv.meat, '3 eat'],
    ];
    const slotWidth = 108;
    const barWidth = slots.length * slotWidth + 12;
    const barX = (VIEW.width - barWidth) / 2;
    const barY = VIEW.height - 62;
    context.fillStyle = PALETTE.hudBg;
    context.fillRect(barX, barY, barWidth, 50);
    context.strokeStyle = PALETTE.hudEdge;
    context.strokeRect(barX, barY, barWidth, 50);
    slots.forEach(([label, count, key], index) => {
      const x = barX + 6 + index * slotWidth;
      text(label, x + 6, barY + 20, 14, PALETTE.text, 'left');
      text(`× ${count}`, x + 6, barY + 42, 15, count > 0 ? PALETTE.gold : PALETTE.muted, 'left');
      if (key) text(key, x + slotWidth - 12, barY + 42, 11, PALETTE.muted, 'right');
    });

    if (state.log.length > 0) {
      let y = VIEW.height - 84;
      for (const message of state.log) {
        text(message, 18, y, 14, '#e8e4d4', 'left');
        y -= 20;
      }
    }
    text('WASD move · Click gather/fight · Shift sprint · 1-3 eat · 4-9 craft · B craft · Z sleep · M mute', 18, VIEW.height - 8, 12, PALETTE.muted, 'left');

    if (showCraft) drawCraftPanel(state);
  }

  function drawCraftPanel(state) {
    const keys = Object.keys(RECIPES);
    const panelHeight = 60 + keys.length * 34;
    const x = VIEW.width - 330;
    const y = 140;
    context.fillStyle = 'rgba(12, 18, 28, 0.92)';
    context.fillRect(x, y, 316, panelHeight);
    context.strokeStyle = PALETTE.gold;
    context.strokeRect(x, y, 316, panelHeight);
    text('🔨 CRAFT & BUILD  (press 4–9)', x + 16, y + 30, 16, PALETTE.gold, 'left');
    keys.forEach((key, index) => {
      const recipe = RECIPES[key];
      const inv = state.inventory;
      const afford = inv.wood >= (recipe.wood ?? 0) && inv.stone >= (recipe.stone ?? 0) && inv.fiber >= (recipe.fiber ?? 0);
      const rowY = y + 58 + index * 34;
      const cost = [];
      if (recipe.wood) cost.push(`${recipe.wood}🪵`);
      if (recipe.stone) cost.push(`${recipe.stone}🪨`);
      if (recipe.fiber) cost.push(`${recipe.fiber}🌾`);
      text(`${4 + index}  ${recipe.name}`, x + 16, rowY, 14, afford ? PALETTE.text : '#7a7466', 'left');
      text(cost.join(' '), x + 300, rowY, 13, afford ? PALETTE.gold : '#7a7466', 'right');
    });
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 120 + lines.length * PANEL.line + 64;
    const x = (VIEW.width - PANEL.width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(10, 14, 22, 0.88)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent ?? PALETTE.gold;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    text(title, VIEW.width / 2, y + 64, 44, accent ?? PALETTE.gold, 'center');
    lines.forEach((line, index) => {
      text(line, VIEW.width / 2, y + 116 + index * PANEL.line, 19, PALETTE.muted, 'center');
    });
    text(prompt, VIEW.width / 2, y + height - 30, 20, PALETTE.text, 'center');
  }

  /** Paint one frame. `ui` carries screen, best, showCraft and the clock. */
  function draw(state, ui) {
    const time = ui.clock;
    cameraX = Math.min(Math.max(state.player.x, VIEW.width / 2 - 40), WORLD.width - VIEW.width / 2 + 40);
    cameraY = Math.min(Math.max(state.player.y, VIEW.height / 2 - 40), WORLD.height - VIEW.height / 2 + 40);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.save();
    context.translate(VIEW.width / 2 - cameraX, VIEW.height / 2 - cameraY);
    drawGround(state);
    const drawables = [];
    for (const node of state.nodes) {
      if (node.kind === 'pond') drawPond(node);
      else drawables.push({ y: node.y, draw: () => drawNode(node, time) });
    }
    for (const structure of state.structures) drawables.push({ y: structure.y, draw: () => drawStructure(structure, time) });
    for (const rabbit of state.rabbits) drawables.push({ y: rabbit.y, draw: () => drawRabbit(rabbit, time) });
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(wolf, time) });
    drawables.push({ y: state.player.y, draw: () => drawPlayer(state.player, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();
    const withLight = { ...state, daylightValue: 1 - (state.time >= NIGHT_START ? 1 : state.time >= DAYLIGHT_END ? (state.time - DAYLIGHT_END) / (NIGHT_START - DAYLIGHT_END) : 0) };
    drawNight(withLight, time);
    context.restore();

    if (ui.screen === SCREEN_TITLE) {
      drawPanel('EMBERVALE', [
        'Stranded in a wild vale. Gather by day,',
        'keep the fire lit by night — the wolves hunt',
        'after dark. Build a Signal Beacon to go home.',
        '',
        `Best run: ${ui.best} points · Survive ${5} days, or win sooner with a beacon.`,
        'Chop trees · Mine stone · Pick berries · Craft an axe',
      ], 'Press Space or click to begin', PALETTE.fire);
      return;
    }
    drawHud(state, ui.showCraft);
    if (ui.screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The vale waits for you.', 'Your fire keeps burning.'], 'Press P to keep surviving');
    } else if (ui.screen === SCREEN_OVER) {
      drawPanel('You did not survive', [
        `You lasted ${state.day} day${state.day === 1 ? '' : 's'} in Embervale.`,
        `Score ${state.score} · Gathered ${state.gathered} · Built ${state.built} · Wolves slain ${state.wolvesSlain}`,
        `Best ${ui.best}`,
      ], 'Press Space or click to try again', PALETTE.danger);
    } else if (ui.screen === SCREEN_WIN) {
      drawPanel('RESCUED!', [
        'Your beacon blazed through the night and a',
        'rescue skiff found the vale at dawn.',
        `Score ${state.score} · Days ${state.day} · Gathered ${state.gathered} · Built ${state.built}`,
        `Best ${ui.best}`,
      ], 'Press Space or click to play again', PALETTE.gold);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  /** Convert a mouse position in CSS pixels to a point in the vale. */
  function worldPoint(sx, sy) {
    const ratio = canvas.width / Math.max(1, canvas.clientWidth);
    const deviceX = sx * ratio;
    const deviceY = sy * ratio;
    return {
      x: (deviceX - view.x) / view.scale - VIEW.width / 2 + cameraX,
      y: (deviceY - view.y) / view.scale - VIEW.height / 2 + cameraY,
    };
  }

  return { draw, worldPoint };
}
