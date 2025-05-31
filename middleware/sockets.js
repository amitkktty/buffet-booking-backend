import { Server } from "socket.io";

let io;
const userSockets = new Map();
const branchSockets = new Map();
const adminSockets = new Set();

export function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    const joinedRooms = new Set();

    socket.on("register", ({ role, uuid }) => {
      console.log("socketregister", { role, uuid });

      if (role === "user") {
        if (!userSockets.has(uuid)) {
          userSockets.set(uuid, new Set());
        }
        userSockets.get(uuid).add(socket.id);
      } else if (role === "branch") {
        if (!branchSockets.has(uuid)) {
          branchSockets.set(uuid, new Set());
        }
        branchSockets.get(uuid).add(socket.id);
      } else if (role === "admin") {
        adminSockets.add(socket.id); // No need to map by uuid
      }
    });

    // ✅ Subscribe to a branch room only once
    socket.on("subscribe-branch", (branchUUID) => {
      const room = `branch-${branchUUID}`;
      if (!joinedRooms.has(room)) {
        socket.join(room);
        joinedRooms.add(room);
        console.log(`Socket ${socket.id} joined room ${room}`);
      }
    });

    // ✅ Unsubscribe from branch
    socket.on("unsubscribe-branch", (branchUUID) => {
      const room = `branch-${branchUUID}`;
      if (joinedRooms.has(room)) {
        socket.leave(room);
        joinedRooms.delete(room);
        console.log(`Socket ${socket.id} left room ${room}`);
      }
    });

    // ✅ Clean up on disconnect
    socket.on("disconnect", () => {
      for (const [key, socketSet] of userSockets.entries()) {
        socketSet.delete(socket.id);
        if (socketSet.size === 0) userSockets.delete(key);
      }

      for (const [key, socketSet] of branchSockets.entries()) {
        socketSet.delete(socket.id);
        if (socketSet.size === 0) branchSockets.delete(key);
      }

      adminSockets.delete(socket.id);
    });
  });

  return io;
}

// ✅ Emit updated slot info to all clients in a branch room
function emitSlotUpdate(branchUUID, slotData) {
  if (!io) throw new Error("Socket.io not initialized");
  io.to(`branch-${branchUUID}`).emit("slot-updated", slotData);
}

function getIO() {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}
function notifyBranchSockets(branchUUID, eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");
console.log("branchSockets",branchSockets)
  const socketSet = branchSockets.get(branchUUID);
  if (!socketSet || socketSet.size === 0) {
    console.warn(`No sockets connected for branchUUID: ${branchUUID}`);
    return;
  }

  for (const socketId of socketSet) {
    io.to(socketId).emit(eventName, data);
  }
}
function notifyUserSockets(userUUID, eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");

  const socketSet = userSockets.get(userUUID);
  if (!socketSet || socketSet.size === 0) {
    console.warn(`No sockets connected for userUUID: ${userUUID}`);
    return;
  }

  for (const socketId of socketSet) {
    io.to(socketId).emit(eventName, data);
  }
}
function notifyAllAdmins(eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");

  for (const socketId of adminSockets) {
    io.to(socketId).emit(eventName, data);
  }
}


export {
  userSockets,
  branchSockets,
  adminSockets,
  getIO,
  emitSlotUpdate, // ✅ slot update emitter
  notifyBranchSockets,
  notifyUserSockets,
  notifyAllAdmins
};
