import express from "express";
import {
  createFood,
  getFoods,
  getFoodById,
  updateFood,
  deleteFood,
} from "../controllers/FoodController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { foodValidator } from "../validators/FoodValidators.js";

const router = express.Router();

router.get("/", getFoods);
router.get("/:id", getFoodById);

router.post("/", protect, authorize("restaurant"), upload.single("image"), foodValidator, createFood);
router.put("/:id", protect, authorize("restaurant"), upload.single("image"), updateFood);
router.delete("/:id", protect, authorize("restaurant"), deleteFood);

export default router;