// Lantern Cup — canvas rendering: night stadium, striped pitch, goals, kits,
// ball, scoreboard, clock, crowd and celebrations. Reads the match state only.
import { PITCH, TEAMS, TUNING, COLORS } from './config.js';
import { clockText, scoreText, winnerText } from './world.js';

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, match, time) {
  const rect = { x: PITCH.marginX, y: PITCH.marginY, w: PITCH.width, h: PITCH.height };
  const bounce = match.crowdExcitement > 0 ? Math.sin(time * 14) * 2.5 * match.crowdExcitement : 0;
  const rows = [
    { y: 14, h: 26, colors: [COLORS.crowdA, COLORS.crowdB, COLORS.crowdC] },
    { y: 42, h: 24, colors: [COLORS.crowdB, COLORS.crowdC, COLORS.crowdA] },
  ];
  for (const row of rows) {
    for (let x = 8; x < CANVAS_WIDTH - 8; x += 14) {
      const n = Math.sin(x * 12.9898 + row.y * 78.233) * 43758.5453;
      const frac = n - Math.floor(n);
      const color = row.colors[Math.floor(frac * row.colors.length)];
      ctx.fillStyle = color;
      const jump = frac > 0.92 ? bounce : 0;
      ctx.fillRect(x, row.y + jump, 9, row.h - 8);
    }
  }
  // Lower stand, below the pitch.
  for (let x = 8; x < CANVAS_WIDTH - 8; x += 14) {
    const n = Math.sin(x * 7.233 + 3.7) * 24634.6345;
    const frac = n - Math.floor(n);
    const color = [COLORS.crowdC, COLORS.crowdA, COLORS.crowdB][Math.floor(frac * 3)];
    ctx.fillStyle = color;
    const jump = frac > 0.94 ? bounce : 0;
    ctx.fillRect(x, rect.y + rect.h + 10 + jump, 9, 18);
  }
}

function drawPitch(ctx) {
  const rect = { x: PITCH.marginX, y: PITCH.marginY, w: PITCH.width, h: PITCH.height };
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(rect.x + (rect.w / stripes) * i, rect.y, rect.w / stripes + 1, rect.h);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(rect.x + rect.w / 2, rect.y);
  ctx.lineTo(rect.x + rect.w / 2, rect.y + rect.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, PITCH.centerRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas and arcs, both ends.
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? rect.x : rect.x + rect.w;
    const dir = -side;
    ctx.strokeRect(
      side === -1 ? rect.x : rect.x + rect.w - PITCH.penaltyDepth,
      rect.y + rect.h / 2 - PITCH.penaltyHalf,
      PITCH.penaltyDepth,
      PITCH.penaltyHalf * 2,
    );
    ctx.beginPath();
    ctx.arc(
      x0 + dir * PITCH.penaltyDepth * 0.72,
      rect.y + rect.h / 2,
      62,
      side === -1 ? -Math.PI / 3.4 : Math.PI - Math.PI / 3.4,
      side === -1 ? Math.PI / 3.4 : Math.PI + Math.PI / 3.4,
    );
    ctx.stroke();
  }
  // Corner arcs.
  for (const cx of [rect.x, rect.x + rect.w]) {
    for (const cy of [rect.y, rect.y + rect.h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const rect = { x: PITCH.marginX, y: PITCH.marginY, w: PITCH.width, h: PITCH.height };
  const cy = rect.y + rect.h / 2;
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? rect.x : rect.x + rect.w;
    const gx = x0 + side * -1 * 0; // goal line sits on the pitch edge
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(
      side === -1 ? gx - PITCH.goalDepth : gx,
      cy - PITCH.goalHalf,
      PITCH.goalDepth,
      PITCH.goalHalf * 2,
    );
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = cy - PITCH.goalHalf + (PITCH.goalHalf * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(side === -1 ? gx - PITCH.goalDepth : gx, y);
      ctx.lineTo(side === -1 ? gx : gx + PITCH.goalDepth, y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - PITCH.goalHalf);
    ctx.lineTo(gx, cy + PITCH.goalHalf);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, cy - PITCH.goalHalf, 5, 0, Math.PI * 2);
    ctx.arc(gx, cy + PITCH.goalHalf, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, match, player) {
  const team = TEAMS[player.team];
  const controlled = match.players[match.controlledIndex] === player;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + TUNING.playerRadius - 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit body.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitTrim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), player.x, player.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.facing * 17, player.y);
  ctx.stroke();
  if (controlled) {
    // Selection ring + stamina arc.
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, TUNING.playerRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = player.stamina > 30 ? '#7CFC9A' : '#ff6b6b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(
      player.x,
      player.y,
      TUNING.playerRadius + 10,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * player.stamina) / TUNING.staminaMax,
    );
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('YOU', player.x, player.y - TUNING.playerRadius - 20);
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const lift = ball.z;
  const shadowScale = Math.max(0.4, 1 - lift / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, TUNING.ballRadius * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d3557';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, rotating with the ball's travel.
  const spin = (ball.vx + ball.vy) * 0.02;
  ctx.fillStyle = '#1d3557';
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 4.5, by + Math.sin(a) * 4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion trail when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, by);
    ctx.lineTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, match) {
  const w = 460;
  const h = 46;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 10;
  ctx.fillStyle = COLORS.board;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.boardEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scoreText(match), CANVAS_WIDTH / 2, y + h / 2 - 1);
  // Clock chip on the right of the board.
  ctx.fillStyle = match.phase === 'fulltime' ? '#ff6b6b' : '#1d3557';
  roundRect(ctx, x + w + 10, y, 92, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.boardEdge;
  roundRect(ctx, x + w + 10, y, 92, h, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(match.phase === 'fulltime' ? 'FT' : clockText(match), x + w + 56, y + h / 2 - 1);
  // Team names under the board.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.kitTrim;
  ctx.textAlign = 'left';
  ctx.fillText(`⬤ ${TEAMS.home.name}`, x + 6, y + h + 16);
  ctx.fillStyle = TEAMS.away.kitTrim;
  ctx.textAlign = 'right';
  ctx.fillText(`${TEAMS.away.name} ⬤`, x + w - 6, y + h + 16);
}

function drawMessage(ctx, match) {
  if (match.messageTime <= 0 || !match.message) return;
  const alpha = Math.min(1, match.messageTime);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(match.message, CANVAS_WIDTH / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(match.message, CANVAS_WIDTH / 2, 190);
  ctx.globalAlpha = 1;
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(8,12,30,0.82)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(
    `${match.score.home}  –  ${match.score.away}`,
    CANVAS_WIDTH / 2,
    300,
  );
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(winnerText(match), CANVAS_WIDTH / 2, 380);
  ctx.fillStyle = '#cfd8ea';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    `Shots  ${TEAMS.home.short} ${match.stats.homeShots} – ${match.stats.awayShots} ${TEAMS.away.short}    Passes  ${TEAMS.home.short} ${match.stats.homePasses} – ${match.stats.awayPasses} ${TEAMS.away.short}`,
    CANVAS_WIDTH / 2,
    440,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press R to play again  ·  Lantern Cup, an original game', CANVAS_WIDTH / 2, 520);
}

export function render(ctx, match) {
  // Night sky behind the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.55, '#141b3d');
  sky.addColorStop(1, '#0b1026');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, match, match.time);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const player of match.players) drawPlayer(ctx, match, player);
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  drawMessage(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}
