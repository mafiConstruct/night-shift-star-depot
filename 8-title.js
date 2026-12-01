import Phaser from 'phaser';
import { DepotAudio } from './audio.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const g = this.add.graphics();
    g.fillStyle(0x0b0e1a, 1).fillRect(0, 0, 960, 540);
    let sd = 9;
    const srnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 160; i++) g.fillStyle(0xf5d67b, 0.15 + srnd() * 0.6).fillRect(srnd() * 960, srnd() * 540, 2, 2);
    // little constellation logo
    const pts = [[390, 180], [440, 150], [500, 165], [545, 130], [580, 170]];
    g.lineStyle(2, 0x7fd4c9, 0.8);
    for (let i = 0; i + 1 < pts.length; i++) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    pts.forEach(([x, y]) => { g.fillStyle(0x7fd4c9, 1).fillCircle(x, y, 6); g.lineStyle(1, 0xf5d67b, 0.6).strokeCircle(x, y, 10); });
    this.add.text(480, 250, 'NIGHT SHIFT', { fontFamily: 'monospace', fontSize: '44px', color: '#f5d67b' }).setOrigin(0.5);
    this.add.text(480, 300, 'AT THE STAR DEPOT', { fontFamily: 'monospace', fontSize: '22px', color: '#e8e6d3' }).setOrigin(0.5);
    this.add.text(480, 380, 'a packing puzzle in twelve nights', { fontFamily: 'monospace', fontSize: '14px', color: '#7a86ad' }).setOrigin(0.5);
    const press = this.add.text(480, 460, '[ press any key to clock in ]', { fontFamily: 'monospace', fontSize: '14px', color: '#f5d67b' }).setOrigin(0.5);
    this.tweens.add({ targets: press, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    this.add.text(480, 520, 'a Mafalda game — keyboard: R F Z H M, mouse or Tab+Arrows+Enter', { fontFamily: 'monospace', fontSize: '11px', color: '#556080' }).setOrigin(0.5);
    const start = () => {
      if (!window.__depotAudio) window.__depotAudio = new DepotAudio();
      window.__depotAudio.ensure();
      this.scene.start('play', { night: 0 });
    };
    this.input.keyboard.once('keydown', start);
    this.input.once('pointerdown', start);
  }
}
