import { Emitter } from '../engine/events.js';

export class NetClient {
  constructor() {
    this.ws = null;
    this.events = new Emitter();
    this.connected = false;
    this.id = null;
    this.url = null;
  }

  connect(url) {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);
      } catch (e) {
        reject(e);
        return;
      }
      this.url = url;
      const timeout = setTimeout(() => {
        if (!this.connected) {
          this.ws.close();
          reject(new Error('Connection timed out'));
        }
      }, 6000);
      this.ws.onopen = () => {
        this.connected = true;
        this.send({ t: 'hello', name: 'Player' });
        clearTimeout(timeout);
        resolve();
      };
      this.ws.onerror = () => {
        clearTimeout(timeout);
        if (!this.connected) reject(new Error('Connection failed'));
      };
      this.ws.onclose = () => {
        this.connected = false;
        this.events.emit('close');
      };
      this.ws.onmessage = (ev) => {
        let data;
        try {
          data = JSON.parse(ev.data);
        } catch (e) {
          void e;
          return;
        }
        if (data.t === 'welcome') this.id = data.id;
        this.events.emit(data.t, data);
        this.events.emit('message', data);
      };
    });
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  close() {
    if (this.ws) this.ws.close();
    this.ws = null;
    this.connected = false;
  }
}

export class NetSession {
  constructor(netClient) {
    this.net = netClient;
    this.role = null;
    this.roomCode = null;
    this.players = [];
    this.remoteInputs = new Map();
    this.snapshotBuffer = [];
    this.sendTimer = 0;
    this.off = netClient.events.on('message', (msg) => this._handle(msg));
  }

  _handle(msg) {
    switch (msg.t) {
      case 'created':
        this.role = 'host';
        this.roomCode = msg.code;
        break;
      case 'joined':
        this.role = 'guest';
        this.roomCode = msg.code;
        break;
      case 'lobby':
        this.players = msg.players;
        break;
      case 'input':
        if (this.role === 'host') {
          this.remoteInputs.set(msg.id, msg.inputs);
        }
        break;
      case 'snap':
        if (this.role === 'guest') {
          this.snapshotBuffer.push(msg.data);
          if (this.snapshotBuffer.length > 8) this.snapshotBuffer.shift();
        }
        break;
      case 'close':
        this.role = null;
        break;
      default:
        break;
    }
  }

  hostBroadcastInput(frame, inputs) {
    this.sendTimer++;
    if (this.sendTimer % 2 === 0) {
      this.net.send({ t: 'input', frame, inputs });
    }
  }

  hostBroadcastSnapshot(snapshot) {
    this.net.send({ t: 'snap', data: snapshot });
  }

  pollRemoteSnapshot() {
    return this.snapshotBuffer.length ? this.snapshotBuffer.shift() : null;
  }

  destroy() {
    this.off();
    this.net.close();
  }
}
