// The Laws of the Court. A Law is in force for two full rounds; every word
// played while it stands must obey it. Laws come in three tiers of severity,
// and the court grows stricter as the case goes on. Each Law can test a word
// and explain, in plain words, why a word broke it.
import { letterValue } from './tiles.js';

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function vowelCount(word) {
  let count = 0;
  for (const ch of word) if (VOWELS.has(ch)) count += 1;
  return count;
}

function hasDoubleLetter(word) {
  for (let i = 0; i + 1 < word.length; i += 1) {
    if (word[i] === word[i + 1]) return true;
  }
  return false;
}

function hasRepeatedLetter(word) {
  return new Set(word).size !== word.length;
}

export const LAWS = [
  {
    id: 'start-vowel', tier: 1, title: 'Vowel Opening',
    text: 'Words must start with a vowel (A, E, I, O, U).',
    test: (w) => VOWELS.has(w[0]),
    fail: (w) => `"${w.toUpperCase()}" starts with ${w[0].toUpperCase()} — the law demands a vowel first.`,
  },
  {
    id: 'double-letter', tier: 1, title: 'Double Trouble',
    text: 'Words must contain a double letter (like BOOK or LETTER).',
    test: hasDoubleLetter,
    fail: (w) => `"${w.toUpperCase()}" has no double letter.`,
  },
  {
    id: 'end-consonant', tier: 1, title: 'Hard Landing',
    text: 'Words must end with a consonant.',
    test: (w) => !VOWELS.has(w[w.length - 1]),
    fail: (w) => `"${w.toUpperCase()}" ends in a vowel — land on a consonant.`,
  },
  {
    id: 'contains-s', tier: 1, title: 'The Letter S',
    text: 'Words must contain the letter S.',
    test: (w) => w.includes('s'),
    fail: (w) => `"${w.toUpperCase()}" is missing its S.`,
  },
  {
    id: 'five-plus', tier: 1, title: 'Long Testimony',
    text: 'Words must be at least 5 letters long.',
    test: (w) => w.length >= 5,
    fail: (w) => `"${w.toUpperCase()}" is only ${w.length} letters — testimony must run to 5.`,
  },
  {
    id: 'no-e', tier: 2, title: 'E Is Struck Out',
    text: 'No word may contain the letter E.',
    test: (w) => !w.includes('e'),
    fail: (w) => `"${w.toUpperCase()}" contains an E, and E is struck from the record.`,
  },
  {
    id: 'two-vowels', tier: 2, title: 'Exactly Two Vowels',
    text: 'Words must contain exactly two vowels.',
    test: (w) => vowelCount(w) === 2,
    fail: (w) => `"${w.toUpperCase()}" has ${vowelCount(w)} vowels — exactly two are allowed.`,
  },
  {
    id: 'same-ends', tier: 2, title: 'Bookends',
    text: 'Words must start and end with the same letter.',
    test: (w) => w[0] === w[w.length - 1],
    fail: (w) => `"${w.toUpperCase()}" does not begin and end alike.`,
  },
  {
    id: 'big-letter', tier: 2, title: 'Heavy Letters',
    text: 'Words must contain a letter worth 3 or more points.',
    test: (w) => [...w].some((ch) => letterValue(ch) >= 3),
    fail: (w) => `"${w.toUpperCase()}" is all light letters — include one worth 3+.`,
  },
  {
    id: 'no-repeat', tier: 2, title: 'No Repeats',
    text: 'Words must not repeat any letter.',
    test: (w) => !hasRepeatedLetter(w),
    fail: (w) => `"${w.toUpperCase()}" repeats a letter.`,
  },
  {
    id: 'rare-letter', tier: 3, title: 'Rare Evidence',
    text: 'Words must contain Q, X, Z or J.',
    test: (w) => [...w].some((ch) => 'qxzj'.includes(ch)),
    fail: (w) => `"${w.toUpperCase()}" offers no rare evidence (Q, X, Z or J).`,
  },
  {
    id: 'exactly-six', tier: 3, title: 'Six Letters Exactly',
    text: 'Words must be exactly 6 letters long.',
    test: (w) => w.length === 6,
    fail: (w) => `"${w.toUpperCase()}" runs to ${w.length} letters — the court wants exactly 6.`,
  },
  {
    id: 'a-and-t', tier: 3, title: 'A and T Together',
    text: 'Words must contain both A and T.',
    test: (w) => w.includes('a') && w.includes('t'),
    fail: (w) => `"${w.toUpperCase()}" must plead with both A and T.`,
  },
  {
    id: 'ed-or-ing', tier: 3, title: 'Past or Present',
    text: 'Words must end in -ED or -ING.',
    test: (w) => w.endsWith('ed') || w.endsWith('ing'),
    fail: (w) => `"${w.toUpperCase()}" must end in -ED or -ING.`,
  },
];

/** Laws the court may issue at the given tier (this tier and milder ones). */
export function lawsUpToTier(tier) {
  return LAWS.filter((law) => law.tier <= tier);
}

/** How strict the court is after `turnsPlayed` turns: tier 1, then 2, then 3. */
export function tierForTurn(turnsPlayed) {
  if (turnsPlayed < 8) return 1;
  if (turnsPlayed < 16) return 2;
  return 3;
}
