const { Server } = require('socket.io');

let io;
// Keep track of connected users (drivers and riders)
// Format: { userId: socketId }
const userSockets = new Map();

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*', // For development
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // User connected and authenticated
    socket.on('register_user', (userId) => {
      userSockets.set(userId, socket.id);
      console.log(`User ${userId} registered with socket ${socket.id}`);
    });

    // Driver location update
    socket.on('driver_location_update', (data) => {
      // Broadcast to specific riders or all nearby depending on logic
      // In a real app, use geospacial queries or Redis. Here we just emit to all.
      socket.broadcast.emit('driver_location_updated', data);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      // Remove from map
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          break;
        }
      }
    });
  });

  return io;
};

const getIo = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

const getUserSocket = (userId) => {
  return userSockets.get(userId);
};

module.exports = { initializeSocket, getIo, getUserSocket };
