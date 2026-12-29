export const OXYGEN_START = 32;
export const DISTANCE_TARGET = 4600; // pixels, = 46 meters
export const METERS_PER_PIXEL = 100;
export const DRAIN_PER_SECOND = 1.0;
export const DASH_DRAIN_PER_SECOND = 3.0;
export const CANISTER_REFILL = 12;

export const PLATFORM_HEIGHT = 26;
export const PLAYER_RADIUS = 10;
export const CANISTER_RADIUS = 8;

export function createGame() {
  return {
    oxygen: OXYGEN_START,
    distance: 0,
    target: DISTANCE_TARGET,
    alive: true,
    won: false,
    finished: false,
    dashCooldown: 0,
    dashActive: 0,
    canisters: [], // { x, y, collected }
  };
}

export function step(game, { dir, jumpPressed, dashPressed }, seconds) {
  if (game.finished) return game;

  // Drain oxygen. Dashing drains faster.
  const drainRate = game.dashActive > 0 ? DASH_DRAIN_PER_SECOND : DRAIN_PER_SECOND;
  game.oxygen = Math.max(0, game.oxygen - drainRate * seconds);

  // Move horizontally when walking (not dashing).
  if (game.dashActive <= 0 && dir !== 0) {
    game.distance = Math.min(game.target, game.distance + dir * 180 * seconds);
  }

  // Dash: a quick forward burst.
  if (dashPressed && game.dashCooldown <= 0 && dir !== 0) {
    game.dashActive = 0.35;
    game.dashCooldown = 1.2;
    game.distance = Math.min(game.target, game.distance + dir * 320 * 0.35);
  }

  if (game.dashActive > 0) {
    game.dashActive = Math.max(0, game.dashActive - seconds);
  }
  if (game.dashCooldown > 0) {
    game.dashCooldown = Math.max(0, game.dashCooldown - seconds);
  }

  // Collect canisters ahead of the player.
  for (const c of game.canisters) {
    if (!c.collected && game.distance >= c.x - 40) {
      c.collected = true;
      game.oxygen = Math.min(100, game.oxygen + CANISTER_REFILL);
    }
  }

  // Win / lose.
  if (game.distance >= game.target) {
    game.finished = true;
    game.won = true;
    game.alive = true;
  } else if (game.oxygen <= 0) {
    game.finished = true;
    game.won = false;
    game.alive = false;
  }

  return game;
}

export function spawnCanisters(count, spacing) {
  const canisters = [];
  for (let i = 1; i <= count; i++) {
    canisters.push({
      x: i * spacing,
      y: 0,
      collected: false,
    });
  }
  return canisters;
}
