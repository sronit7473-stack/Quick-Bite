import Notification from "../models/Notification.js";
import { getIO } from "../sockets/index.js";

// Saves a notification in the DB and pushes it live to the user if they are online
export const notify = async (userId, { title, message = "", link = "" }) => {
  try {
    const notification = await Notification.create({ user: userId, title, message, link });
    getIO()?.to(`user:${userId}`).emit("notification", notification);
  } catch (error) {
    console.error("Notification failed:", error.message);
  }
};

// Tells everyone watching an order that its status changed
export const emitOrderUpdate = (order) => {
  getIO()
    ?.to(`order:${order._id.toString()}`)
    .emit("order:status", { orderId: order._id.toString(), status: order.status });
};
