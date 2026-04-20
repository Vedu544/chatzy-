import { Server } from "socket.io";
import express from "express";
import http from "http";
import { config } from "dotenv";
import Message from "../models/message.js";
import Group from "../models/group.js";

config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [process.env.CORS_ORIGIN],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return onlineUsersSocketMap[userId];
}

const onlineUsersSocketMap = {};

io.on("connection", async (socket) => {
  console.log("a client connected", socket.id);

  const userId = socket.handshake.query.userId;

  if (userId) {
    onlineUsersSocketMap[userId] = socket.id;
    // Join a personal room so controllers can target this user easily
    socket.join(`user_${userId}`);

    // Join all group rooms the user belongs to
    try {
      const userGroups = await Group.find({ members: userId }).select("_id");
      userGroups.forEach((group) => {
        socket.join(`group_${group._id}`);
      });
    } catch (error) {
      console.error("Error joining group rooms:", error.message);
    }
  }

  io.emit("getOnlineUsers", Object.keys(onlineUsersSocketMap));

  socket.on("markMessagesAsSeen", async ({ senderId }) => {
    try {
      const receiverId = userId;

      const result = await Message.updateMany(
        {
          senderId: senderId,
          receiverId: receiverId,
          seenAt: null,
        },
        {
          seenAt: new Date(),
        }
      );

      const senderSocketId = onlineUsersSocketMap[senderId];
      if (senderSocketId) {
        io.to(senderSocketId).emit("messagesSeen", {
          seenBy: receiverId,
          seenAt: new Date(),
        });
      }
    } catch (error) {
      console.error("Error marking messages as seen:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log("a client disconnected", socket.id);
    delete onlineUsersSocketMap[userId];
    io.emit("getOnlineUsers", Object.keys(onlineUsersSocketMap));
  });
});

export { io, server, app };
