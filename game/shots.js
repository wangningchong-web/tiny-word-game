// The screenshot scenes behind ?shot=start|play|end (with &seed=N).
// Each scene plays the real rules forward with an autopilot counsel, so the
// frame is what a short game really looks like, and the same seed always
// gives the same frame:
//   start — the title screen with the rules of the court;
//   play  — mid-case: words pleaded by both sides, and the player caught
//           mid-plea with a word the law rejects and the bench's reason why;
//   end   — the verdict screen after a full case.
import { AI, YOU, aiTakeTurn, legalWords, passTurn, playWord, validateWord } from './game-state.js';
import { WORDS } from './wordlist.js';
import { canForm } from './tiles.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The autopilot's plea for the human side: a decent word, not always best. */
function autopilotWord(state) {
  const legal = legalWords(state);
  if (legal.length === 0) return null;
  return legal[Math.min(2, legal.length - 1)].word;
}

function autopilotTurn(state) {
  const word = autopilotWord(state);
  if (word) playWord(state, YOU, word);
  else passTurn(state, YOU);
}

/** A dictionary word the rack can spell but the current law forbids. */
function lawBreakingWord(state) {
  for (const word of WORDS) {
    if (word.length >= 4 && !state.law.test(word) && canForm(word, state.rack)) return word;
  }
  return null;
}

/**
 * Stage `name` on the given context { state, input } and return the screen
 * to show. The caller paints and sets window.__shotReady.
 */
export function stageShot(name, ctx) {
  const { state, input } = ctx;
  if (name === 'play') {
    // Play real turns until a few pleas are on the record and it is the
    // player's turn again (an objection does not pass the turn, so loop).
    for (let i = 0; i < 40 && !state.over; i += 1) {
      if (state.turn === YOU && state.history.length >= 4) break;
      if (state.turn === YOU) autopilotTurn(state);
      else aiTakeTurn(state);
    }
    // Now the player is mid-plea with a word the law rejects.
    const bad = lawBreakingWord(state);
    if (bad) {
      for (const ch of bad) input.typeLetter(ch);
      const verdict = validateWord(state, bad);
      if (!verdict.ok) {
        state.feedback = verdict.reason;
        state.feedbackKind = 'bad';
      }
    } else {
      const good = autopilotWord(state);
      if (good) for (const ch of good.slice(0, 3)) input.typeLetter(ch);
    }
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    for (let i = 0; i < 100 && !state.over; i += 1) {
      if (state.turn === YOU) autopilotTurn(state);
      else aiTakeTurn(state);
    }
    return SCREEN_END;
  }
  return SCREEN_TITLE;
}
