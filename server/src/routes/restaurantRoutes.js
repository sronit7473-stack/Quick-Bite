import express from "express";
import {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  getMyRestaurant,
  updateRestaurant,
} from "../controllers/restaurantController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { restaurantValidator } from "../validators/restaurantValidators.js";

const router = express.Router();

router.get("/", getRestaurants);
router.get("/my/profile", protect, authorize("restaurant"), getMyRestaurant); // must be before /:id
router.get("/:id", getRestaurantById);

router.post(
  "/",
  protect,
  authorize("restaurant"),
  upload.single("image"),
  restaurantValidator,
  createRestaurant
);
router.put(
  "/:id",
  protect,
  authorize("restaurant"),
  upload.single("image"),
  updateRestaurant
);

export default router;
