import express from "express";
import {
  getStats,
  getUsers,
  setUserStatus,
  getRestaurants,
  setRestaurantApproval,
  getFoods,
  deleteFood,
  getOrders,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { couponValidator } from "../validators/adminValidators.js";

const router = express.Router();

// every admin route needs a logged-in admin
router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/users", getUsers);
router.put("/users/:id/status", setUserStatus);
router.get("/restaurants", getRestaurants);
router.put("/restaurants/:id/approval", setRestaurantApproval);
router.get("/foods", getFoods);
router.delete("/foods/:id", deleteFood);
router.get("/orders", getOrders);
router.get("/coupons", getCoupons);
router.post("/coupons", couponValidator, createCoupon);
router.put("/coupons/:id", updateCoupon);
router.delete("/coupons/:id", deleteCoupon);

export default router;
