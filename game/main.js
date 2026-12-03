// Boot and the flow of the case: title screen, alternating pleas between
// you and the Prosecution, and the verdict. Input is read as it happens;
// the Prosecution deliberates for a beat so its pleas land one at a time.
//
// ?seed=N fixes the tiles and laws. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the game, paints it and sets
// window.__shotReady for a screenshot.
import { AI, YOU, aiTakeTurn, createGame, objectToLaw, passTurn, playWord, validateWord } from './game-state.js';
import { createRandom } from './tiles.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const renderer = createRenderer(document);
let state = createGame(createRandom(seed));
let screen = SCREEN_TITLE;
let aiTimer = null;

const input = createInput(() => state.rack, () => redraw());

function redraw() {
  renderer.draw(state, { screen, input: input.input, selected: input.selected });
}

let gamesStarted = 0;

function newGame() {
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  // A ?seed=N URL replays the same case (N, then N+1, … for later cases);
  // without one, each case is dealt fresh.
  const gameSeed = Number.isInteger(seedParam)
    ? seedParam + gamesStarted
    : Math.floor(Math.random() * 4294967296);
  gamesStarted += 1;
  state = createGame(createRandom(gameSeed));
  input.reset();
  screen = SCREEN_PLAY;
  redraw();
}

function afterMove() {
  input.reset();
  if (state.over) {
    screen = SCREEN_END;
    redraw();
    return;
  }
  redraw();
  if (state.turn === AI) {
    aiTimer = window.setTimeout(() => {
      aiTakeTurn(state);
      afterMove();
    }, 900);
  }
}

function plead() {
  if (screen !== SCREEN_PLAY || state.turn !== YOU || state.over) return;
  const word = input.word();
  const verdict = validateWord(state, word);
  if (!verdict.ok) {
    state.feedback = verdict.reason;
    state.feedbackKind = 'bad';
    redraw();
    return;
  }
  playWord(state, YOU, word);
  afterMove();
}

function pass() {
  if (screen !== SCREEN_PLAY || state.turn !== YOU || state.over) return;
  passTurn(state, YOU);
  afterMove();
}

function object() {
  if (screen !== SCREEN_PLAY || state.turn !== YOU || state.over) return;
  if (objectToLaw(state, YOU)) redraw();
}

function runShot(name) {
  screen = stageShot(name, { state, input });
  let painted = 0;
  function paint() {
    redraw();
    painted += 1;
    if (painted < 2) window.requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  window.requestAnimationFrame(paint);
}

function runGame() {
  document.getElementById('btn-start').addEventListener('click', newGame);
  document.getElementById('btn-again').addEventListener('click', newGame);
  document.getElementById('btn-play').addEventListener('click', plead);
  document.getElementById('btn-clear').addEventListener('click', () => input.clear());
  document.getElementById('btn-pass').addEventListener('click', pass);
  document.getElementById('btn-object').addEventListener('click', object);
  document.getElementById('rack').addEventListener('click', (event) => {
    const button = event.target.closest('.rack-tile');
    if (!button || screen !== SCREEN_PLAY || state.turn !== YOU || state.over) return;
    input.clickTile(Number.parseInt(button.dataset.index, 10));
  });
  window.addEventListener('keydown', (event) => {
    if (screen !== SCREEN_PLAY || state.turn !== YOU || state.over) return;
    const action = input.handleKey(event);
    if (action === 'play') plead();
    else if (action === 'handled') event.preventDefault();
  });
  redraw();
}

if (shot) runShot(shot);
else runGame();
