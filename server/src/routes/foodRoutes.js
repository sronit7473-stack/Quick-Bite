import express from "express";
import {
  createFood,
  getFoods,
  getMyFoods,
  getFoodById,
  updateFood,
  deleteFood,
} from "../controllers/foodController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { foodValidator } from "../validators/foodValidators.js";

const router = express.Router();

router.get("/", getFoods);
router.get("/my", protect, authorize("restaurant"), getMyFoods); // must be before /:id
router.get("/:id", getFoodById);

router.post("/", protect, authorize("restaurant"), upload.single("image"), foodValidator, createFood);
router.put("/:id", protect, authorize("restaurant"), upload.single("image"), updateFood);
router.delete("/:id", protect, authorize("restaurant"), deleteFood);

export default router;
