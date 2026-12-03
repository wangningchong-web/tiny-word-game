// Painting the courtroom: the law banner, both counsels' panels, the shared
// rack of letter tiles, the word being built, feedback, the record of words
// played, and the title / verdict screens. All DOM, no canvas, so every
// letter stays crisp and readable in a screenshot.
import { AI, TARGET_SCORE, YOU } from './game-state.js';
import { letterValue } from './tiles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

function heartsText(count) {
  return '♥'.repeat(Math.max(0, count)) + '♡'.repeat(Math.max(0, 3 - count));
}

function tileHtml(letter, extraClass) {
  return `<span class="tile ${extraClass}"><span class="tile-letter">${letter.toUpperCase()}</span><span class="tile-value">${letterValue(letter)}</span></span>`;
}

export function createRenderer(doc) {
  const el = (id) => doc.getElementById(id);
  const nodes = {
    lawTitle: el('law-title'),
    lawText: el('law-text'),
    lawTurns: el('law-turns'),
    youScore: el('you-score'),
    youHearts: el('you-hearts'),
    youWords: el('you-words'),
    aiScore: el('ai-score'),
    aiHearts: el('ai-hearts'),
    aiWords: el('ai-words'),
    turnBanner: el('turn-banner'),
    rack: el('rack'),
    currentWord: el('current-word'),
    currentScore: el('current-score'),
    feedback: el('feedback'),
    history: el('history'),
    playButton: el('btn-play'),
    clearButton: el('btn-clear'),
    passButton: el('btn-pass'),
    objectButton: el('btn-object'),
    titleScreen: el('screen-title'),
    endScreen: el('screen-end'),
    endTitle: el('end-title'),
    endVerdict: el('end-verdict'),
    endScores: el('end-scores'),
    endWords: el('end-words'),
    status: el('status'),
  };

  function wordListHtml(state, side) {
    const mine = state.history.filter((h) => h.side === side);
    if (mine.length === 0) return '<li class="none">No pleas yet.</li>';
    return mine.map((h) => (h.word
      ? `<li><span class="hw">${h.word.toUpperCase()}</span> <span class="hp">+${h.points}</span></li>`
      : '<li class="pass">— passed —</li>')).join('');
  }

  function draw(state, ui) {
    const { screen, input, selected } = ui;

    nodes.titleScreen.hidden = screen !== SCREEN_TITLE;
    nodes.endScreen.hidden = screen !== SCREEN_END;

    // The law in force.
    nodes.lawTitle.textContent = `The Law: ${state.law.title} (Tier ${state.law.tier})`;
    nodes.lawText.textContent = state.law.text;
    nodes.lawTurns.textContent = `Stands for ${state.lawTurnsLeft} more turn${state.lawTurnsLeft === 1 ? '' : 's'} · first to ${TARGET_SCORE} wins`;

    // Counsel panels.
    nodes.youScore.textContent = String(state.scores[YOU]);
    nodes.youHearts.textContent = heartsText(state.hearts[YOU]);
    nodes.youWords.innerHTML = wordListHtml(state, YOU);
    nodes.aiScore.textContent = String(state.scores[AI]);
    nodes.aiHearts.textContent = heartsText(state.hearts[AI]);
    nodes.aiWords.innerHTML = wordListHtml(state, AI);

    // Whose plea it is.
    if (state.over) {
      nodes.turnBanner.textContent = 'The case is decided.';
    } else if (state.turn === YOU) {
      nodes.turnBanner.textContent = 'Your plea, counsel.';
    } else {
      nodes.turnBanner.textContent = 'The Prosecution is deliberating…';
    }

    // The shared rack; tiles already used in the current word are dimmed.
    nodes.rack.innerHTML = state.rack.map((letter, index) => {
      const used = selected.includes(index);
      return `<button type="button" class="rack-tile${used ? ' used' : ''}" data-index="${index}" ${used || state.turn !== YOU || state.over ? 'disabled' : ''} aria-label="Tile ${letter.toUpperCase()}">${tileHtml(letter, '')}</button>`;
    }).join('');

    // The word being built.
    if (input.length === 0) {
      nodes.currentWord.innerHTML = '<span class="placeholder">Click tiles or type to build your word…</span>';
      nodes.currentScore.textContent = '';
    } else {
      nodes.currentWord.innerHTML = input.map((letter) => tileHtml(letter, 'in-word')).join('');
      const value = input.reduce((sum, ch) => sum + letterValue(ch), 0);
      nodes.currentScore.textContent = `letters worth ${value}`;
    }

    // Feedback from the bench.
    nodes.feedback.textContent = state.feedback;
    nodes.feedback.className = `feedback ${state.feedbackKind}`;
    nodes.status.textContent = state.feedback;

    // The record.
    nodes.history.innerHTML = state.history.slice(-8).map((h) => {
      const who = h.side === YOU ? 'You' : 'Prosecution';
      return h.word
        ? `<li><b>${who}</b> pleaded <span class="hw">${h.word.toUpperCase()}</span> (+${h.points})</li>`
        : `<li><b>${who}</b> passed and lost a heart</li>`;
    }).join('');

    // Buttons follow the turn.
    const yourMove = state.turn === YOU && !state.over && screen === SCREEN_PLAY;
    nodes.playButton.disabled = !yourMove || input.length === 0;
    nodes.clearButton.disabled = !yourMove || input.length === 0;
    nodes.passButton.disabled = !yourMove;
    nodes.objectButton.disabled = !yourMove || state.objections[YOU] <= 0;
    nodes.objectButton.textContent = state.objections[YOU] > 0 ? 'Object! (1 left)' : 'Object! (spent)';

    // Verdict screen.
    if (screen === SCREEN_END) {
      nodes.endTitle.textContent = state.winner === YOU ? 'Case Won!' : state.winner === AI ? 'Case Lost' : 'Hung Jury';
      nodes.endVerdict.textContent = state.verdict;
      nodes.endScores.textContent = `You ${state.scores[YOU]} — ${state.scores[AI]} Prosecution`;
      const all = state.history.filter((h) => h.word);
      const shown = all.slice(0, 12);
      const more = all.length > shown.length ? `<li class="none">…and ${all.length - shown.length} more pleas</li>` : '';
      nodes.endWords.innerHTML = (shown.map((h) => `<li><b>${h.side === YOU ? 'You' : 'Prosecution'}</b>: <span class="hw">${h.word.toUpperCase()}</span> (+${h.points})</li>`).join('') + more) || '<li>No words were pleaded.</li>';
    }
  }

  return { draw, nodes };
}
