import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const rooms = new Map();
const clients = new Map();
let nextClientId = 1;

function makeCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 5; i++) c += chars[crypto.randomInt(chars.length)];
  return c;
}

function encodeFrame(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  header[0] = 0x81;
  return Buffer.concat([header, payload]);
}

function decodeFrames(buffer, onMessage) {
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const first = buffer[offset];
    const second = buffer[offset + 1];
    const opcode = first & 0x0f;
    const masked = (second & 0x80) !== 0;
    let len = second & 0x7f;
    let pos = offset + 2;
    if (len === 126) {
      if (pos + 2 > buffer.length) break;
      len = buffer.readUInt16BE(pos);
      pos += 2;
    } else if (len === 127) {
      if (pos + 8 > buffer.length) break;
      len = Number(buffer.readBigUInt64BE(pos));
      pos += 8;
    }
    let maskKey = null;
    if (masked) {
      if (pos + 4 > buffer.length) break;
      maskKey = buffer.subarray(pos, pos + 4);
      pos += 4;
    }
    if (pos + len > buffer.length) break;
    let payload = buffer.subarray(pos, pos + len);
    if (masked) {
      const unmasked = Buffer.alloc(len);
      for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ maskKey[i % 4];
      payload = unmasked;
    }
    offset = pos + len;
    if (opcode === 0x8) return { close: true };
    if (opcode === 0x9) continue;
    if (opcode === 0x1) {
      onMessage(payload.toString('utf8'));
    }
  }
  return { rest: buffer.subarray(offset) };
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: clients.size }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Riftbound Brawlers matchmaking server. Connect via WebSocket.');
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const client = {
    id: nextClientId++,
    socket,
    name: `Player${nextClientId}`,
    room: null,
    buffer: Buffer.alloc(0),
    alive: true
  };
  clients.set(client.id, client);

  const send = (obj) => {
    if (socket.destroyed) return;
    try {
      socket.write(encodeFrame(JSON.stringify(obj)));
    } catch (e) {
      void e;
    }
  };
  client.send = send;

  const broadcastRoom = (obj, exceptId = null) => {
    if (!client.room) return;
    for (const c of clients.values()) {
      if (c.room === client.room && c.id !== exceptId) c.send(obj);
    }
  };
  client.broadcastRoom = broadcastRoom;

  socket.on('data', (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    const result = decodeFrames(client.buffer, (msg) => {
      let data;
      try {
        data = JSON.parse(msg);
      } catch (e) {
        void e;
        return;
      }
      handleMessage(client, data);
    });
    if (result && result.close) {
      cleanup(client);
      socket.end();
      return;
    }
    client.buffer = result && result.rest ? result.rest : Buffer.alloc(0);
  });

  socket.on('close', () => cleanup(client));
  socket.on('error', () => cleanup(client));
});

function handleMessage(client, data) {
  switch (data.t) {
    case 'hello': {
      client.name = String(data.name || client.name).slice(0, 20);
      client.send({ t: 'welcome', id: client.id });
      break;
    }
    case 'create': {
      let code = makeCode();
      while (rooms.has(code)) code = makeCode();
      const room = { code, host: client.id, players: new Map(), started: false };
      rooms.set(code, room);
      client.room = code;
      room.players.set(client.id, { id: client.id, name: client.name, ready: true });
      client.send({ t: 'created', code, id: client.id });
      lobbyUpdate(room);
      break;
    }
    case 'join': {
      const room = rooms.get(String(data.code || '').toUpperCase());
      if (!room || room.started) {
        client.send({ t: 'error', msg: room ? 'Match already started' : 'Room not found' });
        return;
      }
      if (room.players.size >= 4) {
        client.send({ t: 'error', msg: 'Room full' });
        return;
      }
      client.room = room.code;
      room.players.set(client.id, { id: client.id, name: client.name, ready: true });
      client.send({ t: 'joined', code: room.code, id: client.id, hostId: room.host });
      lobbyUpdate(room);
      break;
    }
    case 'lobby': {
      if (client.room) lobbyUpdate(rooms.get(client.room));
      break;
    }
    case 'charPick': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      const p = room.players.get(client.id);
      if (p) {
        p.charId = data.charId;
        p.weaponPick = data.weaponPick || 0;
        lobbyUpdate(room);
      }
      break;
    }
    case 'start': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      if (room.host !== client.id) return;
      room.started = true;
      broadcastRoom({ t: 'start', players: [...room.players.values()] });
      break;
    }
    case 'config': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      if (room.host !== client.id) return;
      broadcastRoom({ t: 'config', config: data.config });
      break;
    }
    case 'input': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      if (room.host !== client.id) {
        const host = clients.get(room.host);
        if (host) host.send({ t: 'input', id: client.id, inputs: data.inputs, frame: data.frame });
      }
      break;
    }
    case 'snap': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      if (room.host === client.id) {
        for (const c of room.players.keys()) {
          if (c !== client.id) {
            const c2 = clients.get(c);
            if (c2) c2.send({ t: 'snap', data: data.data });
          }
        }
      }
      break;
    }
    case 'event': {
      if (!client.room) return;
      const room = rooms.get(client.room);
      if (room.host === client.id) {
        for (const c of room.players.keys()) {
          if (c !== client.id) {
            const c2 = clients.get(c);
            if (c2) c2.send({ t: 'event', data: data.data });
          }
        }
      }
      break;
    }
    case 'leave': {
      cleanup(client);
      break;
    }
    default:
      break;
  }
}

function lobbyUpdate(room) {
  const payload = {
    t: 'lobby',
    code: room.code,
    hostId: room.host,
    players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, charId: p.charId || null }))
  };
  for (const id of room.players.keys()) {
    const c = clients.get(id);
    if (c) c.send(payload);
  }
}

function cleanup(client) {
  clients.delete(client.id);
  if (client.room) {
    const room = rooms.get(client.room);
    if (room) {
      room.players.delete(client.id);
      if (room.players.size === 0) {
        rooms.delete(room.code);
      } else {
        if (room.host === client.id) {
          room.host = room.players.keys().next().value;
        }
        lobbyUpdate(room);
      }
    }
  }
}

setInterval(() => {
  for (const client of clients.values()) {
    try {
      client.socket.write(Buffer.from([0x89, 0x00]));
    } catch (e) {
      void e;
      cleanup(client);
    }
  }
}, 30000);

server.listen(PORT, () => {
  console.log(`Riftbound Brawlers matchmaking server listening on ws://localhost:${PORT}`);
});
