import Phaser from 'phaser';
import { createGame, step, spawnCanisters, OXYGEN_START, DISTANCE_TARGET } from '../rules/game.js';

const PLAYER_SPEED = 180;
const GRAVITY = 900;
const JUMP_VELOCITY = -430;
const DASH_SPEED = 320;
const GROUND_Y = 440;

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('play');
  }

  init() {
    this.game = createGame();
    this.game.canisters = spawnCanisters(8, 520);
    this.cursors = null;
    this.jumpKey = null;
    this.lastJump = 0;
    this.jumpsSinceGround = 0;
    this.dashKey = null;
    this.restartKey = null;
    this.player = null;
    this.ground = null;
    this.canisterObjs = [];
    this.targetLine = null;
    this.oxygenBar = null;
    this.oxygenFill = null;
    this.oxygenText = null;
    this.distText = null;
    this.breathTone = null;
    this.breathTime = 0;
    this.breathing = true;
  }

  preload() {
    // No external assets: everything is drawn procedurally below.
  }

  create() {
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, 0x05070c).setOrigin(0);

    // Stars in the distance.
    for (let i = 0; i < 40; i++) {
      this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height - 120),
        Phaser.Math.Between(1, 2),
        0x9fb3ff,
        Phaser.Math.FloatBetween(0.3, 0.9)
      );
    }

    // Ground.
    this.ground = this.add.rectangle(width / 2, GROUND_Y, width, 40, 0x1a2530);
    this.add.rectangle(width / 2, GROUND_Y + 20, width, 20, 0x111922);

    // Crumbling platforms ahead of the player.
    this.platforms = [];
    for (let i = 0; i < 12; i++) {
      const x = 200 + i * 420;
      const w = Phaser.Math.Between(120, 220);
      const plat = this.add.rectangle(x, GROUND_Y - 90, w, 24, 0x3b527a);
      plat.setStrokeStyle(2, 0x5b7aa0);
      this.platforms.push({ obj: plat, x, w, active: true });
    }

    // Target airlock line.
    this.targetLine = this.add.rectangle(DISTANCE_TARGET, GROUND_Y - 40, 10, 80, 0xffd166);
    this.targetLine.setStrokeStyle(2, 0xffffff);
    this.add.text(DISTANCE_TARGET, GROUND_Y - 110, 'AIRLOCK', {
      fontSize: '14px',
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Canisters.
    for (const c of this.game.canisters) {
      const g = this.add.circle(c.x, GROUND_Y - 50, 10, 0x4ade80);
      g.setStrokeStyle(2, 0xffffff);
      const pulse = this.tweens.add({
        targets: g,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 1200,
        yoyo: true,
        repeat: -1,
      });
      g._pulse = pulse;
      this.canisterObjs.push({ canister: c, graphic: g });
    }

    // Player.
    this.player = this.add.circle(100, GROUND_Y - 40, 10, 0xffffff);
    this.player.body = { onFloor: () => this._onFloor() };
    this.player.setStrokeStyle(2, 0x9fb3ff);

    // HUD.
    this.oxygenBar = this.add.rectangle(110, 40, 200, 16, 0x111922).setOrigin(0);
    this.oxygenFill = this.add.rectangle(110, 40, 200, 16, 0x4ade80).setOrigin(0);
    this.add.text(110, 18, 'OXYGEN', { fontSize: '14px', color: '#a8c0ff' }).setOrigin(0);
    this.oxygenText = this.add.text(320, 40, '32%', { fontSize: '16px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0);

    this.distText = this.add.text(width - 130, 40, '0 m / 46 m', { fontSize: '16px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(1);

    // Controls.
    this.cursors = this.input.keyboard.createCursorKeys();
    this.jumpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    // Audio: breathing tone via Web Audio.
    this._startBreathing();

    this.add.text(width / 2, height - 40, 'R to restart  •  Reach the airlock before oxygen hits 0', {
      fontSize: '14px',
      color: '#667288',
    }).setOrigin(0.5);

    this.cameras.main.setBounds(0, 0, DISTANCE_TARGET + 200, height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
  }

  update(time, delta) {
    const seconds = delta / 1000;

    const dir = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);

    // Jump / dash logic.
    const onFloor = this._onFloor();
    const jumpJust = Phaser.Input.Keyboard.JustDown(this.jumpKey);
    const now = time / 1000;

    if (jumpJust) {
      if (onFloor) {
        this.player.body.velocityY = JUMP_VELOCITY;
        this.jumpsSinceGround = 1;
        this.lastJump = now;
      } else if (this.jumpsSinceGround === 1 && now - this.lastJump > 0.15) {
        // Dash in the facing/moving direction.
        const dashDir = dir !== 0 ? dir : (this.player._facing || 1);
        this.player.body.velocityY = 0;
        this.player.body.velocityX = dashDir * DASH_SPEED;
        this.player._dash = 0.35;
        this.jumpsSinceGround = 2;
        this.lastJump = now;
      }
    }

    // Apply horizontal movement.
    if (this.player._dash && this.player._dash > 0) {
      this.player._dash -= seconds;
      this.player.x += this.player.body.velocityX * seconds;
    } else {
      this.player.body.velocityX = 0;
      this.player.x += dir * PLAYER_SPEED * seconds;
      if (dir !== 0) this.player._facing = dir;
    }

    // Gravity.
    if (!onFloor) {
      this.player.body.velocityY += GRAVITY * seconds;
    }
    this.player.y += this.player.body.velocityY * seconds;

    // Floor collision.
    if (this.player.y > GROUND_Y - 40) {
      this.player.y = GROUND_Y - 40;
      this.player.body.velocityY = 0;
    }

    // Camera follows player distance in game units.
    this.cameras.main.scrollX = this.player.x - 150;

    // Step the pure rules.
    step(this.game, { dir, jumpPressed: jumpJust, dashPressed: false }, seconds);

    // Sync distance to player.
    this.game.distance = this.player.x - 100;
    if (this.game.distance < 0) this.game.distance = 0;

    // Collect canisters visually.
    for (const { canister, graphic } of this.canisterObjs) {
      if (!canister.collected && this.game.distance >= canister.x - 40) {
        canister.collected = true;
        graphic.destroy();
        if (canister._pulse) canister._pulse.stop();
      }
    }

    // HUD.
    const pct = Math.round(this.game.oxygen);
    this.oxygenFill.width = (this.game.oxygen / 100) * 200;
    this.oxygenFill.fillColor = pct > 40 ? 0x4ade80 : pct > 15 ? 0xffd166 : 0xff6b6b;
    this.oxygenText.setText(`${pct}%`);
    this.oxygenText.setColor(pct > 40 ? '#ffffff' : pct > 15 ? '#ffd166' : '#ff6b6b');

    const meters = Math.floor(this.game.distance / 100);
    this.distText.setText(`${meters} m / 46 m`);

    // Breathing cue.
    this._updateBreathing(this.game.oxygen);

    // Win / lose.
    if (this.game.finished && !this.game._shown) {
      this.game._shown = true;
      this._showEnd();
    }
  }

  _onFloor() {
    return this.player.y >= GROUND_Y - 41;
  }

  _startBreathing() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this._audioCtx = new Ctx();
    } catch (e) {
      this._audioCtx = null;
    }
  }

  _updateBreathing(oxygen) {
    if (!this._audioCtx) return;
    const now = this._audioCtx.currentTime;
    if (now - this.breathTime < 0.25) return;
    this.breathTime = now;

    // Lower oxygen = faster, heavier breathing.
    let rate = 2.5;
    if (oxygen < 20) rate = 4.5;
    else if (oxygen < 10) rate = 7;

    const osc = this._audioCtx.createOscillator();
    const gain = this._audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.15);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this._audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Schedule next breath.
    setTimeout(() => this._updateBreathing(oxygen), Math.max(300, (1 / rate) * 1000 - 150));
  }

  _showEnd() {
    const { width, height } = this.scale;
    const won = this.game.won;

    const panel = this.add.rectangle(width / 2, height / 2, 420, 220, 0x0b0e16);
    panel.setStrokeStyle(2, won ? 0x4ade80 : 0xff6b6b);

    this.add.text(width / 2, height / 2 - 60, won ? 'AIRLOCK REACHED' : 'OXYGEN DEPLETED', {
      fontSize: '32px',
      color: won ? 0x4ade80 : 0xff6b6b,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 15, `Distance: ${Math.floor(this.game.distance / 100)} m / 46 m`, {
      fontSize: '16px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 20, `Oxygen left: ${Math.round(this.game.oxygen)}%`, {
      fontSize: '16px',
      color: '#a8c0ff',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 70, 'Press R to try again', {
      fontSize: '20px',
      color: '#ffd166',
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-R', () => {
      this.scene.restart();
    });
  }
}
