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

    // 🔐 Register socket by role and UUID
    socket.on("register", ({ role, uuid }) => {
      console.log("socket register", { role, uuid });

      if (role === "user") {
        if (!userSockets.has(uuid)) userSockets.set(uuid, new Set());
        userSockets.get(uuid).add(socket.id);
      } else if (role === "branch") {
        if (!branchSockets.has(uuid)) branchSockets.set(uuid, new Set());
        branchSockets.get(uuid).add(socket.id);
      } else if (role === "admin") {
        adminSockets.add(socket.id);
      }
    });

    // 🔁 Join branch room (simple)
    socket.on("subscribe-branch", (branchUUID) => {
      const room = `branch-${branchUUID}`;
      if (!joinedRooms.has(room)) {
        socket.join(room);
        joinedRooms.add(room);
        console.log(`Socket ${socket.id} joined room ${room}`);
      }
    });

    // 🔁 Join branch+date room
    socket.on("subscribe-branch-date", ({ branchUUID, date }) => {
      const room = `branch-${branchUUID}-${date}`;
      if (!joinedRooms.has(room)) {
        socket.join(room);
        joinedRooms.add(room);
        console.log(`Socket ${socket.id} joined room ${room}`);
      }
    });

    // 🚪 Leave branch+date room
    socket.on("unsubscribe-branch-date", ({ branchUUID, date }) => {
      const room = `branch-${branchUUID}-${date}`;
      if (joinedRooms.has(room)) {
        socket.leave(room);
        joinedRooms.delete(room);
        console.log(`Socket ${socket.id} left room ${room}`);
      }
    });

    // 🧹 Clean up
    socket.on("disconnect", () => {
      for (const [key, set] of userSockets.entries()) {
        set.delete(socket.id);
        if (set.size === 0) userSockets.delete(key);
      }

      for (const [key, set] of branchSockets.entries()) {
        set.delete(socket.id);
        if (set.size === 0) branchSockets.delete(key);
      }

      adminSockets.delete(socket.id);
    });
  });

  return io;
}

// ✅ Emit to a branch-only room
function emitSlotUpdate(branchUUID, slotData) {
  if (!io) throw new Error("Socket.io not initialized");
  io.to(`branch-${branchUUID}`).emit("slot-updated", slotData);
}

// ✅ Emit to a branch+date room
function emitSlotUpdateByDate(branchUUID, date, slotData) {
  if (!io) throw new Error("Socket.io not initialized");
  const room = `branch-${branchUUID}-${date}`;
  io.to(room).emit("slot-updated", slotData);
}

// 🔁 Notify branch by direct sockets (role-based)
function notifyBranchSockets(branchUUID, eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");

  const socketSet = branchSockets.get(branchUUID);
  if (!socketSet || socketSet.size === 0) {
    console.warn(`No sockets for branchUUID: ${branchUUID}`);
    return;
  }

  for (const socketId of socketSet) {
    io.to(socketId).emit(eventName, data);
  }
}

// 🔁 Notify user by userUUID
function notifyUserSockets(userUUID, eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");

  const socketSet = userSockets.get(userUUID);
  if (!socketSet || socketSet.size === 0) {
    console.warn(`No sockets for userUUID: ${userUUID}`);
    return;
  }

  for (const socketId of socketSet) {
    io.to(socketId).emit(eventName, data);
  }
}

// 🔁 Notify all admins
function notifyAllAdmins(eventName, data) {
  if (!io) throw new Error("Socket.io not initialized");

  for (const socketId of adminSockets) {
    io.to(socketId).emit(eventName, data);
  }
}

function getIO() {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}

export {
  getIO,
  userSockets,
  branchSockets,
  adminSockets,
  notifyUserSockets,
  notifyBranchSockets,
  notifyAllAdmins,
  emitSlotUpdate,
  emitSlotUpdateByDate,
};
