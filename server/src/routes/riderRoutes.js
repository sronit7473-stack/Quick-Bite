import express from "express";
import {
  getAvailableOrders,
  getActiveOrders,
  getHistory,
  acceptOrder,
  updateDeliveryStatus,
  getEarnings,
} from "../controllers/riderController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { deliveryStatusValidator } from "../validators/riderValidators.js";

const router = express.Router();

// every route below requires a logged-in rider
router.use(protect, authorize("rider"));

router.get("/orders/available", getAvailableOrders);
router.get("/orders/active", getActiveOrders);
router.get("/orders/history", getHistory);
router.get("/earnings", getEarnings);
router.put("/orders/:id/accept", acceptOrder);
router.put("/orders/:id/status", deliveryStatusValidator, updateDeliveryStatus);

export default router;
