const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

// Serve static frontend files (index.html, style.css, script.js)
app.use(express.static(path.join(__dirname)));

// Track connected systems per room: Map<roomId, Map<socketId, systemName>>
const rooms = new Map();

function getRoomUsers(roomId) {
  const room = rooms.get(roomId);
  if (!room) return [];
  return Array.from(room.values());
}

io.on('connection', (socket) => {
  socket.on('join-room', ({ systemName, roomId }, ack) => {
    const cleanName = String(systemName || '').trim();
    const cleanRoom = String(roomId || '').trim();

    if (!cleanName || !cleanRoom) {
      if (ack) ack({ ok: false, error: 'System Name and Room ID are required.' });
      return;
    }

    // Leave any previous room first
    if (socket.data.roomId) {
      leaveCurrentRoom(socket);
    }

    socket.data.systemName = cleanName;
    socket.data.roomId = cleanRoom;
    socket.join(cleanRoom);

    if (!rooms.has(cleanRoom)) {
      rooms.set(cleanRoom, new Map());
    }
    rooms.get(cleanRoom).set(socket.id, cleanName);

    const users = getRoomUsers(cleanRoom);
    io.to(cleanRoom).emit('room-users', users);
    socket.to(cleanRoom).emit('system-notice', {
      type: 'join',
      systemName: cleanName,
      timestamp: new Date().toLocaleTimeString()
    });

    if (ack) ack({ ok: true, roomId: cleanRoom, users });
  });

  socket.on('send-message', ({ message }, ack) => {
    const cleanMsg = String(message || '').trim();
    const { systemName, roomId } = socket.data;

    if (!roomId || !systemName) {
      if (ack) ack({ ok: false, error: 'You are not connected to a room.' });
      return;
    }

    if (!cleanMsg) {
      if (ack) ack({ ok: false, error: 'Message cannot be empty.' });
      return;
    }

    const payload = {
      sender: systemName,
      message: cleanMsg,
      timestamp: new Date().toLocaleTimeString()
    };

    io.to(roomId).emit('receive-message', payload);
    if (ack) ack({ ok: true, timestamp: payload.timestamp });
  });

  socket.on('leave-room', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

function leaveCurrentRoom(socket) {
  const { systemName, roomId } = socket.data;
  if (!roomId) return;

  socket.leave(roomId);
  const room = rooms.get(roomId);
  if (room) {
    room.delete(socket.id);
    if (room.size === 0) {
      rooms.delete(roomId);
    } else {
      io.to(roomId).emit('room-users', getRoomUsers(roomId));
      socket.to(roomId).emit('system-notice', {
        type: 'leave',
        systemName,
        timestamp: new Date().toLocaleTimeString()
      });
    }
  }

  socket.data.roomId = null;
  socket.data.systemName = null;
}

server.listen(PORT, HOST, () => {
  console.log(`Frame Relay WAN server running at http://${HOST}:${PORT}`);
});
