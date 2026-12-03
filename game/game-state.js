// The state of the case and the rules of play: turns, laws, scoring, hearts,
// objections, the opposing counsel's moves, and how the case is won.
// Rendering and input live elsewhere; everything here is plain logic so the
// screenshot scenes can play real games forward deterministically.
import { WORDS, WORD_SET } from './wordlist.js';
import { LAWS, lawsUpToTier, tierForTurn } from './laws.js';
import { canForm, consumeTiles, refillRack, wordValue } from './tiles.js';

export const TARGET_SCORE = 120;
export const MAX_TURNS = 30;
export const START_HEARTS = 3;
export const LAW_TURNS = 4; // a law stands for two full rounds

export const YOU = 'you';
export const AI = 'ai';

export function otherSide(side) {
  return side === YOU ? AI : YOU;
}

/** Points a word scores under a law of the given tier. */
export function scoreWord(word, tier) {
  return wordValue(word) + Math.max(0, word.length - 4) + 2 * tier;
}

/** Is there any dictionary word obeying `law` that the rack can spell? */
export function lawIsPlayable(law, rack) {
  for (const word of WORDS) {
    if (law.test(word) && canForm(word, rack)) return true;
  }
  return false;
}

/** Issue a fresh law for the current tier, playable from the current rack. */
export function drawLaw(state) {
  const tier = tierForTurn(state.turnsPlayed);
  const pool = lawsUpToTier(tier);
  // Prefer laws of the current tier; milder ones appear now and then.
  const weighted = [];
  for (const law of pool) {
    weighted.push(law);
    if (law.tier === tier) weighted.push(law, law);
  }
  let chosen = weighted[Math.floor(state.random() * weighted.length)];
  for (let tries = 0; tries < 8 && !lawIsPlayable(chosen, state.rack); tries += 1) {
    chosen = weighted[Math.floor(state.random() * weighted.length)];
  }
  state.law = chosen;
  state.lawTurnsLeft = LAW_TURNS;
  return chosen;
}

export function createGame(random) {
  const state = {
    random,
    rack: refillRack([], random),
    law: null,
    lawTurnsLeft: 0,
    scores: { [YOU]: 0, [AI]: 0 },
    hearts: { [YOU]: START_HEARTS, [AI]: START_HEARTS },
    objections: { [YOU]: 1, [AI]: 1 },
    turn: YOU,
    turnsPlayed: 0,
    history: [], // { side, word|null, points, lawId } — word null means a pass
    feedback: '',
    feedbackKind: 'info', // 'info' | 'good' | 'bad'
    over: false,
    winner: null, // YOU | AI | 'draw'
    verdict: '',
  };
  drawLaw(state);
  state.feedback = 'Court is in session. You plead first — build a word from the shared rack that obeys the law.';
  return state;
}

/**
 * Check a word the player wants to play. Returns { ok: true } or
 * { ok: false, reason } with a courtroom-ready explanation.
 */
export function validateWord(state, rawWord) {
  const word = rawWord.toLowerCase();
  if (word.length < 3) {
    return { ok: false, reason: 'Too short — plead at least 3 letters.' };
  }
  if (!/^[a-z]+$/.test(word)) {
    return { ok: false, reason: 'Letters only, counsel.' };
  }
  if (!WORD_SET.has(word)) {
    return { ok: false, reason: `"${word.toUpperCase()}" is not in the court dictionary.` };
  }
  if (!canForm(word, state.rack)) {
    return { ok: false, reason: `The rack cannot spell "${word.toUpperCase()}".` };
  }
  if (!state.law.test(word)) {
    return { ok: false, reason: state.law.fail(word) };
  }
  return { ok: true };
}

