import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import { getAllowedOrigins } from "../config/origins.js";

let io;
const lastLocationAt = new Map(); // orderId -> timestamp, used to throttle GPS updates

export const getIO = () => io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: getAllowedOrigins(), credentials: true },
  });

  // 1. Authenticate every connection using the JWT sent by the client
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("No token"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("role isActive");
      if (!user || !user.isActive) return next(new Error("Unauthorized"));

      socket.user = { id: user._id.toString(), role: user.role };
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    // personal room for notifications, riders also join a shared room
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role === "rider") socket.join("riders");

    // 2. Join an order's live-tracking room (only people involved in the order)
    socket.on("order:join", async (orderId, ack) => {
      try {
        const order = await Order.findById(orderId);
        if (!order) return ack?.({ ok: false });

        let allowed =
          order.customer.toString() === socket.user.id ||
          order.rider?.toString() === socket.user.id ||
          socket.user.role === "admin";

        if (!allowed && socket.user.role === "restaurant") {
          const restaurant = await Restaurant.findOne({ owner: socket.user.id });
          allowed = !!restaurant && restaurant._id.toString() === order.restaurant.toString();
        }

        if (!allowed) return ack?.({ ok: false });
        socket.join(`order:${orderId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });

    // 3. Rider sends GPS position, server verifies and broadcasts to the order room
    socket.on("rider:location", async ({ orderId, lat, lng } = {}) => {
      try {
        if (socket.user.role !== "rider") return;
        if (typeof lat !== "number" || typeof lng !== "number") return;
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;

        const now = Date.now();
        if (now - (lastLocationAt.get(orderId) || 0) < 2000) return; // max 1 update / 2s
        lastLocationAt.set(orderId, now);

        // only the assigned rider, and only while the order is on the way
        const order = await Order.findOneAndUpdate(
          { _id: orderId, rider: socket.user.id, status: "pickedUp" },
          { riderLocation: { lat, lng, updatedAt: new Date() } },
          { new: true }
        );
        if (!order) return;

        io.to(`order:${orderId}`).emit("rider:location", { orderId, lat, lng });
      } catch {
        // ignore malformed ids / bad payloads
      }
    });
  });

  return io;
};
