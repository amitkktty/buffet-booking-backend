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
    console.log("Socket connected:", socket.id);

    socket.on("register", ({ role, uuid }) => {
      console.log("socketregister", {
        role,
        uuid,
      });
      if (role === "user") userSockets.set(uuid, socket.id);
      else if (role === "branch") branchSockets.set(uuid, socket.id);
      else if (role === "admin") adminSockets.add(socket.id);
      console.log("socketregister", {
        role,
        uuid,
      });
    });

    socket.on("disconnect", () => {
      for (const [key, val] of userSockets.entries()) {
        if (val === socket.id) userSockets.delete(key);
      }
      for (const [key, val] of branchSockets.entries()) {
        if (val === socket.id) branchSockets.delete(key);
      }
      adminSockets.delete(socket.id);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}

export { userSockets, branchSockets, adminSockets, getIO };
