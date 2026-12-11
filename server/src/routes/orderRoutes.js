import express from "express";
import {
  createOrder,
  getMyOrders,
  getRestaurantOrders,
  getRestaurantStats,
  getOrderById,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { createOrderValidator, updateStatusValidator } from "../validators/orderValidators.js";

const router = express.Router();

router.post("/", protect, authorize("customer"), createOrderValidator, createOrder);
router.get("/my", protect, authorize("customer"), getMyOrders);
router.get("/restaurant", protect, authorize("restaurant"), getRestaurantOrders);
router.get("/restaurant/stats", protect, authorize("restaurant"), getRestaurantStats);
router.get("/:id", protect, getOrderById); // must stay below the fixed paths above
router.put("/:id/status", protect, authorize("restaurant"), updateStatusValidator, updateOrderStatus);

export default router;
