import { audio } from '../engine/audio.js';
import { notifyGo, tickHud } from '../render/hud.js';

export class EffectRouter {
  constructor(match, particles, camera, floats) {
    this.match = match;
    this.particles = particles;
    this.camera = camera;
    this.floats = floats;
    this.off = match.events.on('game', (e) => this.handle(e));
    this._goShown = false;
  }

  handle(e) {
    const { particles, camera, match } = this;
    switch (e.type) {
      case 'hit': {
        const combo = match.registerComboHit(e.attacker, e.victim);
        particles.hitSpark(e.x, e.y, e.dir, e.heavy ? 1.6 : 1);
        audio.play(e.heavy ? 'hitHeavy' : 'hit', { pitch: 0.9 + Math.random() * 0.2 });
        camera.shake(e.heavy ? 9 : 4.5);
        this.floats.push({
          text: `-${Math.round(e.damage)}`,
          x: e.x,
          y: e.y - 26,
          vy: -1.1,
          life: 42,
          maxLife: 42,
          size: e.heavy ? 24 : 17,
          color: e.heavy ? '#ff5470' : '#ffd76a'
        });
        if (e.projectile === 'cannonball') {
          particles.burst('spark', e.x, e.y, { count: 18, speed: 6, color: ['#ffb648', '#ff7a45', '#fff'] });
        }
        void combo;
        break;
      }
      case 'swing': {
        audio.play(e.move.sfx === 'swingHeavy' ? 'swingHeavy' : 'swing', { pitch: 0.9 + Math.random() * 0.25 });
        break;
      }
      case 'explosion': {
        particles.burst('spark', e.x, e.y, { count: 30, speed: 9, color: ['#ffb648', '#ff7a45', '#fff6d5'] });
        particles.spawn({ x: e.x, y: e.y, life: 24, size: 24, color: '#ffb648', type: 'ring', data: { expand: 3 } });
        audio.play('cannon');
        camera.shake(14);
        break;
      }
      case 'ko': {
        particles.koBlast(e.x, e.y, '#ff5470');
        audio.play('ko');
        camera.shake(16);
        this.floats.push({
          text: 'KO!',
          x: e.x,
          y: e.y,
          vy: -0.6,
          life: 60,
          maxLife: 60,
          size: 42,
          color: '#ff5470'
        });
        break;
      }
      case 'jump': {
        audio.play('jump', { pitch: 0.95 + Math.random() * 0.1 });
        particles.dust(e.fighter.x, e.fighter.y + e.fighter.h / 2, -e.fighter.facing, 4);
        break;
      }
      case 'doubleJump': {
        audio.play('doubleJump');
        particles.burst('puff', e.fighter.x, e.fighter.y + e.fighter.h / 2, { count: 7, speed: 2, color: 'rgba(220,230,245,0.6)', grav: 0 });
        break;
      }
      case 'land': {
        audio.play('land');
        particles.dust(e.fighter.x, e.fighter.y + e.fighter.h / 2, 0, e.hard ? 9 : 5);
        if (e.hard) camera.shake(3);
        break;
      }
      case 'dodge': {
        audio.play('dodge');
        particles.burst('puff', e.fighter.x, e.fighter.y, { count: 6, speed: 2.4, color: 'rgba(200,215,240,0.5)', grav: 0 });
        break;
      }
      case 'pickup': {
        audio.play('pickup');
        break;
      }
      case 'weaponThrow': {
        audio.play('throw');
        break;
      }
      case 'weaponSpawn':
      case 'weaponLand': {
        audio.play('equip');
        particles.burst('spark', e.x, e.y, { count: 8, speed: 3, color: '#ffd76a', grav: 0.02 });
        break;
      }
      case 'respawn': {
        audio.play('respawn');
        particles.burst('spark', e.fighter.x, e.fighter.y, { count: 14, speed: 4, color: ['#ffffff', '#9ad9ff'], grav: 0 });
        break;
      }
      case 'stock': {
        audio.play('stock');
        break;
      }
      case 'matchEnd': {
        audio.play('victory');
        notifyGo();
        break;
      }
      default:
        break;
    }
  }

  update() {
    tickHud();
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y += f.vy;
      f.life--;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  destroy() {
    this.off();
  }
}