function endIfDecided(state) {
  const you = state.scores[YOU];
  const ai = state.scores[AI];
  if (state.hearts[YOU] <= 0 || state.hearts[AI] <= 0) {
    state.over = true;
    state.winner = state.hearts[YOU] <= 0 ? AI : YOU;
    state.verdict = state.winner === YOU
      ? 'The Prosecution has no hearts left. The case is yours!'
      : 'You have no hearts left. The court finds against you.';
  } else if (you >= TARGET_SCORE || ai >= TARGET_SCORE) {
    state.over = true;
    state.winner = you >= TARGET_SCORE ? YOU : AI;
    state.verdict = state.winner === YOU
      ? `You reached ${TARGET_SCORE} points first. Case won!`
      : `The Prosecution reached ${TARGET_SCORE} points first. Case lost.`;
  } else if (state.turnsPlayed >= MAX_TURNS) {
    state.over = true;
    if (you === ai) {
      state.winner = 'draw';
      state.verdict = 'Deadlocked — the jury is hung. A draw.';
    } else {
      state.winner = you > ai ? YOU : AI;
      state.verdict = state.winner === YOU
        ? 'Time is called and you lead on points. Case won!'
        : 'Time is called and the Prosecution leads on points. Case lost.';
    }
  }
  return state.over;
}

function advanceTurn(state) {
  state.turnsPlayed += 1;
  state.turn = otherSide(state.turn);
  if (endIfDecided(state)) return;
  state.lawTurnsLeft -= 1;
  if (state.lawTurnsLeft <= 0) {
    drawLaw(state);
    state.feedback = `A new law is issued: ${state.law.text}`;
    state.feedbackKind = 'info';
  }
}

/** Play a validated word for `side`. Returns the points scored. */
export function playWord(state, side, word) {
  const tier = tierForTurn(state.turnsPlayed);
  const points = scoreWord(word, tier);
  consumeTiles(word, state.rack);
  refillRack(state.rack, state.random);
  state.scores[side] += points;
  state.history.push({ side, word, points, lawId: state.law.id });
  state.feedback = side === YOU
    ? `"${word.toUpperCase()}" stands! +${points} points.`
    : `The Prosecution pleads "${word.toUpperCase()}" for +${points}.`;
  state.feedbackKind = side === YOU ? 'good' : 'info';
  advanceTurn(state);
  return points;
}

/** Pass the turn: lose a heart, plead nothing. */
export function passTurn(state, side) {
  state.hearts[side] -= 1;
  state.history.push({ side, word: null, points: 0, lawId: state.law.id });
  state.feedback = side === YOU
    ? 'You pass and lose a heart. The court frowns.'
    : 'The Prosecution cannot plead and loses a heart.';
  state.feedbackKind = side === YOU ? 'bad' : 'good';
  advanceTurn(state);
}

/** Object to the current law: it is struck and a new one issued. Once each. */
export function objectToLaw(state, side) {
  if (state.objections[side] <= 0 || state.over) return false;
  state.objections[side] -= 1;
  drawLaw(state);
  state.feedback = side === YOU
    ? `Objection sustained! New law: ${state.law.text}`
    : `The Prosecution objects! New law: ${state.law.text}`;
  state.feedbackKind = 'info';
  return true;
}

/** Every word `side` could legally play right now, best score first. */
export function legalWords(state) {
  const tier = tierForTurn(state.turnsPlayed);
  const found = [];
  for (const word of WORDS) {
    if (state.law.test(word) && canForm(word, state.rack)) {
      found.push({ word, points: scoreWord(word, tier) });
    }
  }
  found.sort((a, b) => b.points - a.points);
  return found;
}

/**
 * The Prosecution's move: usually a strong word, sometimes a middling one,
 * and when the rack is unkind it may object (once) or pass.
 * Returns { kind: 'word'|'object'|'pass', word? } without applying it.
 */
export function aiChooseMove(state) {
  const legal = legalWords(state);
  if (legal.length === 0) {
    if (state.objections[AI] > 0 && state.random() < 0.7) return { kind: 'object' };
    return { kind: 'pass' };
  }
  const best = legal[0].points;
  if (best < 6 && state.objections[AI] > 0 && state.random() < 0.4) {
    return { kind: 'object' };
  }
  // Pick from the top few so the Prosecution feels human, not perfect.
  const windowSize = Math.min(legal.length, 1 + Math.floor(state.random() * 4));
  const pick = legal[Math.floor(state.random() * windowSize)];
  return { kind: 'word', word: pick.word };
}

/** Apply the Prosecution's chosen move. */
export function aiTakeTurn(state) {
  const move = aiChooseMove(state);
  if (move.kind === 'word') playWord(state, AI, move.word);
  else if (move.kind === 'object') objectToLaw(state, AI);
  else passTurn(state, AI);
  return move;
}
