// A tiny seeded random generator (mulberry32) plus the helpers the world uses,
// so one seed always grows the same vale and the same screenshot scenes.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one of `items`, weighted by the matching `weights`. */
export function pickWeighted(random, items, weights) {
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = random() * total;
  for (let index = 0; index < items.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return items[index];
  }
  return items[items.length - 1];
}

/** A point inside the vale with a margin from its edges. */
export function scatter(random, width, height, margin) {
  return {
    x: margin + random() * (width - margin * 2),
    y: margin + random() * (height - margin * 2),
  };
}
