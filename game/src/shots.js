// The screenshot scenes behind ?shot=day|night|build|title. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (walk to the nearest tree or rock, chop it,
// then walk to a berry bush; at night, stand by a lit campfire while wolves
// close in), so every frame is what real play looks like and the same seed
// always gives the same frame.

import { DAY_LENGTH, NIGHT_START, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const DAY_SECONDS = 42;
const NIGHT_SECONDS = 200;
const BUILD_SECONDS = 95;
const TITLE_SECONDS = 4;

function nearest(state, kinds) {
  const player = state.player;
  let best = null;
  let bestDistance = Infinity;
  for (const node of state.nodes) {
    if (!node.alive || !kinds.includes(node.kind)) continue;
    const distance = Math.hypot(node.x - player.x, node.y - player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = node;
    }
  }
  return best;
}

function steerToward(state, targetX, targetY) {
  const player = state.player;
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const length = Math.hypot(dx, dy) || 1;
  return { moveX: dx / length, moveY: dy / length, sprint: false, swing: false, eat: null, craft: null, sleep: false };
}

function autopilot(state, mode) {
  const player = state.player;
  if (mode === 'night') {
    const fire = state.structures.find((s) => s.kind === 'campfire');
    if (fire) {
      const distance = Math.hypot(fire.x - player.x, fire.y - player.y);
      if (distance > 70) return steerToward(state, fire.x, fire.y);
    }
    return { moveX: 0, moveY: 0, sprint: false, swing: state.wolves.length > 0, eat: null, craft: null, sleep: false };
  }
  if (mode === 'build') {
    if (!player.hasAxe && state.inventory.wood >= 2 && state.inventory.stone >= 2) {
      return { moveX: 0, moveY: 0, sprint: false, swing: false, eat: null, craft: 'axe', sleep: false };
    }
    if (state.structures.length === 0 && state.inventory.wood >= 5 && state.inventory.stone >= 3) {
      return { moveX: 0, moveY: 0, sprint: false, swing: false, eat: null, craft: 'campfire', sleep: false };
    }
  }
  const target = nearest(state, ['tree', 'rock', 'bush']);
  if (!target) return { moveX: 0, moveY: 0, sprint: false, swing: false, eat: null, craft: null, sleep: false };
  const distance = Math.hypot(target.x - player.x, target.y - player.y);
  if (distance < 62) {
    return { moveX: 0, moveY: 0, sprint: false, swing: true, eat: null, craft: null, sleep: false };
  }
  return steerToward(state, target.x, target.y);
}

function runSteps(world, mode, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    world.step(STEP, autopilot(world.state, mode));
    if (world.state.over || world.state.won) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: day, night, build, title (anything else
 * is the title scene).
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'day') {
    runSteps(world, 'day', DAY_SECONDS);
    return { screen: SCREEN_PLAY, best: state.score, showCraft: false };
  }
  if (name === 'night') {
    state.inventory.wood = 12;
    state.inventory.stone = 8;
    state.inventory.fiber = 6;
    world.craft('campfire');
    world.craft('torch');
    world.craft('axe');
    state.time = NIGHT_START + 18;
    runSteps(world, 'night', 26);
    return { screen: SCREEN_PLAY, best: state.score, showCraft: false };
  }
  if (name === 'build') {
    runSteps(world, 'build', BUILD_SECONDS);
    return { screen: SCREEN_PLAY, best: state.score, showCraft: true };
  }
  runSteps(world, 'title', TITLE_SECONDS);
  return { screen: SCREEN_TITLE, best: 0, showCraft: false };
}
