// Lantern Cup — the match world: players, ball, physics, AI, goals, clock.
// No rendering here; render.js draws whatever this state holds.
import { PITCH, MATCH, TEAMS, FORMATION, TUNING } from './config.js';
import { clamp, distance, mulberry32, range } from './random.js';

export function pitchRect() {
  return {
    x: PITCH.marginX,
    y: PITCH.marginY,
    w: PITCH.width,
    h: PITCH.height,
  };
}

export function makePlayer(team, index, formationSpot) {
  const rect = pitchRect();
  const dir = team.attackDir;
  const x = rect.x + (dir === 1 ? formationSpot.x : 1 - formationSpot.x) * rect.w;
  const y = rect.y + formationSpot.y * rect.h;
  return {
    team: team.id,
    index,
    role: formationSpot.role,
    homeX: x,
    homeY: y,
    x,
    y,
    vx: 0,
    vy: 0,
    stamina: TUNING.staminaMax,
    sprinting: false,
    controlled: false,
    kickCooldown: 0,
    lastShotAt: -99,
    facing: dir,
  };
}

export function createMatch(seed = 1) {
  const rng = mulberry32(seed);
  const players = [];
  for (const [key, team] of Object.entries(TEAMS)) {
    FORMATION.forEach((spot, i) => players.push(makePlayer(team, i, spot)));
  }
  // The two midfielders start on the centre spot; step them back into their
  // own halves so neither stands on the ball at kick-off.
  for (const p of players) {
    if (p.role === 'midfield') p.x -= TEAMS[p.team].attackDir * 46;
  }
  const rect = pitchRect();
  return {
    rng,
    seed,
    players,
    ball: {
      x: rect.x + rect.w / 2,
      y: rect.y + rect.h / 2,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      lastTouch: null,
      owner: null,
    },
    score: { home: 0, away: 0 },
    clock: MATCH.durationSeconds,
    phase: 'countdown', // countdown | play | goal | fulltime
    phaseTime: MATCH.kickoffCountdown,
    countdown: MATCH.kickoffCountdown,
    message: 'Kick-off!',
    messageTime: 0,
    goalScorer: null,
    crowdExcitement: 0,
    confetti: [],
    events: [],
    stats: { homeShots: 0, awayShots: 0, homePasses: 0, awayPasses: 0 },
    controlledIndex: 4, // the striker starts under the player's control
    time: 0,
  };
}

export function resetKickoff(match, concedingTeamId) {
  const rect = pitchRect();
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = Math.min(TUNING.staminaMax, p.stamina + 25);
    if (p.role === 'midfield') p.x -= TEAMS[p.team].attackDir * 46;
  }
  match.ball.x = rect.x + rect.w / 2;
  match.ball.y = rect.y + rect.h / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  match.ball.owner = null;
  match.ball.lastTouch = null;
  match.phase = 'countdown';
  match.countdown = MATCH.kickoffCountdown;
  match.phaseTime = MATCH.kickoffCountdown;
  // The team that conceded kicks off.
  const kickoffTeam = concedingTeamId === 'home' ? 'home' : 'away';
  const striker = match.players.find((p) => p.team === kickoffTeam && p.role === 'striker');
  if (striker) {
    striker.x = rect.x + rect.w / 2 - TEAMS[kickoffTeam].attackDir * 26;
    striker.y = rect.y + rect.h / 2;
  }
  match.controlledIndex = match.players.findIndex(
    (p) => p.team === 'home' && p.role === 'striker',
  );
}

function goalmouth(teamId) {
  const rect = pitchRect();
  if (teamId === 'home') {
    // The home team's goal is on the left; the away team attacks it.
    return { x: rect.x, y: rect.y + rect.h / 2, dir: -1 };
  }
  return { x: rect.x + rect.w, y: rect.y + rect.h / 2, dir: 1 };
}

export function shootAtGoal(match, player) {
  const target = goalmouth(player.team === 'home' ? 'away' : 'home');
  const spread = range(match.rng, -36, 36);
  const dx = target.x - match.ball.x;
  const dy = target.y + spread - match.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const power = TUNING.shootPower - 60;
  match.ball.vx = (dx / len) * power;
  match.ball.vy = (dy / len) * power;
  match.ball.vz = range(match.rng, 120, 210); // a shot rises
  match.ball.owner = null;
  match.ball.lastTouch = player.team;
  player.stamina = Math.max(0, player.stamina - TUNING.staminaKickCost);
  player.kickCooldown = 0.35;
  player.lastShotAt = match.time;
  if (player.team === 'home') match.stats.homeShots += 1;
  else match.stats.awayShots += 1;
}

