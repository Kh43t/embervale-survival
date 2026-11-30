// Embervale's rules and state, with no drawing and no browser in it: the
// procedurally grown vale, the survivor's body (health, hunger, warmth,
// stamina), gathering, crafting, building, wolves, rabbits and the day and
// night cycle. step() advances one fixed step and returns what happened as
// bit flags, so the caller can play sounds and announce without the world
// knowing about screens. Nothing here allocates after createWorld returns.

import {
  DAY_LENGTH, DAYLIGHT_END, FOOD, NIGHT_START, NODES, PLAYER, RECIPES,
  STATS, WIN_DAY, WOLVES, WORLD, YIELD,
} from './config.js';
import { pickWeighted, scatter } from './random.js';

export const EVENT_HURT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CRAFT = 4;
export const EVENT_BUILD = 8;
export const EVENT_WOLF = 16;
export const EVENT_DAY = 32;
export const EVENT_OVER = 64;
export const EVENT_WIN = 128;
export const EVENT_EAT = 256;
export const EVENT_SNARE = 512;
export const EVENT_HOWL = 1024;

const NODE_RADIUS = { tree: 26, rock: 24, bush: 20, mushroom: 12, flower: 8, pond: 70 };
const NODE_HP = { tree: 3, rock: 4, bush: 2, mushroom: 1, flower: 1, pond: 0 };

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createWorld(random) {
  const nodes = [];
  const structures = [];
  const wolves = [];
  const rabbits = [];
  const log = [];
  const player = {
    x: WORLD.width / 2, y: WORLD.height / 2,
    faceX: 0, faceY: -1, swing: 0, swingWait: 0, moving: false, sprinting: false,
    hasAxe: false, hasTorch: false,
  };
  const state = {
    player, nodes, structures, wolves, rabbits, log,
    time: 30, day: 1, health: 100, hunger: 100, warmth: 100, stamina: 100,
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, meat: 0 },
    score: 0, gathered: 0, built: 0, kills: 0, wolvesSlain: 0,
    won: false, over: false, slept: false, nightSpawned: false,
    regrowTimer: NODES.regrowSeconds, snareTimer: 6, rabbitTimer: 4,
  };

  function addLog(message) {
    log.unshift(message);
    if (log.length > 5) log.length = 5;
  }

  function makeNode(kind, x, y) {
    return { kind, x, y, hp: NODE_HP[kind], maxHp: NODE_HP[kind], alive: true, regrow: 0, sway: random() * Math.PI * 2 };
  }

  function scatterNodes() {
    const kinds = ['tree', 'rock', 'bush', 'mushroom', 'flower'];
    const counts = [NODES.trees, NODES.rocks, NODES.bushes, NODES.mushrooms, NODES.flowers];
    for (let k = 0; k < kinds.length; k += 1) {
      for (let index = 0; index < counts[k]; index += 1) {
        const spot = scatter(random, WORLD.width, WORLD.height, 90);
        nodes.push(makeNode(kinds[k], spot.x, spot.y));
      }
    }
    for (let index = 0; index < NODES.pond; index += 1) {
      const spot = scatter(random, WORLD.width, WORLD.height, 260);
      nodes.push(makeNode('pond', spot.x, spot.y));
    }
    for (let index = 0; index < 4; index += 1) {
      const spot = scatter(random, WORLD.width, WORLD.height, 200);
      rabbits.push({ x: spot.x, y: spot.y, dx: 0, dy: 0, pause: random() * 2, caught: false });
    }
  }

  function reset() {
    nodes.length = 0;
    structures.length = 0;
    wolves.length = 0;
    rabbits.length = 0;
    log.length = 0;
    player.x = WORLD.width / 2;
    player.y = WORLD.height / 2;
    player.faceX = 0;
    player.faceY = -1;
    player.swing = 0;
    player.swingWait = 0;
    player.hasAxe = false;
    player.hasTorch = false;
    state.time = 30;
    state.day = 1;
    state.health = 100;
    state.hunger = 100;
    state.warmth = 100;
    state.stamina = 100;
    state.inventory = { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, meat: 0 };
    state.score = 0;
    state.gathered = 0;
    state.built = 0;
    state.kills = 0;
    state.wolvesSlain = 0;
    state.won = false;
    state.over = false;
    state.slept = false;
    state.nightSpawned = false;
    state.regrowTimer = NODES.regrowSeconds;
    state.snareTimer = 6;
    state.rabbitTimer = 4;
    scatterNodes();
    addLog('Day 1 — gather wood and stone before dark.');
  }

  function isNight() {
    return state.time >= NIGHT_START;
  }

  function isDusk() {
    return state.time >= DAYLIGHT_END && state.time < NIGHT_START;
  }

  function daylight() {
    if (state.time < DAYLIGHT_END) return 1;
    if (state.time < NIGHT_START) return 1 - (state.time - DAYLIGHT_END) / (NIGHT_START - DAYLIGHT_END);
    return 0;
  }

  function nearFire(x, y, radius) {
    for (const structure of structures) {
      if (structure.kind === 'campfire' && distance(x, y, structure.x, structure.y) < radius) return structure;
    }
    return null;
  }

  function nearestNode(x, y, maxRange) {
    let best = null;
    let bestDistance = maxRange;
    for (const node of nodes) {
      if (!node.alive || node.kind === 'pond' || node.kind === 'flower') continue;
      const d = distance(x, y, node.x, node.y) - NODE_RADIUS[node.kind];
      if (d < bestDistance) {
        bestDistance = d;
        best = node;
      }
    }
    return best;
  }

  function nearestWolf(x, y, maxRange) {
    let best = null;
    let bestDistance = maxRange;
    for (const wolf of wolves) {
      const d = distance(x, y, wolf.x, wolf.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = wolf;
      }
    }
    return best;
  }

  function yieldOf(node) {
    const inv = state.inventory;
    if (node.kind === 'tree') { inv.wood += YIELD.treeWood; inv.fiber += YIELD.treeFiber; return `+${YIELD.treeWood} wood, +${YIELD.treeFiber} fiber`; }
    if (node.kind === 'rock') { inv.stone += YIELD.rockStone; return `+${YIELD.rockStone} stone`; }
    if (node.kind === 'bush') { inv.berry += YIELD.bushBerry; inv.fiber += 1; return `+${YIELD.bushBerry} berries, +1 fiber`; }
    if (node.kind === 'mushroom') { inv.mushroom += YIELD.mushroomFood; return `+${YIELD.mushroomFood} mushrooms`; }
    return '';
  }

  function swing() {
    if (player.swingWait > 0) return 0;
    const chopPower = player.hasAxe ? 2 : 1;
    player.swing = PLAYER.swingTime;
    player.swingWait = PLAYER.swingCooldown;
    const reach = PLAYER.gatherRange;
    const wolf = nearestWolf(player.x, player.y, PLAYER.attackRange + 20);
    if (wolf) {
      wolf.hp -= PLAYER.attackDamage;
      if (wolf.hp <= 0) {
        wolf.dead = true;
        state.kills += 1;
        state.wolvesSlain += 1;
        state.score += 15;
        addLog('Wolf driven off — the vale is safer.');
        return EVENT_PICKUP;
      }
      addLog('You strike the wolf!');
      return EVENT_HURT;
    }
    const node = nearestNode(player.x, player.y, reach);
    if (!node) return 0;
    node.hp -= chopPower;
    if (node.hp > 0) return EVENT_PICKUP;
    node.alive = false;
    node.regrow = NODES.regrowSeconds * 2;
    const text = yieldOf(node);
    state.gathered += 1;
    state.score += 2;
    addLog(text);
    return EVENT_PICKUP;
  }

  function canAfford(recipe) {
    const inv = state.inventory;
    return inv.wood >= (recipe.wood ?? 0) && inv.stone >= (recipe.stone ?? 0) && inv.fiber >= (recipe.fiber ?? 0);
  }

  function pay(recipe) {
    const inv = state.inventory;
    inv.wood -= recipe.wood ?? 0;
    inv.stone -= recipe.stone ?? 0;
    inv.fiber -= recipe.fiber ?? 0;
  }

  function craft(key) {
    const recipe = RECIPES[key];
    if (!recipe || !canAfford(recipe)) return 0;
    pay(recipe);
    if (key === 'axe') player.hasAxe = true;
    if (key === 'torch') player.hasTorch = true;
    if (key === 'campfire' || key === 'shelter' || key === 'snare' || key === 'beacon') {
      return build(key);
    }
    state.score += 5;
    addLog(`${recipe.name} crafted.`);
    return EVENT_CRAFT;
  }

  function build(kind) {
    const recipe = RECIPES[kind];
    const angle = random() * Math.PI * 2;
    const spot = {
      x: clamp(player.x + Math.cos(angle) * 64, 60, WORLD.width - 60),
      y: clamp(player.y + Math.sin(angle) * 64, 60, WORLD.height - 60),
    };
    structures.push({ kind, x: spot.x, y: spot.y, lit: kind === 'campfire' || kind === 'beacon', built: state.day });
    state.built += 1;
    state.score += kind === 'beacon' ? 100 : 25;
    addLog(`${recipe.name} built!`);
    if (kind === 'beacon') {
      state.won = true;
      return EVENT_BUILD | EVENT_WIN;
    }
    return EVENT_BUILD;
  }

  function eat(kind) {
    const food = FOOD[kind];
    if (!food || state.inventory[kind] <= 0) return 0;
    state.inventory[kind] -= 1;
    state.hunger = clamp(state.hunger + food.hunger, 0, STATS.hungerMax);
    state.health = clamp(state.health + food.health, 0, STATS.healthMax);
    addLog(kind === 'meat' ? 'Roast rabbit — delicious.' : `Ate a ${kind}.`);
    return EVENT_EAT;
  }

  function sleep() {
    const shelter = structures.find((s) => s.kind === 'shelter' && distance(player.x, player.y, s.x, s.y) < 120);
    if (!shelter) {
      addLog('No shelter nearby — build a lean-to first.');
      return 0;
    }
    state.time = 0;
    state.day += 1;
    state.health = clamp(state.health + 30, 0, STATS.healthMax);
    state.hunger = clamp(state.hunger - 15, 0, STATS.hungerMax);
    state.slept = true;
    state.nightSpawned = false;
    for (const wolf of wolves) wolf.fleeing = true;
    addLog(`Dawn of day ${state.day} — you slept well.`);
    return EVENT_DAY;
  }

  function spawnWolves() {
    const count = Math.min(WOLVES.perNight + state.day - 1, 6);
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const far = 520 + random() * 260;
      wolves.push({
        x: clamp(player.x + Math.cos(angle) * far, 60, WORLD.width - 60),
        y: clamp(player.y + Math.sin(angle) * far, 60, WORLD.height - 60),
        hp: WOLVES.health, biteWait: 0, fleeing: false, dead: false, howled: false,
      });
    }
    state.nightSpawned = true;
    addLog('Howls in the dark — wolves are hunting!');
  }

  function stepWolves(dt) {
    let events = 0;
    for (const wolf of wolves) {
      if (wolf.dead) continue;
      if (!wolf.howled) {
        wolf.howled = true;
        events |= EVENT_HOWL;
      }
      const d = distance(wolf.x, wolf.y, player.x, player.y);
      const fire = nearFire(wolf.x, wolf.y, WOLVES.fearRadius);
      const torchScare = player.hasTorch && d < 110;
      if (wolf.hp < 20 || wolf.fleeing || fire || torchScare) {
        const awayX = wolf.x - player.x;
        const awayY = wolf.y - player.y;
        const length = Math.hypot(awayX, awayY) || 1;
        wolf.x += (awayX / length) * WOLVES.speed * 0.9 * dt;
        wolf.y += (awayY / length) * WOLVES.speed * 0.9 * dt;
        if (d > 700) wolf.dead = true;
        continue;
      }
      if (d > 26) {
        wolf.x += ((player.x - wolf.x) / d) * WOLVES.speed * dt;
        wolf.y += ((player.y - wolf.y) / d) * WOLVES.speed * dt;
      }
      wolf.biteWait -= dt;
      if (d < 44 && wolf.biteWait <= 0) {
        wolf.biteWait = WOLVES.biteCooldown;
        state.health = clamp(state.health - WOLVES.bite, 0, STATS.healthMax);
        addLog('A wolf bites you!');
        events |= EVENT_HURT;
      }
    }
    for (let index = wolves.length - 1; index >= 0; index -= 1) {
      if (wolves[index].dead) wolves.splice(index, 1);
    }
    return events;
  }

  function stepRabbits(dt) {
    for (const rabbit of rabbits) {
      if (rabbit.caught) continue;
      rabbit.pause -= dt;
      if (rabbit.pause <= 0) {
        const angle = random() * Math.PI * 2;
        rabbit.dx = Math.cos(angle);
        rabbit.dy = Math.sin(angle);
        rabbit.pause = 1 + random() * 2.5;
      }
      const d = distance(rabbit.x, rabbit.y, player.x, player.y);
      let moveX = rabbit.dx;
      let moveY = rabbit.dy;
      if (d < 120) {
        moveX = (rabbit.x - player.x) / d;
        moveY = (rabbit.y - player.y) / d;
      }
      rabbit.x = clamp(rabbit.x + moveX * 70 * dt, 40, WORLD.width - 40);
      rabbit.y = clamp(rabbit.y + moveY * 70 * dt, 40, WORLD.height - 40);
    }
    state.snareTimer -= dt;
    if (state.snareTimer > 0) return 0;
    state.snareTimer = 6;
    for (const structure of structures) {
      if (structure.kind !== 'snare' || structure.sprung) continue;
      for (const rabbit of rabbits) {
        if (!rabbit.caught && distance(rabbit.x, rabbit.y, structure.x, structure.y) < 60) {
          rabbit.caught = true;
          structure.sprung = true;
          state.inventory.meat += YIELD.rabbitMeat;
          addLog(`Snare caught a rabbit! +${YIELD.rabbitMeat} meat.`);
          return EVENT_SNARE;
        }
      }
    }
    return 0;
  }

  /**
   * One fixed step. `input` is { moveX, moveY, sprint, swing, eat, craft,
   * sleep } built by the loop from keys and mouse. Returns event flags.
   */
  function step(dt, input) {
    let events = 0;
    if (state.over || state.won) return 0;

    state.time += dt;
    if (state.time >= DAY_LENGTH) {
      state.time -= DAY_LENGTH;
      state.day += 1;
      state.nightSpawned = false;
      events |= EVENT_DAY;
      addLog(`Day ${state.day} dawns over Embervale.`);
    }
    if (isNight() && !state.nightSpawned) spawnWolves();
    if (state.time < NIGHT_START && state.nightSpawned && state.time > 2) state.nightSpawned = false;

    const moving = input.moveX !== 0 || input.moveY !== 0;
    const wantSprint = input.sprint && state.stamina > 1 && moving;
    const speed = wantSprint ? PLAYER.sprint : PLAYER.walk;
    if (wantSprint) state.stamina = clamp(state.stamina - PLAYER.sprintDrain * dt, 0, STATS.staminaMax);
    else state.stamina = clamp(state.stamina + PLAYER.sprintRegen * dt, 0, STATS.staminaMax);
    player.sprinting = wantSprint;
    player.moving = moving;
    if (moving) {
      const length = Math.hypot(input.moveX, input.moveY) || 1;
      player.faceX = input.moveX / length;
      player.faceY = input.moveY / length;
      let nextX = player.x + (input.moveX / length) * speed * dt;
      let nextY = player.y + (input.moveY / length) * speed * dt;
      for (const node of nodes) {
        if (!node.alive || node.kind === 'flower' || node.kind === 'pond') continue;
        const radius = NODE_RADIUS[node.kind] + PLAYER.radius - 6;
        const d = distance(nextX, nextY, node.x, node.y);
        if (d < radius && d > 0) {
          nextX = node.x + ((nextX - node.x) / d) * radius;
          nextY = node.y + ((nextY - node.y) / d) * radius;
        }
      }
      player.x = clamp(nextX, 30, WORLD.width - 30);
      player.y = clamp(nextY, 30, WORLD.height - 30);
    }

    if (player.swingWait > 0) player.swingWait -= dt;
    if (player.swing > 0) player.swing -= dt;
    if (input.swing) events |= swing();
    if (input.eat) events |= eat(input.eat);
    if (input.craft) events |= craft(input.craft);
    if (input.sleep) events |= sleep();

    const fire = nearFire(player.x, player.y, 190);
    state.hunger = clamp(state.hunger - STATS.hungerDrain * dt, 0, STATS.hungerMax);
    if (isNight()) {
      state.warmth = fire
        ? clamp(state.warmth + 12 * dt, 0, STATS.warmthMax)
        : clamp(state.warmth - STATS.warmthNightDrain * dt, 0, STATS.warmthMax);
    } else {
      state.warmth = clamp(state.warmth + STATS.warmthDayRegen * dt, 0, STATS.warmthMax);
    }
    if (state.hunger <= 0) {
      state.health = clamp(state.health - STATS.starveDamage * dt, 0, STATS.healthMax);
      events |= EVENT_HURT;
    }
    if (state.warmth <= 0) {
      state.health = clamp(state.health - STATS.freezeDamage * dt, 0, STATS.healthMax);
      events |= EVENT_HURT;
    }
    if (state.hunger > STATS.healHungerMin && state.warmth > 20 && state.health > 0) {
      state.health = clamp(state.health + STATS.healPerSecond * dt, 0, STATS.healthMax);
    }

    events |= stepWolves(dt);
    events |= stepRabbits(dt);

    state.regrowTimer -= dt;
    if (state.regrowTimer <= 0) {
      state.regrowTimer = NODES.regrowSeconds;
      for (const node of nodes) {
        if (!node.alive && node.kind !== 'pond') {
          node.regrow -= NODES.regrowSeconds;
          if (node.regrow <= 0) {
            node.alive = true;
            node.hp = node.maxHp;
          }
        }
      }
    }
    state.rabbitTimer -= dt;
    if (state.rabbitTimer <= 0 && rabbits.filter((r) => !r.caught).length < 5) {
      state.rabbitTimer = 14;
      const spot = scatter(random, WORLD.width, WORLD.height, 200);
      rabbits.push({ x: spot.x, y: spot.y, dx: 0, dy: 0, pause: 1, caught: false });
    }

    state.score = state.day * 100 + state.gathered * 2 + state.built * 25 + state.kills * 15;
    if (state.health <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    if (state.day > WIN_DAY && !state.won) {
      addLog('You have outlasted the vale — build the beacon to go home!');
    }
    return events;
  }

  reset();
  return {
    state, reset, step, isNight, isDusk, daylight, craft, eat, sleep, build,
    canAfford, nearFire,
  };
}
