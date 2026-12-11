import express from "express";
import { validateCoupon } from "../controllers/couponController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/validate", protect, authorize("customer"), validateCoupon);

export default router;
