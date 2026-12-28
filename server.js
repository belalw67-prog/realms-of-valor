const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { Server } = require('socket.io');
const STATIC_DIR = fs.existsSync(path.join(__dirname, 'public')) ? path.join(__dirname, 'public') : __dirname;
const Engine = require(path.join(STATIC_DIR, 'sharedGameEngine'));

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(STATIC_DIR));

app.get('/api/meta', (_req, res) => {
  res.json({ classes: Engine.CLASSES, monsters: Engine.MONSTERS, maps: Engine.MAPS, worlds: Engine.WORLDS });
});

const rooms = new Map();

function broadcastRoom(room) {
  io.to(room.code).emit('room_state', Engine.serializeRoom(room));
}

io.on('connection', (socket) => {
  let currentRoomCode = null;
  let currentPlayerId = null;

  socket.on('join_room', (payload, ack) => {
    try {
      const { mode, roomCode, playerId, playerName, role, classId, mapId, worldId } = payload || {};
      let room;
      if (mode === 'create') {
        let code = Engine.generateRoomCode();
        while (rooms.has(code)) code = Engine.generateRoomCode();
        room = Engine.createRoomState(code, mapId, worldId || 'dnd');
        rooms.set(code, room);
      } else {
        const code = String(roomCode || '').trim().toUpperCase();
        room = rooms.get(code);
        if (!room) {
          if (typeof ack === 'function') ack({ ok: false, error: `Room "${code}" was not found on local server.` });
          return;
        }
      }

      const pid = Engine.joinPlayerToRoom(room, {
        playerId,
        playerName,
        role,
        classId,
        socketId: socket.id
      });

      currentRoomCode = room.code;
      currentPlayerId = pid;
      socket.join(room.code);

      broadcastRoom(room);
      if (typeof ack === 'function') {
        ack({ ok: true, roomCode: room.code, playerId: pid, state: Engine.serializeRoom(room) });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  const ACTIONS = [
    'move_token', 'roll_dice', 'use_ability', 'adjust_hp', 'long_rest',
    'chat_message', 'start_combat', 'next_turn', 'run_monster_ai',
    'end_combat', 'change_map', 'next_act', 'spawn_monster', 'remove_token',
    'toggle_fog', 'update_notes'
  ];

  ACTIONS.forEach((act) => {
    socket.on(act, (payload) => {
      if (!currentRoomCode || !currentPlayerId) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      if (Engine.applyRoomAction(room, currentPlayerId, act, payload)) {
        broadcastRoom(room);
      }
    });
  });

  socket.on('disconnect', () => {
    if (!currentRoomCode || !currentPlayerId) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const player = room.players[currentPlayerId];
    if (player) {
      player.online = false;
      broadcastRoom(room);
    }
  });
});

function getLanAddresses(port) {
  const urls = [`http://localhost:${port}`];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

const PORT = process.env.PORT || 3456;
server.listen(PORT, '0.0.0.0', () => {
  const urls = getLanAddresses(PORT);
  console.log('====================================================');
  console.log('🐉 REALMS OF VALOR — App & Multiplayer Server Ready!');
  urls.forEach((u) => console.log(`   -> ${u}`));
  console.log('====================================================');
});
