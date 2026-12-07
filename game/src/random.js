// Deterministic randomness: one small generator, one seed, so a screenshot
// staged with ?shot= always shows the same sky, the same belt, the same
// frame. The game never reads Math.random for world content.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from `rand`. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** An integer in [min, max] from `rand`. */
export function int(rand, min, max) {
  return Math.floor(range(rand, min, max + 1));
}

/** Pick one element of `items` from `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

// Clamp a value into [min, max]; used for speeds, timers and bar widths.
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

// Distance between two points with x/y fields.
export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
