// Holds the Socket.IO server so routes can push events without importing it
// from each other. Set once at startup (see socket.js).
let io = null;
export const setIO = (server) => (io = server);
export const getIO = () => io;
export const roomOf = (groupId) => `group:${groupId}`;
