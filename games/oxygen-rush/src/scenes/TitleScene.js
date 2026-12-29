export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  preload() {
    // No external assets: everything is drawn procedurally.
  }

  create() {
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, 0x05070c).setOrigin(0);

    // Distant stars.
    for (let i = 0; i < 50; i++) {
      this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(1, 2),
        0x9fb3ff,
        Phaser.Math.FloatBetween(0.3, 0.9)
      );
    }

    // Title.
    this.add.text(width / 2, height / 2 - 140, 'OXYGEN RUSH', {
      fontSize: '56px',
      color: '#4ade80',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 70, 'Reach the airlock before your oxygen runs out', {
      fontSize: '16px',
      color: '#a8c0ff',
    }).setOrigin(0.5);

    // Instructions.
    const lines = [
      '← / →  move',
      'Space / Up  jump',
      'Jump again mid-air to dash',
      'Collect green canisters to refill oxygen',
      'Reach the AIRLOCK at 46 m',
    ];
    lines.forEach((line, i) => {
      this.add.text(width / 2, height / 2 + i * 26 - 20, line, {
        fontSize: '16px',
        color: '#ffffff',
      }).setOrigin(0.5);
    });

    this.add.text(width / 2, height / 2 + 150, 'Press SPACE to begin', {
      fontSize: '24px',
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => {
      this.scene.start('play');
    });
  }
}
