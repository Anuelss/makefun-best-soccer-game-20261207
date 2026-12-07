// Lantern Cup — configuration: pitch, teams, rules, tuning.
// All numbers are in pitch pixels; the pitch is 960 x 600 on a 1024 x 720 canvas.
export const PITCH = {
  width: 960,
  height: 600,
  marginX: 32,
  marginY: 84,
  goalDepth: 26,
  goalHalf: 74,
  centerRadius: 78,
  penaltyHalf: 118,
  penaltyDepth: 128,
};

export const MATCH = {
  // A full match lasts 150 seconds of clock; the clock runs faster than real
  // time (1 clock second per 0.6 real seconds) so a game ends in ~90 seconds.
  durationSeconds: 150,
  clockRate: 1.0 / 0.6,
  kickoffCountdown: 3,
};

export const TEAMS = {
  home: {
    id: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#e8491d',
    kitTrim: '#ffd23f',
    skin: '#f2c184',
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    id: 'away',
    name: 'Tide Herons',
    short: 'HER',
    kit: '#0e7c86',
    kitTrim: '#a7f3d0',
    skin: '#e8b98a',
    attackDir: -1, // attacks the left-hand goal
  },
};

// Formation offsets (fractions of the pitch) for a 5-a-side team:
// goalkeeper, two defenders, one midfielder, one striker.
export const FORMATION = [
  { x: 0.06, y: 0.5, role: 'keeper' },
  { x: 0.28, y: 0.22, role: 'defender' },
  { x: 0.28, y: 0.78, role: 'defender' },
  { x: 0.5, y: 0.5, role: 'midfield' },
  { x: 0.72, y: 0.5, role: 'striker' },
];

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  playerSpeed: 235,
  playerAccel: 1400,
  sprintMultiplier: 1.28,
  ballFriction: 0.62, // per second, exponential decay of ball speed
  ballMaxSpeed: 780,
  kickPower: 520,
  shootPower: 760,
  passPower: 430,
  tackleRadius: 26,
  staminaMax: 100,
  staminaDrainSprint: 22, // per second while sprinting
  staminaRegen: 9, // per second while not sprinting
  staminaKickCost: 4,
  aiReaction: 0.12,
  goalCelebration: 2.6, // seconds the crowd celebrates after a goal
};

export const COLORS = {
  grassA: '#3f9e4d',
  grassB: '#379245',
  line: 'rgba(255,255,255,0.92)',
  night: '#0b1026',
  crowdA: '#f4a259',
  crowdB: '#8ecae6',
  crowdC: '#e07a5f',
  board: '#10182e',
  boardEdge: '#ffd23f',
};
