// Letter tiles: their court values, how often each is drawn from the bag,
// and how the shared rack is kept full. Draws use a seeded generator so a
// game can be replayed exactly (the screenshot scenes rely on that).

/** Points each letter scores when played. */
const VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

export function letterValue(letter) {
  return VALUES[letter] ?? 0;
}

export function wordValue(word) {
  let total = 0;
  for (const ch of word) total += letterValue(ch);
  return total;
}

/** Rough English letter frequencies (per thousand), for drawing tiles. */
const WEIGHTS = {
  a: 82, b: 15, c: 28, d: 43, e: 127, f: 22, g: 20, h: 61, i: 70, j: 2, k: 8,
  l: 40, m: 24, n: 67, o: 75, p: 19, q: 1, r: 60, s: 63, t: 91, u: 28, v: 10,
  w: 24, x: 2, y: 20, z: 1,
};

const LETTERS = Object.keys(WEIGHTS);
const TOTAL_WEIGHT = LETTERS.reduce((sum, ch) => sum + WEIGHTS[ch], 0);
const VOWEL_LETTERS = ['a', 'e', 'i', 'o', 'u'];

/** A small deterministic generator (mulberry32): same seed, same tiles. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw one letter from the bag by frequency. */
export function drawLetter(random) {
  let roll = random() * TOTAL_WEIGHT;
  for (const ch of LETTERS) {
    roll -= WEIGHTS[ch];
    if (roll < 0) return ch;
  }
  return 'e';
}

export const RACK_SIZE = 14;
const MIN_VOWELS = 5;

/**
 * Top the rack back up to RACK_SIZE tiles, guaranteeing at least MIN_VOWELS
 * vowels so the next counsel always has something to plead with.
 */
export function refillRack(rack, random) {
  while (rack.length < RACK_SIZE) rack.push(drawLetter(random));
  let vowels = rack.filter((ch) => VOWEL_LETTERS.includes(ch)).length;
  for (let i = 0; i < rack.length && vowels < MIN_VOWELS; i += 1) {
    if (!VOWEL_LETTERS.includes(rack[i])) {
      rack[i] = VOWEL_LETTERS[Math.floor(random() * VOWEL_LETTERS.length)];
      vowels += 1;
    }
  }
  return rack;
}

/** Can `word` be spelled from the tiles in `rack` (each tile used once)? */
export function canForm(word, rack) {
  const pool = new Map();
  for (const ch of rack) pool.set(ch, (pool.get(ch) ?? 0) + 1);
  for (const ch of word) {
    const left = pool.get(ch) ?? 0;
    if (left === 0) return false;
    pool.set(ch, left - 1);
  }
  return true;
}

/** Remove the tiles of `word` from `rack` (in place). Assumes canForm held. */
export function consumeTiles(word, rack) {
  for (const ch of word) {
    const index = rack.indexOf(ch);
    if (index !== -1) rack.splice(index, 1);
  }
  return rack;
}