export function passToTeammate(match, player, targetX, targetY) {
  const dx = targetX - match.ball.x;
  const dy = targetY - match.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const dist = Math.min(len, 420);
  const power = TUNING.passPower * (0.55 + (dist / 420) * 0.6);
  match.ball.vx = (dx / len) * power;
  match.ball.vy = (dy / len) * power;
  match.ball.vz = 0;
  match.ball.owner = null;
  match.ball.lastTouch = player.team;
  player.stamina = Math.max(0, player.stamina - TUNING.staminaKickCost);
  player.kickCooldown = 0.3;
  if (player.team === 'home') match.stats.homePasses += 1;
  else match.stats.awayPasses += 1;
}

export function nearestTeammate(match, player) {
  let best = null;
  let bestScore = Infinity;
  for (const other of match.players) {
    if (other.team !== player.team || other === player) continue;
    // Prefer a teammate ahead of the ball carrier, towards the goal.
    const dir = TEAMS[player.team].attackDir;
    const forward = (other.x - player.x) * dir;
    const d = distance(player.x, player.y, other.x, other.y);
    const score = d - Math.max(0, forward) * 0.6;
    if (score < bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

function movePlayer(match, player, tx, ty, dt, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy);
  const tired = player.stamina / TUNING.staminaMax;
  let speed = TUNING.playerSpeed * (0.55 + 0.45 * tired);
  player.sprinting = false;
  if (sprint && player.stamina > 5 && len > 4) {
    speed *= TUNING.sprintMultiplier;
    player.sprinting = true;
    player.stamina = Math.max(0, player.stamina - TUNING.staminaDrainSprint * dt);
  } else {
    player.stamina = Math.min(TUNING.staminaMax, player.stamina + TUNING.staminaRegen * dt);
  }
  if (len > 2) {
    const wantVx = (dx / len) * speed;
    const wantVy = (dy / len) * speed;
    player.vx += clamp(wantVx - player.vx, -TUNING.playerAccel * dt, TUNING.playerAccel * dt);
    player.vy += clamp(wantVy - player.vy, -TUNING.playerAccel * dt, TUNING.playerAccel * dt);
    player.facing = Math.abs(dx) > 4 ? Math.sign(dx) : player.facing;
  } else {
    player.vx *= Math.max(0, 1 - 8 * dt);
    player.vy *= Math.max(0, 1 - 8 * dt);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const rect = pitchRect();
  player.x = clamp(player.x, rect.x - 8, rect.x + rect.w + 8);
  player.y = clamp(player.y, rect.y - 6, rect.y + rect.h + 6);
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
}

function ballCarrier(match) {
  if (match.ball.owner) return match.ball.owner;
  let best = null;
  let bestDist = TUNING.tackleRadius;
  for (const p of match.players) {
    const d = distance(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function aiThink(match, player, dt) {
  const ball = match.ball;
  const rect = pitchRect();
  const team = TEAMS[player.team];
  const myGoal = goalmouth(player.team);
  const theirGoal = goalmouth(player.team === 'home' ? 'away' : 'home');
  const carrier = ballCarrier(match);
  const hasBall = carrier === player;
  const teamHasBall = carrier && carrier.team === player.team;

  if (hasBall) {
    // Dribble towards the goal; shoot when close, pass when pressured.
    const goalDist = distance(player.x, player.y, theirGoal.x, theirGoal.y);
    const nearestFoe = closestOpponent(match, player);
    const pressured = nearestFoe && distance(player.x, player.y, nearestFoe.x, nearestFoe.y) < 46;
    if (
      goalDist < 210 &&
      player.kickCooldown <= 0 &&
      match.time - player.lastShotAt > 1.4 &&
      match.rng() < 0.3
    ) {
      shootAtGoal(match, player);
      return { tx: player.x, ty: player.y };
    }
    if (pressured && player.kickCooldown <= 0) {
      const mate = nearestTeammate(match, player);
      if (mate && match.rng() < 0.8) {
        passToTeammate(match, player, mate.x, mate.y);
        return { tx: player.x, ty: player.y };
      }
    }
    const wobble = Math.sin(match.time * 2 + player.index * 1.7) * 40;
    return { tx: theirGoal.x, ty: theirGoal.y + wobble, sprint: goalDist < 320 };
  }

  if (teamHasBall) {
    // Support the carrier: move into space ahead of the ball.
    const dir = team.attackDir;
    const spotX = clamp(ball.x + dir * 130, rect.x + 30, rect.x + rect.w - 30);
    const laneY = player.role === 'keeper'
      ? rect.y + rect.h / 2
      : clamp(ball.y + (player.index % 2 === 0 ? -90 : 90), rect.y + 30, rect.y + rect.h - 30);
    if (player.role === 'keeper') return { tx: myGoal.x - myGoal.dir * 26, ty: rect.y + rect.h / 2 + (ball.y - (rect.y + rect.h / 2)) * 0.25 };
    return { tx: spotX, ty: laneY };
  }

  // Defending: the closest two outfielders press the ball, the rest hold shape.
  if (player.role === 'keeper') {
    const guardX = myGoal.x - myGoal.dir * 30;
    const guardY = rect.y + rect.h / 2 + (ball.y - (rect.y + rect.h / 2)) * 0.3;
    if (distance(ball.x, ball.y, myGoal.x, myGoal.y) < 300) {
      return { tx: ball.x, ty: ball.y, sprint: true };
    }
    return { tx: guardX, ty: guardY };
  }
  const pressers = match.players
    .filter((p) => p.team === player.team && p.role !== 'keeper')
    .sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y));
  const pressing = pressers.slice(0, 2).includes(player);
  if (pressing) return { tx: ball.x, ty: ball.y, sprint: true };
  // Hold a goal-side position between the ball and our goal.
  const gx = myGoal.x;
  const gy = rect.y + rect.h / 2;
  const t = 0.45;
  return {
    tx: clamp(player.homeX * (1 - t) + (ball.x * 0.6 + gx * 0.4) * t, rect.x, rect.x + rect.w),
    ty: clamp(player.homeY * (1 - t) + (ball.y * 0.6 + gy * 0.4) * t, rect.y, rect.y + rect.h),
  };
}

function closestOpponent(match, player) {
  let best = null;
  let bestDist = Infinity;
  for (const other of match.players) {
    if (other.team === player.team) continue;
    const d = distance(player.x, player.y, other.x, other.y);
    if (d < bestDist) {
      bestDist = d;
      best = other;
    }
  }
  return best;
}

function stepBall(match, dt) {
  const ball = match.ball;
  const rect = pitchRect();
  if (ball.owner) {
    const carrier = ball.owner;
    ball.x = carrier.x + carrier.facing * (TUNING.playerRadius + TUNING.ballRadius - 2);
    ball.y = carrier.y + 6;
    ball.vx = carrier.vx;
    ball.vy = carrier.vy;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  // Side walls and the back line bounce, except inside a goal mouth.
  const inMouth = Math.abs(ball.y - (rect.y + rect.h / 2)) < PITCH.goalHalf;
  if (ball.y < rect.y + TUNING.ballRadius) {
    ball.y = rect.y + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > rect.y + rect.h - TUNING.ballRadius) {
    ball.y = rect.y + rect.h - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (ball.x < rect.x + TUNING.ballRadius && !inMouth) {
    ball.x = rect.x + TUNING.ballRadius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > rect.x + rect.w - TUNING.ballRadius && !inMouth) {
    ball.x = rect.x + rect.w - TUNING.ballRadius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
}

function checkGoal(match) {
  const ball = match.ball;
  const rect = pitchRect();
  const inMouth = Math.abs(ball.y - (rect.y + rect.h / 2)) < PITCH.goalHalf;
  if (!inMouth || ball.z > 26) return;
  if (ball.x < rect.x - 4) {
    if (keeperSave(match, 'home')) return;
    onGoal(match, 'away');
  } else if (ball.x > rect.x + rect.w + 4) {
    if (keeperSave(match, 'away')) return;
    onGoal(match, 'home');
  }
}

// The defending keeper gets a hand to it when close enough to the ball as
// it crosses the line: the shot is parried back into play instead of a goal.
function keeperSave(match, defendingTeam) {
  const keeper = match.players.find((p) => p.team === defendingTeam && p.role === 'keeper');
  if (!keeper) return false;
  if (distance(keeper.x, keeper.y, match.ball.x, match.ball.y) > 58) return false;
  const rect = pitchRect();
  const dir = TEAMS[defendingTeam].attackDir;
  match.ball.vx = dir * range(match.rng, 260, 420);
  match.ball.vy = range(match.rng, -260, 260);
  match.ball.vz = range(match.rng, 90, 170);
  match.ball.x = dir === 1 ? rect.x + 30 : rect.x + rect.w - 30;
  match.ball.owner = null;
  match.message = 'Saved by the keeper!';
  match.messageTime = 1.4;
  return true;
}

function onGoal(match, scoringTeam) {
  match.score[scoringTeam] += 1;
  match.goalScorer = scoringTeam;
  match.phase = 'goal';
  match.phaseTime = TUNING.goalCelebration;
  match.crowdExcitement = 1;
  match.message = `${TEAMS[scoringTeam].name} score!`;
  match.messageTime = TUNING.goalCelebration;
  match.events.push({
    time: MATCH.durationSeconds - match.clock,
    type: 'goal',
    team: scoringTeam,
    score: { ...match.score },
  });
  // Confetti bursts from the crowd behind the goal that was scored in.
  const rect = pitchRect();
  const gx = scoringTeam === 'home' ? rect.x + rect.w : rect.x;
  for (let i = 0; i < 90; i++) {
    match.confetti.push({
      x: gx + range(match.rng, -30, 30),
      y: rect.y + rect.h / 2 + range(match.rng, -70, 70),
      vx: range(match.rng, -90, 90) * (scoringTeam === 'home' ? 1 : -1),
      vy: range(match.rng, -160, -40),
      color: TEAMS[scoringTeam].kitTrim,
      life: range(match.rng, 1.2, 2.4),
      size: range(match.rng, 3, 7),
    });
  }
}

function stepConfetti(match, dt) {
  for (const c of match.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 260 * dt;
    c.life -= dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0);
}

export function stepMatch(match, input, dt) {
  match.time += dt;
  if (match.messageTime > 0) match.messageTime -= dt;
  match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.35);
  stepConfetti(match, dt);

  if (match.phase === 'fulltime') return;

  if (match.phase === 'countdown') {
    match.countdown -= dt;
    match.phaseTime = match.countdown;
    if (match.countdown <= 0) {
      match.phase = 'play';
      match.message = 'Play!';
      match.messageTime = 1.2;
    }
    return;
  }

  if (match.phase === 'goal') {
    match.phaseTime -= dt;
    stepBall(match, dt);
    if (match.phaseTime <= 0) {
      resetKickoff(match, match.goalScorer === 'home' ? 'away' : 'home');
    }
    return;
  }

  // Playing: the clock runs.
  match.clock -= dt * MATCH.clockRate;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.phaseTime = 0;
    match.message = 'Full time!';
    match.messageTime = 999;
    match.events.push({ time: MATCH.durationSeconds, type: 'fulltime', score: { ...match.score } });
    return;
  }

  // The human controls the home striker; everyone else is AI.
  const controlled = match.players[match.controlledIndex];
  for (const player of match.players) {
    if (player === controlled && match.phase === 'play') {
      const dir = input.moveVector();
      const sprint = input.sprint();
      const tx = player.x + dir.x * 60;
      const ty = player.y + dir.y * 60;
      movePlayer(match, player, tx, ty, dt, sprint);
      if (input.consumeShoot() && player.kickCooldown <= 0) {
        shootAtGoal(match, player);
      } else if (input.consumePass() && player.kickCooldown <= 0) {
        const mate = nearestTeammate(match, player);
        if (mate) passToTeammate(match, player, mate.x, mate.y);
      } else if (input.consumeSwitch()) {
        switchControl(match);
      }
      continue;
    }
    const plan = aiThink(match, player, dt);
    movePlayer(match, player, plan.tx, plan.ty, dt, plan.sprint ?? false);
  }

  stepBall(match, dt);

  // A loose ball is picked up by the nearest player inside the tackle radius.
  if (!match.ball.owner && match.ball.z < 14) {
    const carrier = ballCarrier(match);
    if (carrier) match.ball.owner = carrier;
  }
  // Tackle: a defender close to the carrier steals the ball.
  if (match.ball.owner) {
    const carrier = match.ball.owner;
    for (const foe of match.players) {
      if (foe.team === carrier.team) continue;
      if (distance(foe.x, foe.y, match.ball.x, match.ball.y) < TUNING.tackleRadius * 0.72) {
        if (match.rng() < 0.5) {
          match.ball.owner = foe;
          match.ball.lastTouch = foe.team;
          break;
        }
      }
    }
  }

  checkGoal(match);
}

export function switchControl(match) {
  // Switch control to the home player nearest the ball.
  let best = match.controlledIndex;
  let bestDist = Infinity;
  match.players.forEach((p, i) => {
    if (p.team !== 'home') return;
    const d = distance(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  match.controlledIndex = best;
}

export function clockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function scoreText(match) {
  return `${TEAMS.home.short} ${match.score.home} – ${match.score.away} ${TEAMS.away.short}`;
}

export function winnerText(match) {
  if (match.score.home > match.score.away) return `${TEAMS.home.name} win the Lantern Cup!`;
  if (match.score.away > match.score.home) return `${TEAMS.away.name} win the Lantern Cup!`;
  return 'A draw under the lanterns — honours shared.';
}
