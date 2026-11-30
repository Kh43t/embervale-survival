// Embervale — every tuning number, colour and recipe in one place.
// The world is one big meadow vale, 2400 x 1800, and the camera follows the
// survivor. The renderer scales a 1280 x 720 view of it to the window.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1800 };

/** Fixed simulation step, seconds: 60 updates a second whatever the display. */
export const STEP = 1 / 60;

/** One full day: 150 s of daylight, 30 s of dusk, 60 s of night. */
export const DAY_LENGTH = 240;
export const DAYLIGHT_END = 150;
export const NIGHT_START = 180;

export const PLAYER = {
  radius: 16,
  walk: 175,
  sprint: 265,
  sprintDrain: 22,
  sprintRegen: 14,
  gatherRange: 78,
  swingTime: 0.42,
  swingCooldown: 0.55,
  attackRange: 64,
  attackDamage: 34,
};

export const STATS = {
  healthMax: 100,
  hungerMax: 100,
  warmthMax: 100,
  staminaMax: 100,
  hungerDrain: 100 / 300,
  warmthNightDrain: 100 / 150,
  warmthDayRegen: 100 / 240,
  starveDamage: 3,
  freezeDamage: 4,
  healPerSecond: 1.6,
  healHungerMin: 55,
};

/** How many of each thing the vale starts with, and how often more grows. */
export const NODES = {
  trees: 46,
  rocks: 26,
  bushes: 24,
  mushrooms: 16,
  flowers: 30,
  pond: 3,
  regrowSeconds: 45,
};

export const YIELD = {
  treeWood: 3,
  treeFiber: 1,
  rockStone: 3,
  bushBerry: 3,
  mushroomFood: 2,
  rabbitMeat: 2,
};

export const FOOD = {
  berry: { hunger: 14, health: 2 },
  mushroom: { hunger: 10, health: -4 },
  meat: { hunger: 34, health: 8 },
};

export const RECIPES = {
  axe: { name: 'Stone Axe', wood: 2, stone: 2, desc: 'Chop twice as fast, fight wolves' },
  torch: { name: 'Torch', wood: 1, fiber: 2, desc: 'Light + warmth, scares wolves' },
  campfire: { name: 'Campfire', wood: 5, stone: 3, desc: 'Warmth, light, cooks meat' },
  shelter: { name: 'Lean-to Shelter', wood: 8, fiber: 4, desc: 'Sleep to dawn, heal fast' },
  snare: { name: 'Rabbit Snare', wood: 1, fiber: 3, desc: 'Catches rabbits near bushes' },
  beacon: { name: 'Signal Beacon', wood: 20, stone: 10, fiber: 6, desc: 'Build it to be rescued — you win!' },
};

/** Wolves: how many hunt each night, how fast, how hard they bite. */
export const WOLVES = {
  perNight: 3,
  speed: 148,
  radius: 15,
  bite: 12,
  biteCooldown: 1.1,
  health: 60,
  fearRadius: 170,
};

export const WIN_DAY = 5;

export const PALETTE = {
  backdrop: '#0d1420',
  grassA: '#4d7a3a',
  grassB: '#557f3e',
  grassC: '#436b32',
  meadow: '#6d9a4a',
  dirt: '#7a5c38',
  pond: '#3f7fa8',
  pondDeep: '#2c5f84',
  treeTrunk: '#6b4a2b',
  treeLeaf: '#2f6b2a',
  treeLeaf2: '#3c7f33',
  treeLeaf3: '#57a047',
  rock: '#8d8f96',
  rockDark: '#6e7076',
  bush: '#2e5d2b',
  berry: '#c93a5e',
  mushroom: '#e8e0d0',
  mushroomCap: '#c95a3a',
  flower: '#e8b93a',
  playerCloak: '#b8452e',
  playerSkin: '#e8c39a',
  playerHair: '#4a3220',
  wolf: '#5a5f6b',
  wolfDark: '#3c4048',
  wolfEye: '#ff4b3a',
  fire: '#ff9a2e',
  fireCore: '#ffd94a',
  hudBg: 'rgba(12, 18, 28, 0.78)',
  hudEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f2ede2',
  muted: '#b9c0a8',
  gold: '#f2c94c',
  danger: '#ff5a4a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Best run, kept in this browser only. */
export const BEST_KEY = 'embervale.best';
