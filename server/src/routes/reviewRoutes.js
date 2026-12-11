import express from "express";
import { createReview, getReviews } from "../controllers/reviewController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { reviewValidator } from "../validators/reviewValidators.js";

const router = express.Router();

router.get("/", getReviews);
router.post("/", protect, authorize("customer"), reviewValidator, createReview);

export default router;
