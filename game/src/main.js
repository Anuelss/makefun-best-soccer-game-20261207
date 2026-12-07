// Lantern Cup — game loop and screenshot staging.
// ?shot=start  kickoff formation, countdown showing
// ?shot=play   mid-match action: ball loose, players pressing, a shot on goal
// ?shot=end    full-time screen with a finished scoreline
// ?seed=N      the seed for the staged scene (default 1)
import { createMatch, resetKickoff, stepMatch, clockText } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render, CANVAS_WIDTH, CANVAS_HEIGHT } from './render.js';
import { TEAMS } from './config.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');
const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const match = createMatch(seed);
const input = createInput(canvas);
const audio = createAudio();
let lastPhase = match.phase;
let lastScore = { ...match.score };

document.getElementById('title').textContent =
  `${TEAMS.home.name} vs ${TEAMS.away.name} — Lantern Cup`;
document.getElementById('subtitle').textContent =
  'Five-a-side under the lights. First to the final whistle wins the cup.';

function stageShot(name) {
  if (name === 'start') {
    match.phase = 'countdown';
    match.countdown = 2;
    match.phaseTime = 2;
    match.message = 'Kick-off!';
    match.messageTime = 999;
    render(ctx, match);
    return true;
  }
  if (name === 'play') {
    // Fast-forward a real match: let the AI play 24 seconds, then freeze on a
    // live moment with the ball near the away goal.
    match.phase = 'play';
    match.clock = 96;
    const idle = {
      moveVector: () => ({ x: 0, y: 0 }),
      sprint: () => false,
      consumeShoot: () => false,
      consumePass: () => false,
      consumeSwitch: () => false,
    };
    for (let i = 0; i < 24 * 60; i++) stepMatch(match, idle, 1 / 60);
    match.message = '';
    match.messageTime = 0;
    // Nudge the scene towards a shot: put the ball at the striker's feet.
    const striker = match.players.find((p) => p.team === 'home' && p.role === 'striker');
    if (striker && !match.ball.owner) {
      match.ball.x = striker.x + 30;
      match.ball.y = striker.y;
      match.ball.vx = 420;
      match.ball.vy = -60;
      match.ball.vz = 140;
    }
    render(ctx, match);
    return true;
  }
  if (name === 'goal') {
    // A goal just went in: the scorer celebrates, the crowd jumps, confetti
    // falls over the goalmouth.
    match.phase = 'goal';
    match.phaseTime = 2.2;
    match.clock = 61;
    match.score = { home: 1, away: 0 };
    match.stats = { homeShots: 6, awayShots: 4, homePasses: 14, awayPasses: 11 };
    match.message = 'Ember Foxes score!';
    match.messageTime = 999;
    match.crowdExcitement = 1;
    match.goalScorer = 'home';
    const rect = { x: 32, y: 84, w: 960, h: 600 };
    for (let i = 0; i < 90; i++) {
      match.confetti.push({
        x: rect.x + rect.w + (match.rng() * 60 - 30),
        y: rect.y + rect.h / 2 + (match.rng() * 140 - 70),
        vx: match.rng() * -120 - 20,
        vy: match.rng() * -120 - 40,
        color: ['#ffd23f', '#e8491d', '#ffffff'][i % 3],
        life: 1.5 + match.rng(),
        size: 3 + match.rng() * 4,
      });
    }
    // Freeze the ball just inside the net.
    match.ball.x = rect.x + rect.w - 6;
    match.ball.y = rect.y + rect.h / 2 + 12;
    match.ball.vx = 0;
    match.ball.vy = 0;
    render(ctx, match);
    return true;
  }
  if (name === 'end') {
    match.phase = 'fulltime';
    match.clock = 0;
    match.score = { home: 3, away: 2 };
    match.stats = { homeShots: 11, awayShots: 8, homePasses: 24, awayPasses: 19 };
    match.message = '';
    match.messageTime = 0;
    match.crowdExcitement = 0.6;
    render(ctx, match);
    return true;
  }
  return false;
}

function onPhaseChange() {
  if (match.phase === 'goal' && lastPhase !== 'goal') audio.goalCheer();
  if (match.phase === 'play' && lastPhase === 'countdown') audio.whistle();
  if (match.phase === 'fulltime' && lastPhase !== 'fulltime') audio.whistle(true);
  if (match.score.home !== lastScore.home || match.score.away !== lastScore.away) {
    audio.goalCheer();
  }
  lastPhase = match.phase;
  lastScore = { ...match.score };
}

function restart() {
  const fresh = createMatch(seed);
  Object.assign(match, fresh);
  match.players = fresh.players;
  lastPhase = match.phase;
  lastScore = { ...match.score };
  audio.click();
}

window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'r') restart();
  if (event.key.toLowerCase() === 'm') audio.setEnabled(!audio.isEnabled());
  audio.unlock();
});
canvas.addEventListener('pointerdown', () => audio.unlock());

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stepMatch(match, input, dt);
  onPhaseChange();
  render(ctx, match);
  requestAnimationFrame(frame);
}

if (shot && stageShot(shot)) {
  document.title = `Lantern Cup — ${shot} shot`;
} else {
  document.title = 'Lantern Cup — Ember Foxes vs Tide Herons';
  requestAnimationFrame(frame);
}

// Expose a little debug surface for play-testing from the console.
window.lanternCup = {
  match,
  clockText: () => clockText(match),
  restart,
};
