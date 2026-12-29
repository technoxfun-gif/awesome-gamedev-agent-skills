# Oxygen Rush — Game Design

**The pitch.** You're an explorer on a moon base with a leaking suit. You have 32% oxygen and the airlock is 46 meters away. You can hear your breathing change as air gets scarce. Reach the airlock door before your oxygen hits zero. One button jumps; tap it twice to dash. Oxygen canisters scattered along the route buy you extra time — but the terrain crumbles behind you, so there's no going back.

## Core loop
1. Move left/right and jump across crumbling platforms toward the airlock.
2. Collect oxygen canisters to refill the tank.
3. Watch the oxygen gauge and your breathing cue — low air means faster, heavier breathing.
4. Reach the airlock to win; run out of oxygen and it's game over (restart with one button).

## Controls
- Left / Right (or A / D): walk
- Space / Up / W: jump
- Jump again mid-air: dash (one dash per jump)
- R: restart on game over / win

## Screens
- Title → Play → (Win or Game Over) → Play

## Values (tunable)
- Oxygen start: 32 (percent)
- Distance to airlock: 4600 px (46 meters at 100 px/m)
- Oxygen drain: ~1.0% per second at rest, faster while dashing
- Canister refill: +12%

## Why this works here
Phaser 4 + Node + Vite runs fully in this environment with no engine install, and procedural art means zero missing assets — the game opens and plays in a browser with one command.
