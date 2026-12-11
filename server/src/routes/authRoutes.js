import express from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  updateProfile,
  changePassword,
} from "../controllers/authController.js";
import {
  registerValidator,
  loginValidator,
  profileValidator,
  passwordValidator,
} from "../validators/authValidators.js";
import { protect } from "../middleware/authMiddleware.js";
import { adminSetup } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", registerValidator, registerUser);
router.post("/login", loginValidator, loginUser);
router.post("/logout", logoutUser);
router.get("/me", protect, getMe);
router.put("/profile", protect, profileValidator, updateProfile);
router.put("/password", protect, passwordValidator, changePassword);
router.post("/admin-setup", adminSetup);

export default router;
